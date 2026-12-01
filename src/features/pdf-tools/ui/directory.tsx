"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { categories, toolHref, tools, type CategoryId, type ToolEntry } from "../catalog";
import { ToolIcon } from "../icons";

const FAV_KEY = "kd-tools-favorites";
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

/* Yêu thích lưu trong localStorage; đọc qua useSyncExternalStore để không lệch khi hydrate. */
const favListeners = new Set<() => void>();
const readFavRaw = () => {
  try {
    return localStorage.getItem(FAV_KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
const subscribeFav = (cb: () => void) => {
  favListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    favListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

function useFavorites() {
  const raw = React.useSyncExternalStore(subscribeFav, readFavRaw, () => "[]");
  const favs = React.useMemo(() => {
    try {
      return JSON.parse(raw) as string[];
    } catch {
      return [];
    }
  }, [raw]);
  const toggle = (slug: string) => {
    const next = favs.includes(slug) ? favs.filter((x) => x !== slug) : [...favs, slug];
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
    } catch {}
    favListeners.forEach((l) => l());
  };
  return { favs, toggle };
}

export function ToolsDirectory() {
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState<CategoryId | "all" | "fav">("all");
  const { favs, toggle } = useFavorites();

  const query = norm(q.trim());
  const match = (t: ToolEntry) => !query || norm(`${t.name} ${t.description} ${t.keywords ?? ""} ${t.slug}`).includes(query);
  const readyCount = tools.filter((t) => t.status === "ready").length;

  let sections: { id: string; name: string; items: ToolEntry[] }[];
  if (query) {
    const seen = new Set<string>();
    const items = tools.filter((t) => match(t) && !seen.has(t.slug) && seen.add(t.slug)).sort((a, b) => (a.status === b.status ? 0 : a.status === "ready" ? -1 : 1));
    sections = [{ id: "search", name: `Kết quả cho "${q.trim()}"`, items }];
  } else if (cat === "fav") sections = [{ id: "fav", name: "Yêu thích", items: tools.filter((t) => favs.includes(t.slug)) }];
  else sections = categories.filter((c) => cat === "all" || c.id === cat).map((c) => ({ id: c.id, name: c.name, items: tools.filter((t) => t.categories.includes(c.id)) }));

  return (
    <div>
      <div className="sticky top-[72px] z-20 -mx-5 border-b border-border bg-background/90 px-5 py-4 backdrop-blur-md sm:-mx-8 sm:px-8">
        <label className="relative block">
          <span className="sr-only">Tìm công cụ</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Tìm trong ${readyCount} công cụ, ví dụ: ghép, nén, word…`}
            className="h-12 w-full rounded-full border border-border-strong bg-surface pl-12 pr-4 text-[0.9375rem] text-heading placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary/25"
          />
        </label>
        {!query && (
          <div role="tablist" aria-label="Danh mục" className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {[{ id: "all", name: "Tất cả" }, { id: "fav", name: `Yêu thích${favs.length ? ` (${favs.length})` : ""}` }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={cat === c.id}
                onClick={() => setCat(c.id as typeof cat)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  cat === c.id ? "border-navy bg-navy text-white dark:border-white dark:bg-white dark:text-navy" : "border-border bg-surface text-heading hover:border-border-strong",
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10 flex flex-col gap-14">
        {sections.map((s) => (
          <section key={s.id} aria-labelledby={`cat-${s.id}`}>
            <h2 id={`cat-${s.id}`} className="font-display text-2xl font-semibold tracking-[-0.025em]">
              {s.name}
            </h2>
            {s.items.length === 0 ? (
              <p className="mt-4 text-muted-foreground">
                {s.id === "fav" ? "Chưa có công cụ yêu thích. Bấm hình ngôi sao trên thẻ công cụ để thêm." : "Không tìm thấy công cụ phù hợp."}
              </p>
            ) : (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {s.items.map((t) => (
                  <li key={t.slug}>
                    <ToolCard t={t} fav={favs.includes(t.slug)} onFav={() => toggle(t.slug)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function ToolCard({ t, fav, onFav }: { t: ToolEntry; fav: boolean; onFav: () => void }) {
  const ready = t.status === "ready";
  const body = (
    <>
      <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-xl", ready ? "bg-primary-soft text-primary" : "bg-surface-2 text-muted-foreground")}>
        <ToolIcon name={t.icon} className="size-5" />
      </span>
      <span className="min-w-0 flex-1 pr-6">
        <span className={cn("block font-semibold leading-snug", ready ? "text-heading group-hover:text-primary" : "text-muted-foreground")}>{t.name}</span>
        <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{t.description}</span>
        {!ready && <span className="mt-2 inline-block rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Sắp có</span>}
      </span>
    </>
  );
  return (
    <div className="relative h-full">
      {ready ? (
        <Link href={toolHref(t)} className="group flex h-full gap-3.5 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/40">
          {body}
        </Link>
      ) : (
        <div className="flex h-full gap-3.5 rounded-2xl border border-dashed border-border bg-transparent p-4" aria-disabled>
          {body}
        </div>
      )}
      {ready && (
        <button
          type="button"
          onClick={onFav}
          aria-pressed={fav}
          aria-label={fav ? `Bỏ ${t.name} khỏi yêu thích` : `Thêm ${t.name} vào yêu thích`}
          className="absolute right-2.5 top-2.5 inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-2 hover:text-heading"
        >
          <Star className={cn("size-4", fav && "fill-[#f5a524] text-[#f5a524]")} aria-hidden />
        </button>
      )}
    </div>
  );
}
