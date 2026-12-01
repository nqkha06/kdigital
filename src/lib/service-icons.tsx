import type { LucideIcon } from "lucide-react";
import {
  Code2,
  Gauge,
  Globe,
  LayoutTemplate,
  MousePointerClick,
  Palette,
  Search,
  Server,
  ShoppingBag,
  Smartphone,
  Wrench,
} from "lucide-react";

/** Icon dịch vụ lưu trong DB dưới dạng khoá chuỗi; map sang component tại đây (dùng được cả server lẫn client). */
export const serviceIcons = {
  "layout-template": LayoutTemplate,
  "mouse-pointer-click": MousePointerClick,
  "shopping-bag": ShoppingBag,
  code: Code2,
  wrench: Wrench,
  globe: Globe,
  smartphone: Smartphone,
  search: Search,
  palette: Palette,
  server: Server,
  gauge: Gauge,
} satisfies Record<string, LucideIcon>;

export type ServiceIconKey = keyof typeof serviceIcons;
export const serviceIconKeys = Object.keys(serviceIcons) as ServiceIconKey[];

export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const Icon = serviceIcons[name as ServiceIconKey] ?? LayoutTemplate;
  return <Icon className={className} aria-hidden />;
}
