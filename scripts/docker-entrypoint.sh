#!/bin/sh
# Khởi động container production:
# 1. Chạy migration (tắt bằng SKIP_MIGRATIONS=1)
# 2. Seed khi RUN_SEED=1 (tạo admin đầu tiên + nội dung mẫu; an toàn khi chạy lại)
# 3. Chạy server, sau đó xoá cache build (vốn được tạo khi không có DB) và làm nóng các trang
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "[entrypoint] Thiếu DATABASE_URL" >&2
  exit 1
fi

if [ "${SKIP_MIGRATIONS:-0}" != "1" ]; then
  echo "[entrypoint] prisma migrate deploy"
  (cd /ops && npx --no-install prisma migrate deploy)
fi

if [ "${RUN_SEED:-0}" = "1" ]; then
  echo "[entrypoint] seed"
  (cd /ops && node seed.mjs)
fi

node server.js &
SERVER_PID=$!

trap 'kill -TERM "$SERVER_PID" 2>/dev/null' TERM INT

# Không chặn server nếu bước làm nóng lỗi.
node scripts/warmup.mjs || echo "[entrypoint] warmup lỗi, bỏ qua" >&2 &

wait "$SERVER_PID"
