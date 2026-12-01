import { BellRing, Building2, ScanBarcode } from "lucide-react";

/** Demo: landing page ra mắt ứng dụng. Sản phẩm "Sổ Kho", số liệu trong giao diện và giá là hư cấu. */

const violet = "#5b3fd6";
const ink = "#15112b";
const display = { fontFamily: '"Bricolage Grotesque Variable", system-ui, sans-serif' };

const rows = [
  ["Áo thun cotton trắng / M", "AT-0142", "128", "Đủ hàng"],
  ["Quần jean ống suông / 30", "QJ-0207", "14", "Sắp hết"],
  ["Túi vải canvas be", "TV-0031", "62", "Đủ hàng"],
  ["Mũ lưỡi trai đen", "ML-0019", "0", "Hết hàng"],
  ["Áo sơ mi linen xanh / L", "SM-0088", "37", "Đủ hàng"],
];
const bars = [42, 58, 51, 66, 72, 61, 84, 79, 92, 88, 97, 110];

function AppWindow() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-white text-left text-[13px] shadow-[0_40px_80px_-40px_rgba(21,17,43,0.45)]" style={{ borderColor: "#e4e0f3", color: ink }}>
      <div className="flex">
        <aside className="hidden w-48 shrink-0 border-r p-4 md:block" style={{ borderColor: "#eeebf7", background: "#faf9fe" }}>
          <div style={display} className="mb-6 text-base font-bold">Sổ Kho</div>
          {["Tổng quan", "Tồn kho", "Nhập hàng", "Đơn bán", "Báo cáo", "Cài đặt"].map((m, i) => (
            <div key={m} className="mb-1 rounded-md px-3 py-2" style={i === 1 ? { background: "#ece8fc", color: violet, fontWeight: 600 } : {}}>
              {m}
            </div>
          ))}
        </aside>
        <div className="flex-1 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] text-[#7a7494]">Chi nhánh Quận 1</p>
              <h3 style={display} className="text-xl font-semibold">Tồn kho</h3>
            </div>
            <span className="rounded-md px-3 py-2 font-medium text-white" style={{ background: violet }}>+ Nhập hàng</span>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[["Giá trị tồn", "412,6 tr"], ["Mã hàng", "1.284"], ["Sắp hết", "23"]].map(([k, v]) => (
              <div key={k} className="rounded-lg border p-3" style={{ borderColor: "#eeebf7" }}>
                <p className="text-[12px] text-[#7a7494]">{k}</p>
                <p style={display} className="mt-1 text-lg font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border p-4" style={{ borderColor: "#eeebf7" }}>
            <p className="text-[12px] text-[#7a7494]">Doanh thu 12 tuần</p>
            <div className="mt-3 flex h-20 items-end gap-1.5">
              {bars.map((b, i) => (
                <span key={i} className="flex-1 rounded-sm" style={{ height: `${(b / 110) * 100}%`, background: i === bars.length - 1 ? violet : "#d9d1fb" }} />
              ))}
            </div>
          </div>
          <table className="mt-4 w-full">
            <thead>
              <tr className="text-left text-[12px] text-[#7a7494]">
                <th className="pb-2 font-normal">Sản phẩm</th>
                <th className="pb-2 font-normal">Mã</th>
                <th className="pb-2 text-right font-normal">Tồn</th>
                <th className="pb-2 text-right font-normal">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([n, c, q, s]) => (
                <tr key={c} className="border-t" style={{ borderColor: "#f1eff8" }}>
                  <td className="py-2">{n}</td>
                  <td className="py-2 text-[#7a7494]">{c}</td>
                  <td className="py-2 text-right tabular-nums">{q}</td>
                  <td className="py-2 text-right">
                    <span
                      className="rounded-full px-2 py-0.5 text-[12px]"
                      style={s === "Đủ hàng" ? { background: "#e3f5ec", color: "#18794e" } : s === "Sắp hết" ? { background: "#fff2dc", color: "#a1580b" } : { background: "#fde8e8", color: "#b42323" }}
                    >
                      {s}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SaasDemo() {
  return (
    <div className="min-h-screen" style={{ background: "#fbfaff", color: ink }}>
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-8 py-6">
        <span style={display} className="flex items-center gap-2 text-xl font-bold">
          <span className="inline-block size-6 rounded-md" style={{ background: violet }} />
          Sổ Kho
        </span>
        <nav className="hidden gap-9 text-[15px] md:flex">
          <a href="#tinh-nang">Tính năng</a>
          <a href="#bang-gia">Bảng giá</a>
          <a href="#bang-gia">Hỏi đáp</a>
        </nav>
        <div className="flex items-center gap-5 text-[15px]">
          <span>Đăng nhập</span>
          <span className="rounded-full px-5 py-2.5 font-medium text-white" style={{ background: ink }}>Dùng thử 14 ngày</span>
        </div>
      </header>

      <section className="mx-auto max-w-[1240px] px-8 pb-24 pt-14 text-center">
        <span className="inline-block rounded-full border px-4 py-1.5 text-sm" style={{ borderColor: "#dcd5fa", color: violet }}>
          Mới: đồng bộ tồn kho với Shopee và TikTok Shop
        </span>
        <h1 style={display} className="mx-auto mt-7 max-w-[16ch] text-[clamp(3rem,6vw,5.75rem)] font-semibold leading-[0.98] tracking-[-0.04em]">
          Biết chính xác kho còn gì, mỗi sáng.
        </h1>
        <p className="mx-auto mt-6 max-w-[52ch] text-lg leading-relaxed text-[#5d5878]">
          Phần mềm quản lý tồn kho cho cửa hàng thời trang 1–10 chi nhánh. Quét mã vạch bằng điện thoại, cảnh báo sắp hết hàng, báo cáo lãi lỗ theo ngày.
        </p>
        <div className="mt-9 flex justify-center gap-3">
          <span className="rounded-full px-7 py-4 font-medium text-white" style={{ background: violet }}>Bắt đầu miễn phí</span>
          <span className="rounded-full border bg-white px-7 py-4 font-medium" style={{ borderColor: "#dcd5fa" }}>Xem demo 2 phút</span>
        </div>
        <div className="relative mx-auto mt-16 max-w-[1080px]">
          <div aria-hidden className="absolute -inset-x-10 -bottom-10 top-16 rounded-[40px]" style={{ background: "#ece8fc" }} />
          <div className="relative">
            <AppWindow />
          </div>
        </div>
      </section>

      <section id="tinh-nang" className="mx-auto grid max-w-[1240px] gap-6 px-8 py-20 md:grid-cols-3">
        {([
          [ScanBarcode, "Quét mã bằng điện thoại", "Nhập, xuất, kiểm kê bằng camera điện thoại. Không cần mua máy quét."],
          [BellRing, "Cảnh báo trước khi hết", "Đặt ngưỡng tồn cho từng mã, nhận thông báo Zalo khi chạm ngưỡng."],
          [Building2, "Nhiều chi nhánh, một sổ", "Chuyển hàng giữa các chi nhánh và xem tồn kho tổng theo thời gian thực."],
        ] as const).map(([Icon, t, b]) => (
          <div key={t} className="rounded-2xl border bg-white p-8" style={{ borderColor: "#ebe7f7" }}>
            <span className="inline-flex size-11 items-center justify-center rounded-xl" style={{ background: "#ece8fc", color: violet }}>
              <Icon className="size-5" aria-hidden />
            </span>
            <h3 style={display} className="mt-6 text-2xl font-semibold tracking-tight">{t}</h3>
            <p className="mt-3 leading-relaxed text-[#5d5878]">{b}</p>
          </div>
        ))}
      </section>

      <section id="bang-gia" className="mx-auto max-w-[1240px] px-8 pb-24">
        <h2 style={display} className="text-center text-5xl font-semibold tracking-[-0.03em]">Giá theo số chi nhánh</h2>
        <div className="mx-auto mt-12 grid max-w-[980px] gap-5 md:grid-cols-3">
          {[
            ["Cửa hàng", "199.000đ", "1 chi nhánh, 2 nhân viên"],
            ["Chuỗi nhỏ", "490.000đ", "Đến 5 chi nhánh"],
            ["Chuỗi", "Liên hệ", "Trên 5 chi nhánh"],
          ].map(([n, p, d], i) => (
            <div key={n} className="rounded-2xl border p-8" style={i === 1 ? { background: ink, color: "#fff", borderColor: ink } : { background: "#fff", borderColor: "#ebe7f7" }}>
              <h3 className="font-medium">{n}</h3>
              <p style={display} className="mt-4 text-4xl font-semibold">{p}</p>
              <p className="mt-1 text-sm opacity-70">{i < 2 ? "mỗi tháng · " : ""}{d}</p>
              <span className="mt-8 block rounded-full py-3 text-center text-sm font-medium" style={i === 1 ? { background: violet } : { border: `1px solid ${ink}` }}>
                Chọn gói
              </span>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t py-10 text-sm text-[#5d5878]" style={{ borderColor: "#ebe7f7" }}>
        <div className="mx-auto flex max-w-[1240px] justify-between px-8">
          <span>© Sổ Kho</span>
          <span>Điều khoản · Bảo mật</span>
        </div>
      </footer>
    </div>
  );
}
