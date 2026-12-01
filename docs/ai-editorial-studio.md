# AI Editorial Studio — tài liệu kỹ thuật và vận hành

Studio viết bài blog cùng AI, tích hợp vào Blog hiện có. Đường dẫn: `/admin/studio` (quyền `ai.use`: ADMIN, EDITOR). Cấu hình & chi phí: `/admin/ai-usage` (quyền `ai.manage`: ADMIN).

## Nguyên tắc

- AI **không bao giờ** tự xuất bản. Studio chỉ ghi vào `BlogPost` khi người dùng bấm "Lưu vào Blog", và xuất bản (hoặc cập nhật bài đang xuất bản) cần tự tick xác nhận đã kiểm chứng.
- Mọi kết quả AI làm thay đổi nội dung (bản nháp, viết lại một phần, trợ lý trên vùng chọn, gợi ý biên tập) là **đề xuất**: chỉ áp dụng khi người dùng bấm, và chỉ khi đoạn gốc còn nguyên (đã bị sửa thì từ chối thay để không mất chỉnh sửa).
- Không bịa nguồn: nguồn "web" chỉ lấy từ kết quả/citation do API tìm kiếm của nhà cung cấp trả về; link trong bài chỉ được trỏ tới nguồn đã thu thập hoặc bài Blog đã xuất bản có thật (lọc ở server, không dựa vào model).
- Không có điểm SEO, không tuyên bố bảo đảm thứ hạng.

## Kiến trúc

```
UI (src/features/ai-studio/*)  ──Server Actions──▶ src/server/ai/studio.ts (nghiệp vụ, kiểm quyền)
      │ poll /api/ai/jobs/:id                          │ enqueueJob (idempotency, chống trùng, hạn mức)
      ▼                                                ▼
/api/ai/sessions/:id  ◀── worker (src/server/ai/jobs/worker.ts, chạy trong process Next, khởi động ở src/instrumentation.ts)
                                │ handlers: src/server/ai/stages/*  (research, outline, draft, review, seo, images, assist)
                                ▼
                         src/server/ai/llm.ts ── providers/{anthropic,openai}.ts (fetch trực tiếp, không SDK)
                                │ ghi AiUsage sau MỖI lần gọi, kiểm ngân sách TRƯỚC mỗi lần gọi
```

### Dữ liệu (migration `20261122100000_ai_editorial`)

| Bảng | Vai trò |
|---|---|
| `EditorialSession` | Bản làm việc: brief, nội dung Tiptap, dàn ý, metadata (`meta`), ảnh bìa, `version` (khoá lạc quan). Cột `research/review/seo/media` do worker ghi (gợi ý), tách khỏi dữ liệu người dùng để không ghi đè lẫn nhau |
| `EditorialRevision` | Lịch sử phiên bản: tự lưu gộp tối đa 1 bản/5 phút (giữ 30 bản), lưu thủ công/áp dụng AI/khôi phục luôn có bản riêng |
| `AiJob` | Tác vụ nền: trạng thái, tiến độ, số lần thử, lỗi, kết quả/checkpoint, `idempotencyKey` (unique), `inputHash` |
| `AiUsage` | Mỗi lần gọi nhà cung cấp: model, token (vào/cache/ra), số lượt tìm kiếm, số ảnh, chi phí USD, thời gian |
| `BlogPost` | Thêm `coverAlt`, `canonicalUrl` (không đổi dữ liệu cũ) |

Không lưu prompt thô; `AiJob.input` chỉ chứa tham số đã kiểm tra và `promptVersion`. Ảnh lưu qua `src/server/storage.ts` (R2 hoặc local) + `MediaAsset`, không lưu base64 trong DB.

### Pipeline

| Bước | Job | Ghi vào | Ghi chú |
|---|---|---|---|
| Nghiên cứu | `RESEARCH` | `session.research` | URL người dùng (qua lớp chống SSRF), tệp (PDF/TXT/MD/HTML ≤5 MB), ghi chú, web search của nhà cung cấp (nếu bật). Tổng hợp bằng structured output; phát hiện chỉ là "Có nguồn" khi trỏ tới mã nguồn có thật |
| Dàn ý | `OUTLINE` | `job.result` (đề xuất) | Người dùng sửa, duyệt. Sửa sau khi duyệt → phải duyệt lại |
| Viết | `DRAFT` op `write` | `job.result` | Mỗi phần một lần gọi, checkpoint sau mỗi phần — chạy lại chỉ viết phần còn thiếu. `rewrite`/`improve` xử lý toàn bài hiện có |
| Một phần | `SECTION` | `job.result` | regenerate / expand / rewrite / improve |
| Biên tập | `REVIEW` | `session.review` | AI + kiểm tra cứng (`src/lib/editorial/lint.ts`). Gợi ý AI trích sai nguyên văn bị loại |
| SEO | `SEO` | `session.seo` | Ứng viên liên kết nội bộ lấy từ DB; link ngoài chỉ từ nguồn đã thu thập |
| Ảnh | `IMAGE_CONCEPTS`, `IMAGE` | `session.media` + `MediaAsset` | Concept + art direction + prompt xem/sửa trước khi tạo; WebP ≤1920px |
| Trợ lý | `ASSIST` | `job.result` | 8 thao tác trên vùng chọn |

Quy tắc văn phong và art direction dùng chung: `src/server/ai/guidelines.ts`, `src/lib/editorial/style-rules.ts`.

### Độ tin cậy

- **Retry:** chỉ lỗi tạm thời (429, 5xx/529, mạng, timeout), backoff 10s → 40s…, tối đa 3 lần (ảnh: 2). Lỗi khoá API, hết tiền, từ chối, sai cấu trúc → FAILED ngay.
- **Structured output sai:** gửi lỗi cho model sửa đúng 1 lần, sau đó FAILED (`INVALID_OUTPUT`). Bị cắt do max_tokens → thử lại 1 lần với giới hạn gấp đôi.
- **Huỷ:** QUEUED → huỷ ngay; RUNNING → worker phát hiện qua heartbeat (3 giây) và ngắt request đang chạy.
- **Trùng lặp:** cùng `idempotencyKey` → cùng job; cùng loại + cùng input đang chạy → trả job đó (khoá advisory Postgres).
- **Instance chết:** job RUNNING không có heartbeat > 90 giây được đưa lại hàng đợi.
- **Chi phí khi retry:** mỗi lần gọi được ghi riêng nên không cộng trùng; lỗi lưu ảnh sau khi đã tạo ảnh không retry (tránh trả tiền ảnh mới).
- **Không mất dữ liệu:** autosave 2 giây/lần có khoá phiên bản (xung đột → hỏi tải lại hay ghi đè), bản sao trên localStorage để khôi phục khi mất mạng, cảnh báo khi rời trang chưa lưu.

### Bảo mật

- Phân quyền ở mọi Server Action/route (`ai.use`; lưu sang Blog cần thêm `content.manage`). SALES không truy cập được.
- Prompt injection: tài liệu tham khảo và nội dung bài được bọc trong thẻ `<source>`/`<article>` (thẻ giả mạo bên trong bị vô hiệu), system prompt coi đó là dữ liệu; nguồn có dấu hiệu chèn lệnh bị đánh dấu và **không** đưa vào bước viết. Model không có công cụ nào ngoài web search của nhà cung cấp ở bước nghiên cứu; đầu ra luôn qua schema + lọc link.
- SSRF (`src/server/ai/fetch-url.ts`): chỉ http/https cổng 80/443, chặn IP nội bộ/đặc biệt (kiểm tra ở thời điểm kết nối nên chặn cả DNS rebinding), redirect tối đa 3 lần và kiểm tra lại, giới hạn 3 MB/12 giây, chỉ nhận HTML/văn bản/PDF.
- Khoá API chỉ ở server. Nhật ký thao tác: tạo phiên, duyệt dàn ý, chạy/huỷ tác vụ, áp dụng bản nháp, khôi phục, lưu/xuất bản.

## Cấu hình

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | — | Ít nhất một khoá cho phần văn bản; ảnh cần OpenAI |
| `AI_TEXT_PROVIDER` | có khoá nào dùng khoá đó (ưu tiên anthropic) | Nhà cung cấp mặc định cho văn bản |
| `AI_MODEL_<TASK>` | Anthropic: Opus 5.5 cho dàn ý/viết, Sonnet 5.5 cho phần còn lại; OpenAI: `gpt-6.2-sol` | `RESEARCH, OUTLINE, DRAFT, REVIEW, SEO, ASSIST, IMAGE_CONCEPT`, dạng `provider:model` |
| `AI_IMAGE_MODEL`, `AI_IMAGE_QUALITY` | `openai:gpt-image-2.6-flare`, `medium` | Model và chất lượng ảnh (`low`/`medium`/`high`) |
| `AI_WEB_SEARCH`, `AI_WEB_SEARCH_MAX_USES` | `on`, 5 | Tìm kiếm trực tuyến ở bước nghiên cứu |
| `AI_MONTHLY_BUDGET_USD` / `AI_USER_MONTHLY_BUDGET_USD` | 50 / 20 | Ngân sách theo tháng (giờ Việt Nam). `0` = chặn |
| `AI_MONTHLY_IMAGE_LIMIT` | 60 | Số ảnh AI mỗi tháng |
| `AI_USER_JOBS_PER_HOUR`, `AI_MAX_ACTIVE_JOBS_PER_USER` | 60, 3 | Hạn mức tác vụ |
| `AI_WORKER`, `AI_WORKER_CONCURRENCY`, `AI_WORKER_POLL_MS` | `on`, 2, 2000 | Worker trong process |
| `AI_PRICING_OVERRIDES` | — | JSON giá USD/1 triệu token cho model chưa có trong `src/server/ai/pricing.ts`, vd `{"openai:gpt-6.2-astra":{"input":5,"cachedInput":0.5,"output":30}}` |
| `AI_IMAGE_COST_FALLBACK_USD` | — | Giá ước tính/ảnh khi API không trả số token |
| `ANTHROPIC_BASE_URL`, `ANTHROPIC_VERSION`, `OPENAI_BASE_URL`, `OPENAI_ORGANIZATION` | API chính thức | Đổi khi đi qua gateway |

Chi phí là **ước tính** theo bảng giá công bố (11/2026) cộng phí tìm kiếm web; đối chiếu với hoá đơn của nhà cung cấp. Model chưa có giá → ghi token nhưng chi phí để trống và trang `/admin/ai-usage` cảnh báo.

## Kiểm thử với API thật (bắt buộc trước khi bật cho người dùng)

Adapter đã được kiểm tra với response mẫu theo tài liệu API, chưa gọi API thật. Với khoá thật trên môi trường staging:

1. `/admin/ai-usage`: cấu hình hiển thị đúng model, worker "Đang chạy".
2. Tạo phiên "Viết từ chủ đề", chạy Nghiên cứu → kiểm tra có nguồn web kèm trích dẫn.
3. Lập dàn ý → duyệt → viết → bản nháp hiện trong editor, link nguồn đúng.
4. Biên tập, SEO, đề xuất ảnh, tạo 1 ảnh → ảnh có trong Thư viện media.
5. Lưu bản nháp vào Blog → bài nháp xuất hiện ở `/admin/blog`.
6. Đối chiếu chi phí ở `/admin/ai-usage` với trang usage của nhà cung cấp.
7. Thử lỗi: đặt sai khoá → tác vụ báo "Khoá API … không hợp lệ", không retry.

## Xử lý sự cố

| Hiện tượng | Kiểm tra |
|---|---|
| Tác vụ đứng ở "Đang chờ xử lý" | Worker có chạy không (`/admin/ai-usage`, log `ai.worker.started`); `AI_WORKER` không phải `off` |
| `BUDGET_EXCEEDED` | Ngân sách tháng đã dùng hết — tăng biến hoặc đợi sang tháng |
| `INVALID_OUTPUT` lặp lại | Model không hỗ trợ structured output — đổi model cho tác vụ đó |
| Nghiên cứu báo "Không tìm kiếm trực tuyến được" | Tổ chức chưa bật web search trên console của nhà cung cấp, hoặc model không hỗ trợ |
| Autosave báo "Xung đột phiên bản" | Phiên đang mở ở tab/người khác — chọn tải bản mới nhất hoặc ghi đè |

Log JSON: `ai.call` (mỗi lần gọi, có token và chi phí), `ai.job.started/succeeded/failed/retry_scheduled/cancelled`, `ai.worker.*`. Không có nội dung bài hay khoá trong log.
