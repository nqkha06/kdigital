import "server-only";

type Level = "info" | "warn" | "error";

/** Logger JSON một dòng — dễ đọc trên Dokploy/Docker logs. */
function log(level: Level, event: string, data?: Record<string, unknown>) {
  const entry: Record<string, unknown> = { level, event, time: new Date().toISOString(), ...data };
  if (data?.error instanceof Error) {
    entry.error = { name: data.error.name, message: data.error.message, stack: data.error.stack };
  }
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (event: string, data?: Record<string, unknown>) => log("info", event, data),
  warn: (event: string, data?: Record<string, unknown>) => log("warn", event, data),
  error: (event: string, data?: Record<string, unknown>) => log("error", event, data),
};
