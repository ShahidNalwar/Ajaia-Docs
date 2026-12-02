import { describe, expect, it } from "vitest";
import { parseImport, sanitizeImportedHtml } from "@/lib/import/parse";
import { MAX_IMPORT_BYTES, importFileSchema, titleFromFilename } from "@/lib/import/validation";
import { makeDocxFixture } from "./helpers/docx";

describe("file imports", () => {
  it("converts an actual DOCX ZIP, preserving headings and bold", async () => {
    const result = await parseImport(new File([makeDocxFixture()], "word.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
    expect(result.content.content?.[0].type).toBe("heading");
    expect(result.content.content?.[0].attrs?.level).toBe(1);
    expect(result.content.content?.[1].content?.[0].marks).toEqual([{ type: "bold" }]);
    expect(JSON.stringify(result.content)).toContain("Bold from Word");
  });
  it("turns plain text into paragraphs and preserves literal HTML as text", async () => {
    const file = new File(["Hello <script>literal</script>\nsecond line\n\nAnother paragraph"], "notes.txt", { type: "text/plain" });
    const result = await parseImport(file);
    expect(result.title).toBe("notes");
    expect(result.content.content?.map((node) => node.type)).toEqual(["paragraph", "paragraph"]);
    expect(JSON.stringify(result.content)).toContain("Hello <script>literal</script>");
    expect(result.content.content?.[0].content?.some((node) => node.type === "hardBreak")).toBe(true);
  });
  it("preserves Markdown headings, bold, and both list types", async () => {
    const result = await parseImport(new File(["# My heading\n\n**Bold words**\n\n- First\n- Second\n\n1. One\n2. Two"], "draft.md", { type: "text/markdown" }));
    expect(result.content.content?.map((node) => node.type)).toEqual(["heading", "paragraph", "bulletList", "orderedList"]);
    expect(result.content.content?.[0].attrs?.level).toBe(1);
    expect(result.content.content?.[1].content?.[0].marks).toEqual([{ type: "bold" }]);
    expect(result.content.content?.[2].content).toHaveLength(2);
  });
  it("strips scripts, handlers, images, and unsafe links from HTML", () => {
    const html = sanitizeImportedHtml('<h1 onclick="alert(1)">Title</h1><script>alert(1)</script><p><img src=x onerror="alert(1)"><a href="javascript:alert(1)">Safe words</a></p>');
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("Safe words");
    expect(html).not.toMatch(/script|onclick|onerror|<img|href/i);
  });
  it("sanitizes raw HTML embedded in Markdown before JSON conversion", async () => {
    const result = await parseImport(new File(['<script>alert("bad")</script>\n\n# Safe title'], "safe.md", { type: "text/markdown" }));
    expect(JSON.stringify(result.content)).not.toContain("alert");
    expect(result.content.content?.some((node) => node.type === "heading")).toBe(true);
  });
  it("rejects oversize files before reading their bytes", async () => {
    await expect(parseImport({ name: "big.txt", type: "text/plain", size: MAX_IMPORT_BYTES + 1, arrayBuffer: () => { throw new Error("Must not read"); } })).rejects.toThrow("2 MB");
  });
  it.each([
    { name: "bad.exe", type: "application/octet-stream", size: 10 },
    { name: "fake.txt", type: "application/pdf", size: 10 },
    { name: "empty.md", type: "text/markdown", size: 0 },
  ])("rejects invalid metadata: $name", (file) => {
    expect(importFileSchema.safeParse(file).success).toBe(false);
  });
  it("rejects empty content and corrupt DOCX files", async () => {
    await expect(parseImport(new File(["   \n"], "empty.txt", { type: "text/plain" }))).rejects.toThrow("empty");
    await expect(parseImport(new File(["not a zip file"], "bad.docx"))).rejects.toThrow("corrupt");
  });
  it("accepts uppercase extensions and bounds imported titles", () => {
    expect(importFileSchema.safeParse({ name: "NOTES.MD", type: "", size: 10 }).success).toBe(true);
    expect(titleFromFilename(`${"a".repeat(220)}.txt`)).toHaveLength(200);
  });
});
