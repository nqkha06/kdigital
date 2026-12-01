// Đổi tên 3 migration bị xếp sai thứ tự trong bảng _prisma_migrations của database đã chạy chúng.
// Chúng sửa bảng do 20261122000000_content tạo ra nhưng mang mốc 20261121…, nên database mới chạy lỗi.
// Thư mục đã đổi tên sang 2026112201…; script này chỉ cập nhật tên đã ghi, không đụng dữ liệu.
// Chạy tự động trước `npm run db:migrate` và `npm run db:deploy`. Chạy nhiều lần vẫn an toàn.
import "dotenv/config";
import pg from "pg";

const RENAMES = [
  ["20261121090000_template_catalog_pricing", "20261122010000_template_catalog_pricing"],
  ["20261121091000_optional_feature_price_status", "20261122011000_optional_feature_price_status"],
  ["20261121092000_faq_entries", "20261122012000_faq_entries"],
];

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("repair-migration-names: chưa có DATABASE_URL, bỏ qua.");
  process.exit(0);
}

const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  const { rows } = await client.query("SELECT to_regclass('_prisma_migrations') AS t");
  if (!rows[0].t) process.exit(0);
  let changed = 0;
  for (const [from, to] of RENAMES) {
    const res = await client.query("UPDATE _prisma_migrations SET migration_name = $2 WHERE migration_name = $1", [from, to]);
    changed += res.rowCount ?? 0;
  }
  if (changed) console.log(`repair-migration-names: đã đổi tên ${changed} migration trong _prisma_migrations.`);
} catch (error) {
  console.error("repair-migration-names: không kết nối được database —", error.message);
  process.exitCode = 0;
} finally {
  await client.end().catch(() => {});
}
