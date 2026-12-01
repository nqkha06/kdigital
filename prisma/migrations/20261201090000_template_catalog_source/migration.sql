-- Kho website mẫu: database là nguồn dữ liệu duy nhất.
-- Thêm trạng thái hoàn thiện, ghi chú bản xem trước, nguồn ảnh, tìm kiếm không dấu;
-- ảnh có loại (đại diện / toàn trang / màn hình) và thiết bị; bỏ sơ đồ bố cục vẽ tay (layout, accent).

CREATE TYPE "TemplateImageKind" AS ENUM ('COVER', 'FULL_PAGE', 'SCREEN');
CREATE TYPE "ImageDevice" AS ENUM ('DESKTOP', 'MOBILE');

ALTER TABLE "Template"
  ADD COLUMN "stageLabel" VARCHAR(60),
  ADD COLUMN "previewNote" TEXT,
  ADD COLUMN "sourceLabel" VARCHAR(80),
  ADD COLUMN "sourceUrl" VARCHAR(255),
  ADD COLUMN "sourceNote" VARCHAR(600),
  ADD COLUMN "publishedAt" TIMESTAMP(3),
  ADD COLUMN "searchText" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Template" ALTER COLUMN "isPublished" SET DEFAULT false;
UPDATE "Template" SET "publishedAt" = "updatedAt" WHERE "isPublished";

UPDATE "Template" t SET "searchText" = translate(
  lower(t."name" || ' ' || t."industry" || ' ' || coalesce(c."name", '') || ' ' || t."summary" || ' ' || coalesce(t."code", '')),
  'àáâãäåèéêëìíîïòóôõöùúûüýÿāăąďđēĕėęěĩīĭįōŏőũūŭůűųŷơưǎǐǒǔǖǘǚǜǟǡǫǭǻȁȃȅȇȉȋȍȏȕȗȧȩȫȭȯȱȳḁḋḍḏḑḓḕḗḙḛḝḭḯṍṏṑṓṳṵṷṹṻẏẙạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ', 'aaaaaaeeeeiiiiooooouuuuyyaaaddeeeeeiiiiooouuuuuuyouaiouuuuuaaooaaaeeiioouuaeooooyadddddeeeeeiioooouuuuuyyaaaaaaaaaaaaeeeeeeeeiioooooooooooouuuuuuuyyyy')
FROM "TemplateCategory" c WHERE c."id" = t."categoryId";

ALTER TABLE "TemplateImage"
  ADD COLUMN "label" VARCHAR(80) NOT NULL DEFAULT '',
  ADD COLUMN "kind" "TemplateImageKind" NOT NULL DEFAULT 'SCREEN',
  ADD COLUMN "device" "ImageDevice" NOT NULL DEFAULT 'DESKTOP',
  ADD COLUMN "width" INTEGER,
  ADD COLUMN "height" INTEGER;

-- Ảnh đầu tiên của mỗi mẫu trước đây là ảnh đại diện.
UPDATE "TemplateImage" SET "kind" = 'COVER'
WHERE "id" IN (SELECT DISTINCT ON ("templateId") "id" FROM "TemplateImage" ORDER BY "templateId", "sortOrder", "id");

ALTER TABLE "Template" DROP COLUMN "layout", DROP COLUMN "accent";
DROP TYPE "TemplateLayout";
