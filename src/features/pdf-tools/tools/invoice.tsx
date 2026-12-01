"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { pdfBlob } from "../lib/files";
import { canvasBytes, hasAlpha, imageToCanvas } from "../lib/images";
import { embedFont, MM, PAPER, pdfLib, savePdf } from "../lib/pdf";
import { formatMoney, numberToVietnamese } from "../lib/vn-number";
import { Dropzone, IconButton, NumberInput, Opt, Results, RunBar, SelectInput, TextInput, useRunner } from "../ui/kit";

type Party = { name: string; address: string; taxCode: string; phone: string; email: string };
type Item = { id: number; desc: string; unit: string; qty: number; price: number };
const SELLER_KEY = "kd-invoice-seller";
const emptyParty: Party = { name: "", address: "", taxCode: "", phone: "", email: "" };
let seq = 0;
const today = () => new Date().toISOString().slice(0, 10);
const vnDate = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "");

function loadSeller(): { seller: Party; bank: string } {
  try {
    const raw = localStorage.getItem(SELLER_KEY);
    if (raw) return JSON.parse(raw) as { seller: Party; bank: string };
  } catch {}
  return { seller: emptyParty, bank: "" };
}

export default function InvoiceTool() {
  const { state, run, reset } = useRunner();
  const [saved] = React.useState(loadSeller);
  const [seller, setSeller] = React.useState<Party>(saved.seller);
  const [bank, setBank] = React.useState(saved.bank);
  const [buyer, setBuyer] = React.useState<Party>(emptyParty);
  const [no, setNo] = React.useState("0001");
  const [date, setDate] = React.useState(today);
  const [due, setDue] = React.useState("");
  const [items, setItems] = React.useState<Item[]>([{ id: ++seq, desc: "", unit: "Gói", qty: 1, price: 0 }]);
  const [vat, setVat] = React.useState("10");
  const [discount, setDiscount] = React.useState(0);
  const [notes, setNotes] = React.useState("");
  const [logo, setLogo] = React.useState<File | null>(null);
  const [remember, setRemember] = React.useState(true);

  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const taxable = Math.max(0, subtotal - discount);
  const vatRate = vat === "none" ? 0 : Number(vat) / 100;
  const vatAmount = Math.round(taxable * vatRate);
  const total = taxable + vatAmount;

  const setItem = (id: number, patch: Partial<Item>) => setItems((x) => x.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const make = () =>
    run(async () => {
      if (!seller.name.trim()) throw new Error("Hãy nhập tên bên bán.");
      if (!buyer.name.trim()) throw new Error("Hãy nhập tên khách hàng.");
      const lines = items.filter((i) => i.desc.trim());
      if (lines.length === 0) throw new Error("Hãy nhập ít nhất một dòng hàng hoá, dịch vụ.");
      if (remember) {
        try {
          localStorage.setItem(SELLER_KEY, JSON.stringify({ seller, bank }));
        } catch {}
      }
      const { PDFDocument, rgb } = await pdfLib();
      const doc = await PDFDocument.create();
      const f = await embedFont(doc, "sans");
      const fb = await embedFont(doc, "sans-bold");
      const [W, H] = PAPER.A4;
      const m = 16 * MM;
      let page = doc.addPage([W, H]);
      const ink = rgb(0.07, 0.09, 0.15);
      const muted = rgb(0.4, 0.45, 0.52);
      const line = rgb(0.86, 0.88, 0.91);
      const accent = rgb(0.15, 0.39, 0.92);
      let y = H - m;

      const text = (s: string, x: number, yy: number, size = 9.5, font = f, color = ink) => page.drawText(s, { x, y: yy, size, font, color });
      const right = (s: string, xr: number, yy: number, size = 9.5, font = f, color = ink) => text(s, xr - font.widthOfTextAtSize(s, size), yy, size, font, color);
      const wrap = (s: string, size: number, maxW: number, font = f) => {
        const out: string[] = [];
        for (const para of s.split("\n")) {
          let cur = "";
          for (const w of para.split(" ")) {
            const t = cur ? `${cur} ${w}` : w;
            if (font.widthOfTextAtSize(t, size) <= maxW || !cur) cur = t;
            else {
              out.push(cur);
              cur = w;
            }
          }
          out.push(cur);
        }
        return out;
      };

      // Đầu trang: logo + bên bán (trái), tiêu đề + số (phải).
      if (logo) {
        const c = await imageToCanvas(logo, { maxSide: 600 });
        const img = hasAlpha(c) ? await doc.embedPng(await canvasBytes(c, "image/png")) : await doc.embedJpg(await canvasBytes(c, "image/jpeg", 0.9));
        // Logo cao tối đa 44pt, rộng tối đa 120pt, giữ tỉ lệ.
        const ratio = c.width / c.height;
        let h = 44;
        let w = ratio * h;
        if (w > 120) {
          w = 120;
          h = w / ratio;
        }
        page.drawImage(img, { x: m, y: y - h, width: w, height: h });
        y -= h + 10;
      }
      const top = H - m;
      right("HÓA ĐƠN BÁN HÀNG", W - m, top - 14, 18, fb, accent);
      right(`Số: ${no}`, W - m, top - 32, 10, f, muted);
      right(`Ngày: ${vnDate(date)}`, W - m, top - 46, 10, f, muted);
      if (due) right(`Hạn thanh toán: ${vnDate(due)}`, W - m, top - 60, 10, f, muted);

      const party = (label: string, p: Party, x: number, yy: number, maxW: number) => {
        text(label, x, yy, 8.5, fb, muted);
        yy -= 14;
        for (const l of wrap(p.name, 11, maxW, fb)) {
          text(l, x, yy, 11, fb);
          yy -= 14;
        }
        const rows = [p.address, p.taxCode && `Mã số thuế: ${p.taxCode}`, [p.phone, p.email].filter(Boolean).join(" · ")].filter(Boolean) as string[];
        for (const r of rows)
          for (const l of wrap(r, 9.5, maxW)) {
            text(l, x, yy, 9.5, f, muted);
            yy -= 13;
          }
        return yy;
      };
      const sellerBottom = party("BÊN BÁN", seller, m, y - 4, W / 2 - m);
      y = Math.min(sellerBottom, top - 76) - 14;
      page.drawLine({ start: { x: m, y }, end: { x: W - m, y }, thickness: 0.6, color: line });
      y = party("KHÁCH HÀNG", buyer, m, y - 18, W - 2 * m) - 12;

      // Bảng hàng hoá.
      const cols = [
        { key: "#", w: 22, align: "left" as const },
        { key: "Nội dung", w: 0, align: "left" as const },
        { key: "ĐVT", w: 44, align: "left" as const },
        { key: "SL", w: 36, align: "right" as const },
        { key: "Đơn giá", w: 78, align: "right" as const },
        { key: "Thành tiền", w: 88, align: "right" as const },
      ];
      cols[1].w = W - 2 * m - cols.reduce((s, c) => s + c.w, 0);
      const xs: number[] = [];
      cols.reduce((x, c) => (xs.push(x), x + c.w), m);
      const header = () => {
        page.drawRectangle({ x: m, y: y - 6, width: W - 2 * m, height: 20, color: rgb(0.95, 0.96, 0.98) });
        cols.forEach((c, i) => (c.align === "right" ? right(c.key, xs[i] + c.w - 4, y, 8.5, fb, muted) : text(c.key, xs[i] + 4, y, 8.5, fb, muted)));
        y -= 22;
      };
      header();
      lines.forEach((it, idx) => {
        const descLines = wrap(it.desc, 9.5, cols[1].w - 8);
        const h = descLines.length * 12 + 8;
        if (y - h < m + 150) {
          page = doc.addPage([W, H]);
          y = H - m;
          header();
        }
        text(String(idx + 1), xs[0] + 4, y, 9.5, f, muted);
        descLines.forEach((l, k) => text(l, xs[1] + 4, y - k * 12, 9.5));
        text(it.unit, xs[2] + 4, y, 9.5);
        right(formatMoney(it.qty), xs[3] + cols[3].w - 4, y);
        right(formatMoney(it.price), xs[4] + cols[4].w - 4, y);
        right(formatMoney(it.qty * it.price), xs[5] + cols[5].w - 4, y, 9.5, fb);
        y -= h;
        page.drawLine({ start: { x: m, y: y + 8 }, end: { x: W - m, y: y + 8 }, thickness: 0.4, color: line });
      });

      // Tổng cộng.
      y -= 6;
      const sumRow = (label: string, value: string, bold = false, size = 9.5) => {
        right(label, W - m - 110, y, size, bold ? fb : f, bold ? ink : muted);
        right(value, W - m - 4, y, size, bold ? fb : f);
        y -= size + 7;
      };
      sumRow("Cộng tiền hàng", formatMoney(subtotal));
      if (discount > 0) sumRow("Chiết khấu", `-${formatMoney(discount)}`);
      sumRow(vat === "none" ? "Thuế GTGT" : `Thuế GTGT (${vat}%)`, vat === "none" ? "Không chịu thuế" : formatMoney(vatAmount));
      y -= 2;
      page.drawLine({ start: { x: W - m - 230, y: y + 12 }, end: { x: W - m, y: y + 12 }, thickness: 0.6, color: line });
      sumRow("Tổng thanh toán", `${formatMoney(total)} đ`, true, 12);
      for (const l of wrap(`Bằng chữ: ${numberToVietnamese(total)}.`, 9.5, W - 2 * m)) {
        text(l, m, y, 9.5, f, muted);
        y -= 13;
      }
      if (bank.trim()) {
        y -= 6;
        text("Thông tin chuyển khoản", m, y, 8.5, fb, muted);
        y -= 13;
        for (const l of wrap(bank, 9.5, W - 2 * m)) {
          text(l, m, y, 9.5);
          y -= 13;
        }
      }
      if (notes.trim()) {
        y -= 6;
        text("Ghi chú", m, y, 8.5, fb, muted);
        y -= 13;
        for (const l of wrap(notes, 9.5, W - 2 * m)) {
          text(l, m, y, 9.5);
          y -= 13;
        }
      }
      // Chữ ký.
      if (y < m + 110) {
        page = doc.addPage([W, H]);
        y = H - m;
      }
      y -= 26;
      const sig = (label: string, x: number) => {
        text(label, x + (150 - fb.widthOfTextAtSize(label, 10)) / 2, y, 10, fb);
        const sub = "(Ký, ghi rõ họ tên)";
        text(sub, x + (150 - f.widthOfTextAtSize(sub, 8.5)) / 2, y - 13, 8.5, f, muted);
      };
      sig("Người mua hàng", m + 20);
      sig("Người bán hàng", W - m - 170);
      const foot = "Chứng từ bán hàng, không thay thế hóa đơn điện tử theo quy định của pháp luật về thuế.";
      text(foot, (W - f.widthOfTextAtSize(foot, 7.5)) / 2, m - 20, 7.5, f, muted);
      doc.setTitle(`Hóa đơn ${no}`);
      doc.setAuthor(seller.name);
      return [{ name: `hoa-don-${no.replace(/[^\w-]+/g, "_")}.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

  const partyFields = (p: Party, set: (p: Party) => void, prefix: string) => (
    <div className="grid gap-3 sm:grid-cols-2">
      <Opt label="Tên" htmlFor={`${prefix}-name`} className="sm:col-span-2"><TextInput id={`${prefix}-name`} value={p.name} onChange={(v) => set({ ...p, name: v })} /></Opt>
      <Opt label="Địa chỉ" htmlFor={`${prefix}-addr`} className="sm:col-span-2"><TextInput id={`${prefix}-addr`} value={p.address} onChange={(v) => set({ ...p, address: v })} /></Opt>
      <Opt label="Mã số thuế" htmlFor={`${prefix}-tax`}><TextInput id={`${prefix}-tax`} value={p.taxCode} onChange={(v) => set({ ...p, taxCode: v })} /></Opt>
      <Opt label="Điện thoại" htmlFor={`${prefix}-phone`}><TextInput id={`${prefix}-phone`} value={p.phone} onChange={(v) => set({ ...p, phone: v })} /></Opt>
      <Opt label="Email" htmlFor={`${prefix}-email`} className="sm:col-span-2"><TextInput id={`${prefix}-email`} type="email" value={p.email} onChange={(v) => set({ ...p, email: v })} /></Opt>
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-4 font-semibold">Bên bán</h2>
          {partyFields(seller, setSeller, "sl")}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Opt label="Thông tin chuyển khoản" htmlFor="sl-bank" className="sm:col-span-2"><TextInput id="sl-bank" value={bank} onChange={setBank} placeholder="Số tài khoản, ngân hàng, chủ tài khoản" /></Opt>
          </div>
          <div className="mt-4">
            {logo ? (
              <p className="flex items-center justify-between text-sm"><span className="truncate">Logo: {logo.name}</span><button type="button" className="text-primary hover:underline" onClick={() => setLogo(null)}>Bỏ logo</button></p>
            ) : (
              <Dropzone accept=".png,.jpg,.jpeg,.webp,.svg" compact onFiles={(f) => setLogo(f[0])} label="Thêm logo (không bắt buộc)" hint="PNG, JPG, SVG" />
            )}
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-4 font-semibold">Khách hàng</h2>
          {partyFields(buyer, setBuyer, "by")}
        </section>
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-4 font-semibold">Hàng hoá, dịch vụ</h2>
          <div className="hidden grid-cols-[1fr_5rem_5rem_8rem_2rem] gap-2 px-1 pb-2 text-xs font-medium text-muted-foreground sm:grid">
            <span>Nội dung</span><span>ĐVT</span><span>Số lượng</span><span>Đơn giá (đ)</span><span />
          </div>
          <ul className="flex flex-col gap-3 sm:gap-2">
            {items.map((it) => (
              <li key={it.id} className="grid grid-cols-2 gap-2 rounded-xl border border-border p-2 sm:grid-cols-[1fr_5rem_5rem_8rem_2rem] sm:border-0 sm:p-0">
                <div className="col-span-2 sm:col-span-1"><TextInput value={it.desc} onChange={(v) => setItem(it.id, { desc: v })} placeholder="Ví dụ: Thiết kế website" /></div>
                <TextInput value={it.unit} onChange={(v) => setItem(it.id, { unit: v })} placeholder="ĐVT" />
                <NumberInput value={it.qty} onChange={(v) => setItem(it.id, { qty: v })} min={0} step={1} />
                <NumberInput value={it.price} onChange={(v) => setItem(it.id, { price: v })} min={0} step={1000} />
                <IconButton label="Xoá dòng" onClick={() => setItems((x) => (x.length > 1 ? x.filter((i) => i.id !== it.id) : x))} disabled={items.length === 1} className="self-center"><X className="size-4" /></IconButton>
              </li>
            ))}
          </ul>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => setItems((x) => [...x, { id: ++seq, desc: "", unit: "", qty: 1, price: 0 }])}>
            <Plus aria-hidden />
            Thêm dòng
          </Button>
          <Opt label="Ghi chú" htmlFor="iv-notes" className="mt-5">
            <textarea id="iv-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-20 rounded-md border border-border-strong bg-surface p-2.5 text-[0.9375rem] text-heading" placeholder="Điều khoản thanh toán, bảo hành…" />
          </Opt>
        </section>
      </div>

      <aside className="lg:col-span-4">
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Số hóa đơn" htmlFor="iv-no" className="col-span-2"><TextInput id="iv-no" value={no} onChange={setNo} /></Opt>
            <Opt label="Ngày" htmlFor="iv-date"><TextInput id="iv-date" type="date" value={date} onChange={setDate} /></Opt>
            <Opt label="Hạn thanh toán" htmlFor="iv-due"><TextInput id="iv-due" type="date" value={due} onChange={setDue} /></Opt>
            <Opt label="Thuế GTGT" htmlFor="iv-vat">
              <SelectInput id="iv-vat" value={vat} onChange={setVat} options={[{ value: "10", label: "10%" }, { value: "8", label: "8%" }, { value: "5", label: "5%" }, { value: "0", label: "0%" }, { value: "none", label: "Không chịu thuế" }]} />
            </Opt>
            <Opt label="Chiết khấu (đ)" htmlFor="iv-disc"><NumberInput id="iv-disc" value={discount} onChange={setDiscount} min={0} step={1000} /></Opt>
          </div>
          <dl className="flex flex-col gap-1.5 border-t border-border pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Cộng tiền hàng</dt><dd className="tabular-nums">{formatMoney(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Chiết khấu</dt><dd className="tabular-nums">-{formatMoney(discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted-foreground">Thuế GTGT</dt><dd className="tabular-nums">{vat === "none" ? "—" : formatMoney(vatAmount)}</dd></div>
            <div className="mt-1 flex justify-between text-base font-semibold text-heading"><dt>Tổng thanh toán</dt><dd className="tabular-nums">{formatMoney(total)} đ</dd></div>
            <dd className="text-xs text-muted-foreground">{numberToVietnamese(total)}</dd>
          </dl>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
            Nhớ thông tin bên bán trên trình duyệt này
          </label>
          <RunBar state={state} onRun={make} label="Tạo hóa đơn PDF" />
          <Results state={state} onReset={reset} />
          <p className="text-xs leading-relaxed text-muted-foreground">Đây là chứng từ bán hàng dạng PDF để gửi khách. Không thay thế hóa đơn điện tử phải lập qua nhà cung cấp được cơ quan thuế chấp thuận.</p>
        </div>
      </aside>
    </div>
  );
}
