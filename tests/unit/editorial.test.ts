import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { blocksToNodes, contentHash, docToMarkdown, inlineToNodes, parseOutlineText, splitSections, textOf, type Doc } from "@/lib/editorial/doc";
import { lintDoc } from "@/lib/editorial/lint";
import { imagePromptWarnings } from "@/lib/editorial/style-rules";

const p = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const h2 = (text: string) => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });

describe("chuyển block AI → Tiptap", () => {
  test("chỉ giữ link nằm trong danh sách cho phép", () => {
    const allowed = new Set(["https://gov.vn/a", "/blog/bai-cu"]);
    const nodes = inlineToNodes("Xem [nguồn](https://gov.vn/a), [bài cũ](/blog/bai-cu#x) và [lừa đảo](https://evil.example/x) **đậm** *nghiêng*", allowed);
    const links = nodes.filter((n) => n.marks?.some((m) => m.type === "link")).map((n) => n.marks![0].attrs!.href);
    assert.deepEqual(links, ["https://gov.vn/a", "/blog/bai-cu"]);
    assert.ok(nodes.some((n) => n.text === "lừa đảo" && !n.marks));
    assert.ok(nodes.some((n) => n.text === "đậm" && n.marks?.[0].type === "bold"));
    assert.ok(nodes.some((n) => n.text === "nghiêng" && n.marks?.[0].type === "italic"));
  });

  test("không cho javascript: hoặc HTML lọt vào", () => {
    const nodes = blocksToNodes([{ type: "paragraph", text: "[x](javascript:alert(1)) <script>alert(1)</script>", items: [] }], new Set());
    const json = JSON.stringify(nodes);
    assert.ok(!json.includes('"href"'));
    // HTML chỉ là text — Tiptap sẽ escape khi render.
    assert.equal(nodes[0].content?.[0].type, "text");
  });

  test("danh sách, H3, trích dẫn, tách đoạn", () => {
    const nodes = blocksToNodes(
      [
        { type: "heading3", text: "**Bước 1**", items: [] },
        { type: "bullets", text: "", items: ["a", " ", "b"] },
        { type: "numbered", text: "", items: ["một"] },
        { type: "quote", text: "trích", items: [] },
        { type: "paragraph", text: "đoạn 1\n\nđoạn 2", items: [] },
        { type: "paragraph", text: "   ", items: [] },
      ],
      new Set(),
    );
    assert.deepEqual(
      nodes.map((n) => n.type),
      ["heading", "bulletList", "orderedList", "blockquote", "paragraph", "paragraph"],
    );
    assert.equal(textOf(nodes[0]), "Bước 1");
    assert.equal(nodes[1].content?.length, 2);
  });
});

describe("tài liệu", () => {
  const doc: Doc = { type: "doc", content: [p("Mở đầu"), h2("A"), p("nội dung A"), h2("B"), p("nội dung B")] };
  test("chia section theo H2", () => {
    const s = splitSections(doc);
    assert.equal(s.length, 3);
    assert.equal(s[0].headingIndex, -1);
    assert.deepEqual([s[1].start, s[1].end], [1, 3]);
    assert.equal(s[2].heading, "B");
  });
  test("markdown và hash ổn định với khoảng trắng", () => {
    assert.match(docToMarkdown(doc), /## A\n\nnội dung A/);
    assert.equal(contentHash("a  b\n c"), contentHash("a b c"));
    assert.notEqual(contentHash("a b c"), contentHash("a b d"));
  });
  test("đọc dàn ý dạng markdown/văn bản", () => {
    const o = parseOutlineText("# Tiêu đề\n## Phần 1\n- ý a\n- ý b\n### Con\n## Phần 2\n1. ý c\nPhần 3");
    assert.equal(o.title, "Tiêu đề");
    assert.deepEqual(
      o.sections.map((s) => s.heading),
      ["Phần 1", "Phần 2", "Phần 3"],
    );
    assert.deepEqual(o.sections[0].points, ["ý a", "ý b"]);
    assert.deepEqual(o.sections[0].subheadings, ["Con"]);
    assert.deepEqual(o.sections[1].points, ["ý c"]);
  });
});

describe("kiểm tra văn phong (lint)", () => {
  test("phát hiện câu sáo rỗng, số liệu không nguồn, câu lặp, nhồi từ khoá", () => {
    const dup = "Website tốt giúp khách hàng tìm thấy thông tin cần thiết nhanh hơn rất nhiều.";
    const doc: Doc = {
      type: "doc",
      content: [
        p("Trong thời đại công nghệ số, thiết kế website rất quan trọng."),
        p("Có 73% doanh nghiệp đã có website."),
        p(dup),
        p(dup),
        p("thiết kế website thiết kế website thiết kế website"),
      ],
    };
    const kinds = lintDoc(doc, { primaryKeyword: "thiết kế website" }).map((i) => i.kind);
    for (const k of ["cliche", "needs_source", "duplicate", "keyword_stuffing"]) assert.ok(kinds.includes(k as never), `thiếu ${k}`);
  });

  test("số liệu có link nguồn thì không cảnh báo", () => {
    const doc: Doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Có 73% doanh nghiệp " }, { type: "text", text: "nguồn", marks: [{ type: "link", attrs: { href: "https://gso.gov.vn" } }] }] }] };
    assert.ok(!lintDoc(doc).some((i) => i.kind === "needs_source"));
  });

  test("bài sạch không có cảnh báo nặng", () => {
    const doc: Doc = { type: "doc", content: [p("Một trang chủ tốt trả lời ngay câu hỏi khách đang có."), h2("Bắt đầu từ nhu cầu"), p("Liệt kê ba việc khách muốn làm khi vào trang.")] };
    assert.equal(lintDoc(doc).filter((i) => i.severity !== "info").length, 0);
  });
});

describe("prompt ảnh", () => {
  test("cảnh báo mô-típ ảnh AI đại trà, không bắt nhầm câu phủ định", () => {
    assert.deepEqual(imagePromptWarnings("A designer's desk with paper sketches, natural window light, no logos, no text"), []);
    const w = imagePromptWarnings("Glowing brain hologram with neon cyberpunk lights, robot handshake, screen showing charts");
    for (const x of ["hologram", "màu neon / cyberpunk", "robot", "bắt tay", "màn hình/dashboard giả"]) assert.ok(w.includes(x), x);
  });
});
