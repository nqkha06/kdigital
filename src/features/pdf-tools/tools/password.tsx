"use client";

import * as React from "react";
import { Check as CheckIcon, Copy, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Check, NumberInput, Opt, Range } from "../ui/kit";

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
};
const AMBIGUOUS = /[Il1O0o|`'"]/g;

/** Số ngẫu nhiên không lệch trong [0, max) từ crypto.getRandomValues. */
function randInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

function generate(len: number, opts: Record<keyof typeof SETS, boolean>, noAmbiguous: boolean) {
  const sets = (Object.keys(SETS) as (keyof typeof SETS)[]).filter((k) => opts[k]).map((k) => (noAmbiguous ? SETS[k].replace(AMBIGUOUS, "") : SETS[k]));
  if (sets.length === 0) return "";
  const all = sets.join("");
  // Bảo đảm có ít nhất một ký tự mỗi nhóm đã chọn.
  const chars = sets.map((s) => s[randInt(s.length)]);
  while (chars.length < len) chars.push(all[randInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.slice(0, len).join("");
}

function strength(len: number, poolSize: number) {
  const bits = Math.round(len * Math.log2(Math.max(poolSize, 1)));
  if (bits < 50) return { bits, label: "Yếu", tone: "bg-danger" };
  if (bits < 80) return { bits, label: "Khá", tone: "bg-tone-amber-solid" };
  return { bits, label: "Mạnh", tone: "bg-success" };
}

export default function PasswordTool() {
  const [len, setLen] = React.useState(20);
  const [count, setCount] = React.useState(5);
  const [opts, setOpts] = React.useState({ lower: true, upper: true, digits: true, symbols: true });
  const [noAmb, setNoAmb] = React.useState(true);
  const [nonce, setNonce] = React.useState(0);
  const [copied, setCopied] = React.useState<number | null>(null);
  // nonce đổi = tạo lại danh sách; mọi thay đổi tuỳ chọn cũng tạo lại.
  const list = React.useMemo(() => {
    void nonce;
    return Array.from({ length: Math.min(50, Math.max(1, count)) }, () => generate(len, opts, noAmb));
  }, [len, opts, noAmb, count, nonce]);
  const regen = () => setNonce((n) => n + 1);

  const pool = (Object.keys(SETS) as (keyof typeof SETS)[]).filter((k) => opts[k]).reduce((n, k) => n + (noAmb ? SETS[k].replace(AMBIGUOUS, "") : SETS[k]).length, 0);
  const st = strength(len, pool);

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {list.map((p, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-4 py-3">
              <code className="min-w-0 break-all font-mono text-[15px] text-heading">{p}</code>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await navigator.clipboard.writeText(p);
                  setCopied(i);
                  setTimeout(() => setCopied(null), 1200);
                }}
              >
                {copied === i ? <CheckIcon aria-hidden /> : <Copy aria-hidden />}
                {copied === i ? "Đã chép" : "Chép"}
              </Button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">Mật khẩu được sinh bằng bộ sinh số ngẫu nhiên của trình duyệt (crypto.getRandomValues) và không được gửi đi đâu.</p>
      </div>
      <aside className="lg:col-span-4">
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <Opt label="Độ dài" htmlFor="pw-len">
            <Range id="pw-len" value={len} onChange={setLen} min={6} max={64} />
          </Opt>
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Độ mạnh: {st.bits} bit</span>
              <span className="font-medium text-heading">{st.label}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className={`h-full ${st.tone}`} style={{ width: `${Math.min(100, (st.bits / 128) * 100)}%` }} />
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <Check checked={opts.lower} onChange={(v) => setOpts((o) => ({ ...o, lower: v }))} label="Chữ thường (a-z)" />
            <Check checked={opts.upper} onChange={(v) => setOpts((o) => ({ ...o, upper: v }))} label="Chữ hoa (A-Z)" />
            <Check checked={opts.digits} onChange={(v) => setOpts((o) => ({ ...o, digits: v }))} label="Chữ số (0-9)" />
            <Check checked={opts.symbols} onChange={(v) => setOpts((o) => ({ ...o, symbols: v }))} label="Ký hiệu (!@#…)" />
            <Check checked={noAmb} onChange={setNoAmb} label="Bỏ ký tự dễ nhầm (I, l, 1, O, 0)" />
          </div>
          <Opt label="Số lượng" htmlFor="pw-count">
            <NumberInput id="pw-count" value={count} onChange={setCount} min={1} max={50} />
          </Opt>
          <Button size="lg" className="h-12 rounded-full" onClick={regen}>
            <RefreshCw aria-hidden />
            Tạo mật khẩu mới
          </Button>
        </div>
      </aside>
    </div>
  );
}
