"use client";

import * as React from "react";

import { runServerTool } from "../lib/server";
import { Check, Dropzone, FileList, NumberInput, Opt, Range, Results, RunBar, Segmented, TextInput, ToolLayout, useRunner } from "../ui/kit";

const SERVER_MAX_MB = 50;

/** Ghi chú quyền riêng tư cho công cụ xử lý trên máy chủ. */
function ServerNote() {
  return <p className="text-xs leading-relaxed text-muted-foreground">File được gửi qua kết nối mã hoá tới máy chủ của KDigital, xử lý trong thư mục tạm và xoá ngay khi trả kết quả. Tối đa {SERVER_MAX_MB} MB.</p>;
}

function useSingleFile(reset: () => void) {
  const [file, setFile] = React.useState<File | null>(null);
  return {
    file,
    picker: !file ? (
      <Dropzone accept=".pdf" maxMb={SERVER_MAX_MB} onFiles={(f) => { setFile(f[0]); reset(); }} />
    ) : (
      <FileList files={[file]} onChange={() => { setFile(null); reset(); }} />
    ),
  };
}

/* ------------------------------------------------------------------ Nén */

export function CompressTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const [level, setLevel] = React.useState<"light" | "medium" | "strong" | "custom">("medium");
  const [dpi, setDpi] = React.useState(150);
  const [quality, setQuality] = React.useState(70);
  const [gray, setGray] = React.useState(false);
  const go = () =>
    run(async (p) => {
      p("Đang nén trên máy chủ…");
      const out = await runServerTool("compress", [file!], { level, dpi, quality, grayscale: gray });
      return { outputs: [out], note: out.note };
    });
  const hints = { light: "Ảnh 220 DPI, gần như giữ nguyên chất lượng.", medium: "Ảnh 144 DPI, đủ đọc trên màn hình và in thường.", strong: "Ảnh 72 DPI, nhỏ nhất, chỉ nên xem trên màn hình.", custom: "Tự chọn độ phân giải và chất lượng ảnh." };
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} original={file?.size} /></div>}
      side={
        <>
          <Opt label="Mức nén" hint={hints[level]}>
            <Segmented label="Mức nén" value={level} onChange={setLevel} options={[{ value: "light", label: "Nhẹ" }, { value: "medium", label: "Vừa" }, { value: "strong", label: "Mạnh" }, { value: "custom", label: "Tuỳ chỉnh" }]} />
          </Opt>
          {level === "custom" && (
            <>
              <Opt label="Độ phân giải ảnh" htmlFor="cp-dpi"><NumberInput id="cp-dpi" value={dpi} onChange={setDpi} min={36} max={600} step={10} suffix="DPI" /></Opt>
              <Opt label="Chất lượng ảnh" htmlFor="cp-q"><Range id="cp-q" value={quality} onChange={setQuality} min={10} max={100} format={(v) => `${v}%`} /></Opt>
            </>
          )}
          <Check checked={gray} onChange={setGray} label="Chuyển sang thang xám" hint="Giảm thêm dung lượng cho tài liệu không cần màu." />
          <p className="text-xs text-muted-foreground">PDF nhiều ảnh nén được nhiều nhất. PDF chủ yếu là chữ thường đã nhỏ sẵn.</p>
          <RunBar state={state} onRun={go} label="Nén PDF" disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ Công cụ một bước */

function SimpleServerTool({ op, label, hint }: { op: string; label: string; hint: string }) {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const go = () =>
    run(async (p) => {
      p("Đang xử lý trên máy chủ…");
      const out = await runServerTool(op, [file!]);
      return { outputs: [out], note: out.note };
    });
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <p className="text-sm text-muted-foreground">{hint}</p>
          <RunBar state={state} onRun={go} label={label} disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}

export const GrayscaleTool = () => <SimpleServerTool op="grayscale" label="Chuyển sang thang xám" hint="Mọi màu chữ, hình và ảnh được chuyển sang các sắc xám. Phù hợp khi in đen trắng hoặc nộp hồ sơ yêu cầu bản không màu." />;
export const LinearizeTool = () => <SimpleServerTool op="linearize" label="Tối ưu cho web" hint="Sắp xếp lại cấu trúc file (Fast Web View) để trình duyệt hiển thị trang đầu ngay khi phần còn lại đang tải." />;
export const RepairTool = () => <SimpleServerTool op="repair" label="Sửa chữa PDF" hint="Dựng lại bảng tham chiếu và cấu trúc của file bị lỗi (tải dở, hỏng khi gửi mail). Không khôi phục được phần dữ liệu đã mất hẳn." />;

/* ------------------------------------------------------------------ Bảo vệ */

export function ProtectTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const [user, setUser] = React.useState("");
  const [user2, setUser2] = React.useState("");
  const [owner, setOwner] = React.useState("");
  const [perm, setPerm] = React.useState({ print: true, copy: false, modify: false, annotate: false, form: true, assemble: false });
  const mismatch = user !== user2;
  const go = () =>
    run(async (p) => {
      if (mismatch) throw new Error("Hai mật khẩu mở file không khớp.");
      p("Đang mã hoá…");
      return [await runServerTool("protect", [file!], { userPassword: user, ownerPassword: owner, ...perm })];
    });
  const labels: Record<keyof typeof perm, string> = { print: "In", copy: "Sao chép nội dung", modify: "Chỉnh sửa nội dung", annotate: "Thêm chú thích", form: "Điền biểu mẫu", assemble: "Sắp xếp, xoá, thêm trang" };
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <Opt label="Mật khẩu mở file" htmlFor="pr-u" hint="Người nhận cần mật khẩu này để xem file. Để trống nếu chỉ muốn giới hạn quyền.">
            <TextInput id="pr-u" type="password" value={user} onChange={setUser} autoComplete="new-password" />
          </Opt>
          <Opt label="Nhập lại mật khẩu" htmlFor="pr-u2">
            <TextInput id="pr-u2" type="password" value={user2} onChange={setUser2} autoComplete="new-password" />
          </Opt>
          {mismatch && user2 && <p className="-mt-3 text-sm text-danger">Mật khẩu không khớp.</p>}
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2 text-sm font-medium text-heading">Cho phép người mở file</legend>
            {(Object.keys(perm) as (keyof typeof perm)[]).map((k) => (
              <Check key={k} checked={perm[k]} onChange={(v) => setPerm((x) => ({ ...x, [k]: v }))} label={labels[k]} />
            ))}
          </fieldset>
          <Opt label="Mật khẩu chủ sở hữu" htmlFor="pr-o" hint="Dùng để gỡ giới hạn quyền sau này. Để trống: hệ thống đặt ngẫu nhiên, không ai gỡ được giới hạn.">
            <TextInput id="pr-o" type="password" value={owner} onChange={setOwner} autoComplete="new-password" />
          </Opt>
          <p className="text-xs leading-relaxed text-muted-foreground">Mã hoá AES-256. Giới hạn quyền chỉ được các trình đọc PDF tuân thủ; chỉ mật khẩu mở file mới thực sự bảo vệ nội dung.</p>
          <RunBar state={state} onRun={go} label="Bảo vệ PDF" disabled={!file || mismatch} />
          <ServerNote />
        </>
      }
    />
  );
}

export function UnlockTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const [pw, setPw] = React.useState("");
  const go = () =>
    run(async (p) => {
      p("Đang mở khoá…");
      return [await runServerTool("unlock", [file!], { password: pw })];
    });
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <Opt label="Mật khẩu hiện tại" htmlFor="ul-pw" hint="Để trống nếu file mở được nhưng bị giới hạn in/sao chép.">
            <TextInput id="ul-pw" type="password" value={pw} onChange={setPw} autoComplete="current-password" />
          </Opt>
          <p className="text-xs leading-relaxed text-muted-foreground">Chỉ dùng cho file bạn có quyền sở hữu. Công cụ không dò hay bẻ khoá mật khẩu.</p>
          <RunBar state={state} onRun={go} label="Mở khoá PDF" disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}


/* ------------------------------------------------------------------ OCR */

export function OcrTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const [lang, setLang] = React.useState<"vie+eng" | "vie" | "eng">("vie+eng");
  const [skipText, setSkipText] = React.useState(true);
  const go = () =>
    run(async (p) => {
      p("Đang nhận dạng chữ… (khoảng 3–6 giây mỗi trang)");
      const out = await runServerTool("ocr", [file!], { lang, skipText });
      return { outputs: [out], note: out.note };
    });
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <p className="text-sm text-muted-foreground">Dành cho bản scan hoặc PDF chụp ảnh. Sau khi OCR, bạn có thể tìm kiếm, bôi chọn và sao chép chữ. Trang gốc giữ nguyên chất lượng; lớp chữ nhận dạng được đặt vô hình bên dưới.</p>
          <Opt label="Ngôn ngữ trong tài liệu">
            <Segmented label="Ngôn ngữ" value={lang} onChange={setLang} options={[{ value: "vie+eng", label: "Việt + Anh" }, { value: "vie", label: "Tiếng Việt" }, { value: "eng", label: "Tiếng Anh" }]} />
          </Opt>
          <Check checked={skipText} onChange={setSkipText} label="Bỏ qua trang đã có chữ" hint="Tránh chữ bị trùng ở các trang xuất từ Word, Excel." />
          <p className="text-xs text-muted-foreground">Tối đa 50 trang mỗi lần. Bản scan rõ nét, thẳng hàng cho kết quả tốt nhất.</p>
          <RunBar state={state} onRun={go} label="Nhận dạng chữ (OCR)" disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ PDF/A, TIFF, SVG */

export function PdfaTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const [level, setLevel] = React.useState<"1" | "2" | "3">("2");
  const go = () =>
    run(async (p) => {
      p("Đang chuyển sang PDF/A…");
      const out = await runServerTool("pdfa", [file!], { level });
      return { outputs: [out], note: out.note };
    });
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <p className="text-sm text-muted-foreground">PDF/A là chuẩn lưu trữ lâu dài: nhúng toàn bộ font, cố định màu, không phụ thuộc phần mềm bên ngoài. Thường được yêu cầu khi nộp hồ sơ điện tử.</p>
          <Opt label="Phiên bản" hint="PDF/A-2b phù hợp với hầu hết yêu cầu. Chọn 1b nếu nơi nhận yêu cầu chuẩn cũ.">
            <Segmented label="Phiên bản PDF/A" value={level} onChange={setLevel} options={[{ value: "1", label: "PDF/A-1b" }, { value: "2", label: "PDF/A-2b" }, { value: "3", label: "PDF/A-3b" }]} />
          </Opt>
          <RunBar state={state} onRun={go} label="Chuyển sang PDF/A" disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}

export function PdfToTiffTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const [color, setColor] = React.useState<"color" | "gray" | "bw">("color");
  const [dpi, setDpi] = React.useState(200);
  const go = () =>
    run(async (p) => {
      p("Đang chuyển sang TIFF…");
      return [await runServerTool("pdf-to-tiff", [file!], { color, dpi })];
    });
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <p className="text-sm text-muted-foreground">Tạo một file TIFF nhiều trang, mỗi trang PDF là một trang TIFF.</p>
          <Opt label="Màu">
            <Segmented label="Màu" value={color} onChange={setColor} options={[{ value: "color", label: "Màu" }, { value: "gray", label: "Xám" }, { value: "bw", label: "Đen trắng (fax)" }]} />
          </Opt>
          <Opt label="Độ phân giải" htmlFor="tiff-dpi">
            <NumberInput id="tiff-dpi" value={dpi} onChange={setDpi} min={72} max={600} step={50} suffix="DPI" />
          </Opt>
          <RunBar state={state} onRun={go} label="Chuyển sang TIFF" disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}

export function PdfToSvgTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const go = () =>
    run(async (p) => {
      p("Đang chuyển sang SVG…");
      const out = await runServerTool("pdf-to-svg", [file!]);
      return { outputs: [out], note: out.note };
    });
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <p className="text-sm text-muted-foreground">Mỗi trang thành một file SVG vector, phóng to không vỡ nét, mở được bằng Illustrator, Figma, Inkscape. Nhiều trang được gói trong file ZIP.</p>
          <RunBar state={state} onRun={go} label="Chuyển sang SVG" disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ HEIC, TIFF */

export function ServerImageTool({ preset }: { preset: Record<string, string | number | boolean> }) {
  const accept = (preset.accept as string) ?? ".heic,.heif";
  const to = (preset.to as "jpg" | "png" | "pdf") ?? "jpg";
  const { state, run, reset } = useRunner();
  const [files, setFiles] = React.useState<File[]>([]);
  const [quality, setQuality] = React.useState(90);
  const [pageSize, setPageSize] = React.useState<"image" | "A4">("image");
  const go = () =>
    run(async (p) => {
      const outputs = [];
      for (let i = 0; i < files.length; i++) {
        p(`Đang chuyển ${i + 1}/${files.length}…`);
        try {
          outputs.push(await runServerTool("image-convert", [files[i]], { to, quality, pageSize }));
        } catch (e) {
          throw new Error(`${files[i].name}: ${(e as Error).message}`);
        }
      }
      return outputs;
    });
  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <Dropzone accept={accept} multiple maxMb={SERVER_MAX_MB} compact={files.length > 0} onFiles={(f) => { setFiles((x) => [...x, ...f]); reset(); }} label={files.length ? "Thêm ảnh" : "Chọn ảnh hoặc kéo thả vào đây"} />
          {files.length > 0 && <FileList files={files} onChange={setFiles} />}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          {to === "jpg" && (
            <Opt label="Chất lượng" htmlFor="si-q">
              <Range id="si-q" value={quality} onChange={setQuality} min={30} max={100} format={(v) => `${v}%`} />
            </Opt>
          )}
          {to === "pdf" && (
            <Opt label="Khổ trang">
              <Segmented label="Khổ trang" value={pageSize} onChange={setPageSize} options={[{ value: "image", label: "Theo kích thước ảnh" }, { value: "A4", label: "A4" }]} />
            </Opt>
          )}
          <p className="text-xs text-muted-foreground">TIFF nhiều trang được giữ đủ trang. Ảnh HEIC từ iPhone được xoay đúng chiều tự động.</p>
          <RunBar state={state} onRun={go} label={`Chuyển sang ${to.toUpperCase()}`} disabled={files.length === 0} />
          <ServerNote />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ PDF sang Word */

export function PdfToWordTool() {
  const { state, run, reset } = useRunner();
  const { file, picker } = useSingleFile(reset);
  const [mode, setMode] = React.useState<"auto" | "layout" | "text">("auto");
  const [lang, setLang] = React.useState<"vie+eng" | "vie" | "eng">("vie+eng");
  const [pages, setPages] = React.useState("");
  const go = () =>
    run(async (p) => {
      p(mode === "layout" ? "Đang dựng lại bố cục trang trong Word…" : "Đang chuyển sang Word… (bản scan cần thêm 3–6 giây mỗi trang để nhận dạng chữ)");
      const out = await runServerTool("pdf-to-docx", [file!], { mode, lang, pages: pages.trim() });
      return { outputs: [out], note: out.note };
    });
  const hints = {
    auto: "Tự chọn: PDF xuất từ Word, Excel… giữ bố cục; bản scan được nhận dạng chữ (OCR).",
    layout: "Giữ gần giống bản gốc: đoạn văn, cỡ và kiểu chữ, bảng, hình ảnh, cột. Hợp với PDF xuất từ Word, Excel, PowerPoint.",
    text: "Chỉ lấy chữ thành các đoạn liền mạch (tiêu đề, đoạn văn, danh sách) – dễ sửa nhất. Trang scan được nhận dạng chữ (OCR).",
  };
  return (
    <ToolLayout
      main={<div className="flex flex-col gap-4">{picker}<Results state={state} onReset={reset} /></div>}
      side={
        <>
          <Opt label="Cách chuyển" hint={hints[mode]}>
            <Segmented label="Cách chuyển" value={mode} onChange={setMode} options={[{ value: "auto", label: "Tự động" }, { value: "layout", label: "Giữ bố cục" }, { value: "text", label: "Chỉ văn bản" }]} />
          </Opt>
          {mode !== "layout" && (
            <Opt label="Ngôn ngữ khi nhận dạng bản scan">
              <Segmented label="Ngôn ngữ" value={lang} onChange={setLang} options={[{ value: "vie+eng", label: "Việt + Anh" }, { value: "vie", label: "Tiếng Việt" }, { value: "eng", label: "Tiếng Anh" }]} />
            </Opt>
          )}
          <Opt label="Trang cần chuyển" htmlFor="pw-pages" hint="Để trống để chuyển cả file. Ví dụ: 1-3, 5, 8-10. Tối đa 100 trang mỗi lần (bản scan 50 trang).">
            <TextInput id="pw-pages" value={pages} onChange={setPages} placeholder="Tất cả các trang" />
          </Opt>
          <p className="text-xs leading-relaxed text-muted-foreground">Kết quả là file .docx mở được bằng Microsoft Word, Google Docs, LibreOffice. Font không có trên máy bạn sẽ được thay bằng font tương tự; PDF có mật khẩu cần mở khoá trước.</p>
          <RunBar state={state} onRun={go} label="Chuyển sang Word" disabled={!file} />
          <ServerNote />
        </>
      }
    />
  );
}
