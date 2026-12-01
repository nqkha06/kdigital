# syntax=docker/dockerfile:1.7
# Image production cho KDigital (Next.js standalone + Prisma).
# Build:  docker build -t kdigital .
# Chạy:   xem docker-compose.prod.yml và DEPLOY.md

ARG NODE_VERSION=24

# ---------- 1. Cài dependency ----------
FROM node:${NODE_VERSION}-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY scripts/copy-pdfjs-assets.mjs ./scripts/
# postinstall chạy `prisma generate`; DATABASE_URL giả chỉ để prisma.config.ts đọc được.
RUN --mount=type=cache,target=/root/.npm \
    DATABASE_URL="postgresql://build:build@localhost:5432/build" npm ci --no-audit --no-fund

# ---------- 2. Build ----------
FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# URL công khai được nhúng vào metadata lúc build. Truyền bằng --build-arg (Dokploy: Build Args).
ARG NEXT_PUBLIC_SITE_URL=https://kdigital.vn
ARG R2_PUBLIC_URL=
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} R2_PUBLIC_URL=${R2_PUBLIC_URL}
# Build không cần database: các truy vấn trả về rỗng, nội dung thật được nạp sau khi container khởi động.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate \
 && node scripts/copy-pdfjs-assets.mjs \
 && KD_BUILD_SKIP_DB=1 npx next build \
 && node scripts/build-ops.mjs

# ---------- 3. Công cụ migrate/seed ----------
FROM node:${NODE_VERSION}-slim AS ops
WORKDIR /ops
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/.ops ./
RUN --mount=type=cache,target=/root/.npm \
    npm install --omit=dev --no-audit --no-fund --no-package-lock

# ---------- 4. Runtime ----------
FROM node:${NODE_VERSION}-slim AS runner
WORKDIR /app
# Công cụ PDF phía máy chủ: Ghostscript (nén, thang xám, PDF/A, TIFF), qpdf (mật khẩu, sửa lỗi, tối ưu web),
# LibreOffice không giao diện (Office → PDF), Tesseract (OCR tiếng Việt), poppler (SVG, kiểm tra lớp chữ),
# ImageMagick + libheif + img2pdf (HEIC/TIFF) và font có đủ dấu tiếng Việt.
# Plugin HEVC của libheif là gói riêng trên Debian mới; bookworm đã gộp sẵn trong libheif1.
RUN apt-get update && apt-get install -y --no-install-recommends \
      openssl ca-certificates tini \
      ghostscript qpdf poppler-utils \
      tesseract-ocr tesseract-ocr-vie tesseract-ocr-eng \
      imagemagick img2pdf \
      $(apt-cache show libheif-plugin-libde265 >/dev/null 2>&1 && echo libheif-plugin-libde265) \
      libreoffice-writer-nogui libreoffice-calc-nogui libreoffice-impress-nogui libreoffice-draw-nogui \
      fonts-dejavu-core fonts-liberation2 fonts-noto-core fonts-crosextra-carlito fonts-crosextra-caladea \
      python3 python3-venv \
 && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/pdf2docx && /opt/pdf2docx/bin/pip install --no-cache-dir "pymupdf==2.2" "python-docx==1.2.0" \
 && groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0

COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=ops --chown=nextjs:nodejs /ops /ops
COPY --chown=nextjs:nodejs scripts/docker-entrypoint.sh scripts/warmup.mjs ./scripts/
# PDF sang Word: script Python (PyMuPDF + python-docx trong /opt/pdf2docx) – src/server/tools/pdf-to-word.ts.
COPY --chown=nextjs:nodejs scripts/tools/pdf_to_docx.py scripts/tools/kd_pdf2docx.py ./scripts/tools/
RUN chmod +x scripts/docker-entrypoint.sh && mkdir -p storage/uploads .next/cache && chown -R nextjs:nodejs storage .next/cache

USER nextjs
EXPOSE 3000
# Ảnh upload khi chưa cấu hình R2. Gắn volume để không mất khi deploy lại.
VOLUME ["/app/storage/uploads"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--", "scripts/docker-entrypoint.sh"]
