/** Demo: website phòng khám nha khoa. Tên "Nha khoa An Tâm", bác sĩ và giá là hư cấu. */

const blue = "#1f6fc5";
const ink = "#0f2440";
const soft = "#eaf3fc";

function Tooth({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M20 8c-8 0-13 6-13 15 0 7 3 11 5 17 2 7 3 16 8 16 4 0 4-9 7-14 1-2 2-3 5-3s4 1 5 3c3 5 3 14 7 14 5 0 6-9 8-16 2-6 5-10 5-17 0-9-5-15-13-15-6 0-8 3-12 3S26 8 20 8Z" fill="currentColor" />
    </svg>
  );
}

function Doctor({ hue, initials }: { hue: string; initials: string }) {
  return (
    <svg viewBox="0 0 240 260" className="h-full w-full" role="img" aria-label={`Ảnh minh hoạ bác sĩ ${initials}`}>
      <rect width="240" height="260" fill={hue} />
      <circle cx="120" cy="100" r="44" fill="#f1d3bd" />
      <path d="M76 92c0-30 20-46 44-46s44 16 44 46c-10-14-26-20-44-20s-34 6-44 20Z" fill="#2c2420" />
      <circle cx="104" cy="104" r="3.5" fill="#2c2420" />
      <circle cx="136" cy="104" r="3.5" fill="#2c2420" />
      <path d="M108 122q12 9 24 0" stroke="#b5735a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M40 260c4-56 38-86 80-86s76 30 80 86Z" fill="#fff" />
      <path d="M104 176h32l-16 30Z" fill={hue} opacity="0.6" />
      <path d="M86 186c4 22 16 36 34 36" stroke="#6b7d93" strokeWidth="4" fill="none" />
      <circle cx="120" cy="224" r="7" fill="#6b7d93" />
    </svg>
  );
}

const slots = ["08:00", "08:30", "09:00", "09:30", "10:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"];
const taken = new Set([1, 4, 7, 10]);

export function DentalDemo() {
  return (
    <div className="min-h-screen bg-white" style={{ color: ink }}>
      <div className="text-sm text-white" style={{ background: ink }}>
        <div className="mx-auto flex max-w-[1320px] justify-between px-8 py-2.5">
          <span>Mở cửa 8:00–20:00, cả Chủ nhật</span>
          <span>Hotline 1900 0000</span>
        </div>
      </div>
      <header className="mx-auto flex max-w-[1320px] items-center justify-between px-8 py-5">
        <span className="flex items-center gap-2.5 text-xl font-bold" style={{ color: blue }}>
          <Tooth className="size-8" />
          An Tâm
        </span>
        <nav className="hidden gap-9 text-[15px] font-medium md:flex">
          <a href="#dich-vu">Dịch vụ & bảng giá</a>
          <a href="#bac-si">Bác sĩ</a>
          <a href="#dat-lich">Đặt lịch</a>
          <a href="#dat-lich">Kiến thức</a>
        </nav>
        <a href="#dat-lich" className="rounded-lg px-5 py-3 text-sm font-semibold text-white" style={{ background: blue }}>
          Đặt lịch khám
        </a>
      </header>

      <section style={{ background: soft }}>
        <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-8 py-16 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="text-[clamp(2.75rem,4.4vw,4.25rem)] font-bold leading-[1.05] tracking-[-0.03em]">
              Khám răng nhẹ nhàng, giá rõ ràng trước khi làm.
            </h1>
            <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-[#4a5d78]">
              Đội ngũ 8 bác sĩ chuyên khoa, phòng vô trùng theo chuẩn Bộ Y tế. Báo giá từng hạng mục, không phát sinh khi đang điều trị.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#dat-lich" className="rounded-lg px-7 py-4 font-semibold text-white" style={{ background: blue }}>Chọn giờ khám</a>
              <a href="#dich-vu" className="rounded-lg border bg-white px-7 py-4 font-semibold" style={{ borderColor: "#c9d9ec" }}>Xem bảng giá</a>
            </div>
          </div>
          <div id="dat-lich" className="rounded-2xl bg-white p-7 shadow-[0_20px_60px_-30px_rgba(15,36,64,0.35)] lg:col-span-5 lg:col-start-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Đặt lịch hẹn</h2>
              <span className="text-sm text-[#4a5d78]">Thứ Bảy, 28/11</span>
            </div>
            <div className="mt-5 flex gap-2">
              {["T5 26", "T6 27", "T7 28", "CN 29", "T2 30"].map((d, i) => (
                <span key={d} className="flex-1 rounded-lg border py-2.5 text-center text-sm font-medium" style={i === 2 ? { background: blue, color: "#fff", borderColor: blue } : { borderColor: "#dbe5f1" }}>
                  {d}
                </span>
              ))}
            </div>
            <p className="mt-6 text-sm font-medium">Khung giờ còn trống</p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {slots.map((s, i) => (
                <span
                  key={s}
                  className="rounded-md border py-2 text-center text-sm"
                  style={
                    i === 5
                      ? { background: soft, borderColor: blue, color: blue, fontWeight: 600 }
                      : taken.has(i)
                        ? { borderColor: "#eef2f7", color: "#b3bfcf", textDecoration: "line-through" }
                        : { borderColor: "#dbe5f1" }
                  }
                >
                  {s}
                </span>
              ))}
            </div>
            <div className="mt-6 grid gap-3">
              <span className="rounded-md border px-4 py-3 text-sm text-[#8696ab]" style={{ borderColor: "#dbe5f1" }}>Họ và tên</span>
              <span className="rounded-md border px-4 py-3 text-sm text-[#8696ab]" style={{ borderColor: "#dbe5f1" }}>Số điện thoại</span>
            </div>
            <span className="mt-5 block rounded-lg py-3.5 text-center font-semibold text-white" style={{ background: blue }}>
              Xác nhận 13:30, Thứ Bảy
            </span>
          </div>
        </div>
      </section>

      <section id="dich-vu" className="mx-auto max-w-[1320px] px-8 py-20">
        <h2 className="text-4xl font-bold tracking-tight">Dịch vụ & bảng giá</h2>
        <p className="mt-3 text-[#4a5d78]">Giá tham khảo đã gồm thuế. Bác sĩ báo giá chính xác sau khi khám.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            ["Cạo vôi & đánh bóng", "Từ 300.000đ", "30 phút"],
            ["Trám răng thẩm mỹ", "Từ 450.000đ", "45 phút / răng"],
            ["Niềng răng trong suốt", "Từ 35.000.000đ", "12–18 tháng"],
            ["Tẩy trắng tại phòng khám", "Từ 2.500.000đ", "60 phút"],
            ["Nhổ răng khôn", "Từ 1.500.000đ", "45 phút"],
            ["Cấy ghép implant", "Từ 18.000.000đ", "3–6 tháng"],
          ].map(([t, p, d]) => (
            <div key={t} className="flex items-start gap-4 rounded-xl border p-6" style={{ borderColor: "#e3ebf5" }}>
              <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-lg" style={{ background: soft, color: blue }}>
                <Tooth className="size-5" />
              </span>
              <div className="flex-1">
                <h3 className="font-semibold">{t}</h3>
                <div className="mt-2 flex justify-between text-sm">
                  <span className="font-semibold" style={{ color: blue }}>{p}</span>
                  <span className="text-[#6b7d93]">{d}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="bac-si" className="py-20" style={{ background: "#f6f9fc" }}>
        <div className="mx-auto max-w-[1320px] px-8">
          <h2 className="text-4xl font-bold tracking-tight">Đội ngũ bác sĩ</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              ["BS. Trần Minh", "Chỉnh nha", "#cfe2f6"],
              ["BS. Lê Hạnh", "Nha khoa trẻ em", "#d7efe6"],
              ["BS. Phạm Quân", "Implant", "#e6e0f6"],
              ["BS. Võ Thư", "Răng thẩm mỹ", "#f6e3d3"],
            ].map(([n, s, h]) => (
              <div key={n} className="overflow-hidden rounded-xl bg-white">
                <div className="aspect-[12/13]">
                  <Doctor hue={h} initials={n} />
                </div>
                <div className="p-5">
                  <h3 className="font-semibold">{n}</h3>
                  <p className="text-sm text-[#6b7d93]">{s}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="text-sm text-white" style={{ background: ink }}>
        <div className="mx-auto flex max-w-[1320px] justify-between px-8 py-10 opacity-80">
          <span>Nha khoa An Tâm · Quận 3, TP. Hồ Chí Minh</span>
          <span>Số giấy phép hoạt động hiển thị tại đây</span>
        </div>
      </footer>
    </div>
  );
}
