"use client";

import * as React from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ChoiceCard, Field, Input, Select, Textarea } from "@/components/ui/form-controls";

type Kind = "url" | "text" | "phone" | "email" | "wifi";

const kinds: { id: Kind; label: string; hint: string }[] = [
  { id: "url", label: "Đường dẫn", hint: "Website, landing page" },
  { id: "text", label: "Văn bản", hint: "Nội dung tự do" },
  { id: "phone", label: "Số điện thoại", hint: "Bấm để gọi" },
  { id: "email", label: "Email", hint: "Mở thư soạn sẵn" },
  { id: "wifi", label: "Wi-Fi", hint: "Quét để kết nối" },
];

/** Escape ký tự đặc biệt trong chuỗi Wi-Fi (chuẩn MECARD). */
const wifiEscape = (s: string) => s.replace(/([\;,:"])/g, "\\$1");

/**
 * Tạo mã QR hoàn toàn trên trình duyệt — dữ liệu không gửi lên máy chủ.
 */
export function QrGenerator() {
  const [kind, setKind] = React.useState<Kind>("url");
  const [url, setUrl] = React.useState("https://kdigital.vn");
  const [text, setText] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [ssid, setSsid] = React.useState("");
  const [wifiPass, setWifiPass] = React.useState("");
  const [security, setSecurity] = React.useState<"WPA" | "WEP" | "nopass">("WPA");
  const [fg, setFg] = React.useState("#0b1b36");
  const [bg, setBg] = React.useState("#ffffff");
  const [ecc, setEcc] = React.useState<"L" | "M" | "Q" | "H">("M");
  const [svg, setSvg] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const payload = React.useMemo(() => {
    switch (kind) {
      case "url":
        return url.trim();
      case "text":
        return text;
      case "phone":
        return phone.trim() ? `tel:${phone.replace(/[^\d+]/g, "")}` : "";
      case "email":
        return email.trim() ? `mailto:${email.trim()}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}` : "";
      case "wifi":
        return ssid ? `WIFI:T:${security};S:${wifiEscape(ssid)};${security !== "nopass" ? `P:${wifiEscape(wifiPass)};` : ""};` : "";
    }
  }, [kind, url, text, phone, email, subject, ssid, wifiPass, security]);

  React.useEffect(() => {
    let cancelled = false;
    if (!payload) {
      // Cập nhật bất đồng bộ để không setState trực tiếp trong effect.
      Promise.resolve().then(() => {
        if (!cancelled) {
          setSvg("");
          setError(null);
        }
      });
      return () => {
        cancelled = true;
      };
    }
    QRCode.toString(payload, { type: "svg", errorCorrectionLevel: ecc, margin: 2, color: { dark: fg, light: bg } })
      .then((out) => {
        if (!cancelled) {
          setSvg(out);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Nội dung quá dài để tạo mã QR. Hãy rút ngắn hoặc giảm mức chống lỗi.");
      });
    return () => {
      cancelled = true;
    };
  }, [payload, ecc, fg, bg]);

  function download(type: "svg" | "png") {
    if (!svg) return;
    const name = `ma-qr-${kind}`;
    if (type === "svg") {
      const blob = new Blob([svg], { type: "image/svg+xml" });
      triggerDownload(URL.createObjectURL(blob), `${name}.svg`);
      return;
    }
    QRCode.toDataURL(payload, { errorCorrectionLevel: ecc, margin: 2, width: 1024, color: { dark: fg, light: bg } }).then((dataUrl) => triggerDownload(dataUrl, `${name}.png`));
  }

  // Cảnh báo khi tương phản thấp — máy quét khó đọc.
  const lowContrast = luminance(bg) - luminance(fg) < 0.4;

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="flex flex-col gap-8 lg:col-span-7">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 font-semibold text-heading">Loại nội dung</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {kinds.map((k) => (
              <ChoiceCard key={k.id} type="radio" name="kind" value={k.id} label={k.label} hint={k.hint} checked={kind === k.id} onChange={() => setKind(k.id)} className="p-3" />
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-5">
          {kind === "url" && (
            <Field label="Đường dẫn" htmlFor="qr-url" required>
              <Input id="qr-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
            </Field>
          )}
          {kind === "text" && (
            <Field label="Văn bản" htmlFor="qr-text" required hint={`${text.length} ký tự`}>
              <Textarea id="qr-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={1200} />
            </Field>
          )}
          {kind === "phone" && (
            <Field label="Số điện thoại" htmlFor="qr-phone" required>
              <Input id="qr-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0901 234 567" />
            </Field>
          )}
          {kind === "email" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Email" htmlFor="qr-email" required>
                <Input id="qr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Tiêu đề thư" htmlFor="qr-subject">
                <Input id="qr-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
              </Field>
            </div>
          )}
          {kind === "wifi" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Tên mạng (SSID)" htmlFor="qr-ssid" required>
                <Input id="qr-ssid" value={ssid} onChange={(e) => setSsid(e.target.value)} />
              </Field>
              <Field label="Bảo mật" htmlFor="qr-sec">
                <Select id="qr-sec" value={security} onChange={(e) => setSecurity(e.target.value as typeof security)}>
                  <option value="WPA">WPA/WPA2/WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Không mật khẩu</option>
                </Select>
              </Field>
              {security !== "nopass" && (
                <Field label="Mật khẩu" htmlFor="qr-pass" className="sm:col-span-2" hint="Mật khẩu chỉ nằm trong trình duyệt của bạn, không gửi đi đâu.">
                  <Input id="qr-pass" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} autoComplete="off" />
                </Field>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Màu mã" htmlFor="qr-fg">
            <Input id="qr-fg" type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="p-1" />
          </Field>
          <Field label="Màu nền" htmlFor="qr-bg">
            <Input id="qr-bg" type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="p-1" />
          </Field>
          <Field label="Mức chống lỗi" htmlFor="qr-ecc" hint="Cao hơn: chịu bẩn/che tốt hơn, mã dày hơn.">
            <Select id="qr-ecc" value={ecc} onChange={(e) => setEcc(e.target.value as typeof ecc)}>
              <option value="L">Thấp (7%)</option>
              <option value="M">Trung bình (15%)</option>
              <option value="Q">Khá (25%)</option>
              <option value="H">Cao (30%)</option>
            </Select>
          </Field>
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="flex flex-col items-center gap-5 rounded-xl border border-border bg-surface p-6 lg:sticky lg:top-24">
          <div className="flex aspect-square w-full max-w-[320px] items-center justify-center overflow-hidden rounded-lg border border-border" style={{ background: bg }}>
            {svg ? (
              <div className="size-full [&>svg]:size-full" role="img" aria-label="Mã QR đã tạo" dangerouslySetInnerHTML={{ __html: svg }} />
            ) : (
              <p className="px-6 text-center text-sm text-muted-foreground">Nhập nội dung để tạo mã QR.</p>
            )}
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          {svg && lowContrast && <p className="text-sm text-tone-amber">Màu mã và màu nền quá gần nhau, nhiều máy quét sẽ không đọc được.</p>}
          <div className="flex w-full flex-wrap justify-center gap-3">
            <Button type="button" onClick={() => download("png")} disabled={!svg}>
              <Download aria-hidden />
              Tải PNG
            </Button>
            <Button type="button" variant="secondary" onClick={() => download("svg")} disabled={!svg}>
              <Download aria-hidden />
              Tải SVG
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">Quét thử bằng điện thoại trước khi in.</p>
        </div>
      </div>
    </div>
  );
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  if (href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function luminance(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
