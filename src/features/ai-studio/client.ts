"use client";

import * as React from "react";

import type { JobView, MediaData, ResearchData, ReviewData, SeoSuggestions } from "@/lib/editorial/types";
import { cancelJobAction, retryJobAction, saveSessionAction, startJobAction, type ActionResult } from "./actions";

/** Khoá idempotency cho mỗi thao tác người dùng (gửi lại khi mạng lỗi vẫn ra đúng một job). */
export const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "") : `${Date.now()}${Math.random().toString(36).slice(2)}`);

export interface SessionState {
  version: number;
  research: ResearchData | null;
  review: ReviewData | null;
  seo: SeoSuggestions | null;
  media: MediaData | null;
  post: { id: string; slug: string; status: string; title: string; updatedAt: string } | null;
  postSyncedAt: string | null;
  jobs: JobView[];
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store", headers: { accept: "application/json" } });
  if (res.status === 401) throw new Error("Phiên đăng nhập đã hết hạn. Tải lại trang để đăng nhập (nội dung chưa lưu vẫn được giữ trên trình duyệt).");
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? `Lỗi ${res.status}`);
  return (await res.json()) as T;
}

export const fetchJob = (id: string) => getJson<JobView>(`/api/ai/jobs/${id}`);
export const fetchSessionState = (id: string) => getJson<SessionState>(`/api/ai/sessions/${id}`);

export const isActive = (j: Pick<JobView, "status">) => j.status === "QUEUED" || j.status === "RUNNING";

/**
 * Theo dõi các tác vụ AI của phiên: poll khi còn tác vụ đang chạy, gọi onSettled khi một tác vụ kết thúc.
 * Poll dừng khi tab ẩn để không tốn tài nguyên; tác vụ vẫn chạy phía server.
 */
export function useJobs(sessionId: string, initial: JobView[], onSettled: (job: JobView) => void) {
  const [jobs, setJobs] = React.useState<Record<string, JobView>>(() => Object.fromEntries(initial.map((j) => [j.id, j])));
  const settledRef = React.useRef(onSettled);
  React.useEffect(() => {
    settledRef.current = onSettled;
  });
  const active = Object.values(jobs).filter(isActive);
  const activeIds = active.map((j) => j.id).join(",");

  React.useEffect(() => {
    if (!activeIds) return;
    let stopped = false;
    const tick = async () => {
      if (document.hidden) return;
      for (const id of activeIds.split(",")) {
        try {
          const j = await fetchJob(id);
          if (stopped) return;
          setJobs((prev) => {
            const before = prev[id];
            if (before && isActive(before) && !isActive(j)) queueMicrotask(() => settledRef.current(j));
            return { ...prev, [id]: j };
          });
        } catch {
          // Mạng chập chờn: thử lại ở nhịp sau.
        }
      }
    };
    const t = setInterval(tick, 1500);
    void tick();
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [activeIds]);

  const start = React.useCallback(
    async (params: Record<string, unknown> & { kind: string }): Promise<ActionResult<string>> => {
      const res = await startJobAction(sessionId, newKey(), params);
      if (res.ok) {
        const placeholder: JobView = { id: res.data, kind: params.kind, status: "QUEUED", progress: 0, stage: "Đang chờ xử lý", attempts: 0, maxAttempts: 3, errorCode: null, errorMessage: null, result: null, costUsd: null, createdAt: new Date().toISOString(), finishedAt: null };
        setJobs((prev) => ({ ...prev, [res.data]: prev[res.data] ?? placeholder }));
      }
      return res;
    },
    [sessionId],
  );

  const cancel = React.useCallback(async (id: string) => {
    const res = await cancelJobAction(id);
    if (res.ok && res.data === "CANCELLED") setJobs((prev) => ({ ...prev, [id]: { ...prev[id], status: "CANCELLED", stage: "Đã huỷ" } }));
    return res;
  }, []);

  const retry = React.useCallback(async (id: string) => {
    const res = await retryJobAction(id, newKey());
    if (res.ok) {
      setJobs((prev) => ({ ...prev, [res.data]: { ...prev[id], id: res.data, status: "QUEUED", progress: 0, stage: "Đang chờ xử lý", errorCode: null, errorMessage: null, result: null } }));
    }
    return res;
  }, []);

  const latest = React.useCallback(
    (kind: string) =>
      Object.values(jobs)
        .filter((j) => j.kind === kind)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null,
    [jobs],
  );

  const merge = React.useCallback((list: JobView[]) => setJobs((prev) => ({ ...prev, ...Object.fromEntries(list.map((j) => [j.id, prev[j.id] && isActive(prev[j.id]) ? prev[j.id] : j])) })), []);

  return { jobs, active, start, cancel, retry, latest, merge };
}

/* ------------------------------------------------------------------ Autosave */

export type SaveStatus = "saved" | "dirty" | "saving" | "error" | "conflict";

export interface SavePayload {
  title: string;
  content: unknown;
  outline: unknown;
  meta: unknown;
  coverUrl: string;
  coverAlt: string;
}

const backupKey = (id: string) => `kd-studio-backup:${id}`;

/** Chuỗi thô trong localStorage (giá trị nguyên thuỷ, ổn định cho useSyncExternalStore). */
export function readBackupRaw(id: string): string | null {
  try {
    return window.localStorage.getItem(backupKey(id));
  } catch {
    return null;
  }
}

export function readBackup(id: string): { version: number; savedAt: string; payload: SavePayload } | null {
  try {
    const raw = window.localStorage.getItem(backupKey(id));
    return raw ? (JSON.parse(raw) as { version: number; savedAt: string; payload: SavePayload }) : null;
  } catch {
    return null;
  }
}

export function clearBackup(id: string) {
  try {
    window.localStorage.removeItem(backupKey(id));
  } catch {
    // Trình duyệt chặn localStorage: bỏ qua.
  }
}

/**
 * Tự lưu bản làm việc (2 giây sau lần sửa cuối) với khoá phiên bản.
 * Bản sao dự phòng ghi vào localStorage mỗi lần sửa — khôi phục được khi mất mạng hoặc đóng tab đột ngột.
 */
export function useAutosave(sessionId: string, initialVersion: number, getPayload: () => SavePayload) {
  const [status, setStatus] = React.useState<SaveStatus>("saved");
  const [savedAt, setSavedAt] = React.useState<Date | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [serverVersion, setServerVersion] = React.useState<number | null>(null);
  const version = React.useRef(initialVersion);
  const dirty = React.useRef(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = React.useRef<Promise<boolean> | null>(null);
  const payloadRef = React.useRef(getPayload);
  React.useEffect(() => {
    payloadRef.current = getPayload;
  });

  const save = React.useCallback(
    async (source: "AUTOSAVE" | "MANUAL" = "AUTOSAVE", note?: string, overrideBase?: number): Promise<boolean> => {
      if (inflight.current) await inflight.current;
      if (!dirty.current && source === "AUTOSAVE" && overrideBase === undefined) return true;
      const run = (async () => {
        dirty.current = false;
        setStatus("saving");
        const res = await saveSessionAction({ sessionId, baseVersion: overrideBase ?? version.current, source, note, ...payloadRef.current() }).catch(() => null);
        if (!res || !res.ok) {
          dirty.current = true;
          setStatus("error");
          setError(res && !res.ok ? res.message : "Mất kết nối. Bản sao đã được giữ trên trình duyệt này.");
          return false;
        }
        if (!res.data.ok) {
          dirty.current = true;
          setStatus("conflict");
          setServerVersion(res.data.serverVersion);
          setError(res.data.message);
          return false;
        }
        version.current = res.data.version;
        setSavedAt(new Date(res.data.savedAt));
        setError(null);
        if (!dirty.current) {
          setStatus("saved");
          clearBackup(sessionId);
        } else setStatus("dirty");
        return true;
      })();
      inflight.current = run;
      try {
        return await run;
      } finally {
        inflight.current = null;
      }
    },
    [sessionId],
  );

  const markDirty = React.useCallback(() => {
    dirty.current = true;
    setStatus((s) => (s === "conflict" ? s : "dirty"));
    try {
      window.localStorage.setItem(backupKey(sessionId), JSON.stringify({ version: version.current, savedAt: new Date().toISOString(), payload: payloadRef.current() }));
    } catch {
      // Hết dung lượng/chặn storage: vẫn còn autosave lên server.
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save("AUTOSAVE"), 2000);
  }, [save, sessionId]);

  /** Lưu ngay (trước khi chạy tác vụ AI đọc nội dung từ server, trước khi rời trang…). */
  const flush = React.useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (status === "conflict") return false;
    return save("AUTOSAVE");
  }, [save, status]);

  const overwrite = React.useCallback(async () => {
    if (serverVersion === null) return false;
    dirty.current = true;
    const ok = await save("MANUAL", "Ghi đè bản trên máy chủ", serverVersion);
    if (ok) setServerVersion(null);
    return ok;
  }, [save, serverVersion]);

  const setVersion = React.useCallback((v: number) => {
    version.current = v;
  }, []);

  React.useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current || inflight.current) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  return { status, savedAt, error, markDirty, flush, save, overwrite, version, setVersion, serverVersion };
}

export function relativeTime(d: Date | null, now = Date.now()) {
  if (!d) return "";
  const s = Math.round((now - d.getTime()) / 1000);
  if (s < 10) return "vừa xong";
  if (s < 60) return `${s} giây trước`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} phút trước`;
  return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

/** JSON có thứ tự khoá cố định — so sánh tài liệu bất kể thứ tự khoá (JSONB sắp xếp lại khoá). */
export function stableJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.keys(v as object)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableJson((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(v ?? null);
}
