# Kiểm thử

```bash
npm test
```

- `tests/unit/*` — không cần database: chuyển block AI → Tiptap, lint văn phong, schema structured output, ánh xạ lỗi nhà cung cấp, bảng giá, chống SSRF, adapter Anthropic/OpenAI (fetch giả với response theo tài liệu API).
- `tests/integration/*` — cần database Postgres **riêng cho test** (dữ liệu bị xoá mỗi lần chạy): hàng đợi/worker (idempotency, job trùng, huỷ, retry, job mồ côi), ngân sách, phân quyền, khoá phiên bản, lịch sử, lưu sang Blog, và một lượt pipeline đầy đủ với nhà cung cấp giả.

## Database test

Tạo database rồi ghi URL vào `.env.test` (đã nằm trong .gitignore):

```bash
createdb kdigital_test
echo 'TEST_DATABASE_URL="postgresql://USER:PASS@localhost:54329/kdigital_test?schema=public"' > .env.test
DATABASE_URL="$(grep TEST_DATABASE_URL .env.test | cut -d'"' -f2)" npx prisma migrate deploy
```

Tên database phải chứa chữ `test` — helper từ chối xoá dữ liệu ở database khác. Không có `TEST_DATABASE_URL` thì integration test được bỏ qua (skip).

`tests/setup.ts` luôn đặt khoá API giả và tắt worker, nên test không bao giờ gọi nhà cung cấp AI thật.

> Lưu ý: hiện `prisma migrate deploy` trên database **mới tinh** lỗi ở `20261121090000_template_catalog_pricing` (migration này sửa bảng `Template` nhưng bảng đó được tạo ở `20261122000000_content`, có tên xếp sau). Cần đổi tên ba migration `20261121090000…`, `…091000…`, `…092000…` thành mốc sau `20261122000000` trước khi tạo database mới.
