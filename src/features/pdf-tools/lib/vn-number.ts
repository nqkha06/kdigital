/** Đọc số tiền bằng chữ tiếng Việt, ví dụ 1.250.000 → "Một triệu hai trăm năm mươi nghìn đồng". */
const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const UNITS = ["", " nghìn", " triệu", " tỷ", " nghìn tỷ", " triệu tỷ"];

function readTriple(n: number, full: boolean) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const parts: string[] = [];
  if (full || h > 0) parts.push(`${DIGITS[h]} trăm`);
  if (t > 1) {
    parts.push(`${DIGITS[t]} mươi`);
    if (u === 1) parts.push("mốt");
    else if (u === 4) parts.push("tư");
    else if (u === 5) parts.push("lăm");
    else if (u > 0) parts.push(DIGITS[u]);
  } else if (t === 1) {
    parts.push("mười");
    if (u === 5) parts.push("lăm");
    else if (u > 0) parts.push(DIGITS[u]);
  } else if (u > 0) {
    if (full || h > 0) parts.push("linh");
    parts.push(DIGITS[u]);
  }
  return parts.join(" ");
}

export function numberToVietnamese(value: number) {
  let n = Math.round(Math.abs(value));
  if (n === 0) return "Không đồng";
  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    words.push(readTriple(g, i < groups.length - 1) + UNITS[i]);
  }
  const s = words.join(" ").replace(/\s+/g, " ").trim();
  return `${value < 0 ? "Âm " : ""}${s.charAt(0).toUpperCase()}${s.slice(1)} đồng`;
}

export const formatMoney = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n));
