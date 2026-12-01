// Đóng gói công cụ vận hành (migrate + seed) cho image production.
// Kết quả: thư mục .ops/ gồm package.json tối giản, prisma/, prisma.config.ts và seed.mjs đã bundle.
// Chạy trong Dockerfile; ít khi cần chạy tay.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const OUT = ".ops";
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const version = (name) => {
  const v = lock.packages?.[`node_modules/${name}`]?.version;
  if (!v) throw new Error(`Không tìm thấy phiên bản ${name} trong package-lock.json`);
  return v;
};

// Các gói này giữ nguyên ở node_modules (có engine/binary hoặc cần cho CLI).
const external = ["prisma", "@prisma/client", "@prisma/adapter-pg", "pg", "dotenv"];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

await build({
  entryPoints: ["prisma/seed.ts"],
  outfile: `${OUT}/seed.mjs`,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  external: [...external, "@prisma/client/*", "@prisma/adapter-pg/*"],
  banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' },
  logLevel: "warning",
});

await cp("prisma/schema.prisma", `${OUT}/prisma/schema.prisma`);
await cp("prisma/migrations", `${OUT}/prisma/migrations`, { recursive: true });
await writeFile(
  `${OUT}/prisma.config.ts`,
  `import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node seed.mjs" },
  datasource: { url: env("DATABASE_URL") },
});
`,
);
await writeFile(
  `${OUT}/package.json`,
  JSON.stringify(
    {
      name: "kdigital-ops",
      private: true,
      type: "module",
      dependencies: Object.fromEntries(external.map((n) => [n, version(n)])),
    },
    null,
    2,
  ) + "\n",
);
console.log(`Đã tạo ${OUT}/ (${external.map((n) => `${n}@${version(n)}`).join(", ")})`);
