"use client";

import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

/** Nút chuyển sáng/tối. Trạng thái đọc từ class trên <html> nên không gây lệch hydration. */
export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.classList.contains("dark") ? "light" : "dark";
    root.classList.toggle("dark", next === "dark");
    root.style.colorScheme = next;
    try {
      localStorage.setItem("kd-theme", next);
    } catch {
      // localStorage có thể bị chặn (chế độ riêng tư) — bỏ qua.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Chuyển giao diện sáng/tối"
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-heading",
        className,
      )}
    >
      <Sun className="size-[18px] dark:hidden" aria-hidden />
      <Moon className="hidden size-[18px] dark:block" aria-hidden />
    </button>
  );
}
