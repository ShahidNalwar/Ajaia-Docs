import { generateJSON } from "@tiptap/html/server";
import DOMPurify from "isomorphic-dompurify";
import mammoth from "mammoth";
import { marked } from "marked";
import type { JSONContent } from "@tiptap/react";
import { documentExtensions } from "@/lib/editor-extensions";
import { ImportError, importFileSchema, titleFromFilename } from "./validation";
import { contentValidationError } from "@/lib/content";

export { ImportError } from "./validation";

export function sanitizeImportedHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "h1", "h2", "h3", "strong", "b", "em", "i", "u", "s", "del", "ul", "ol", "li", "blockquote", "pre", "code", "hr"],
    ALLOWED_ATTR: ["start"],
  });
}

// A small compressed DOCX must not expand into an unbounded archive.
function validateDocxArchive(bytes: Buffer) {
  if (bytes.length < 22 || bytes.readUInt32LE(0) !== 0x04034b50) throw new ImportError("This .docx file is corrupt. Try exporting it again.");
  let end = -1;
  for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 65557); index--) {
    if (bytes.readUInt32LE(index) === 0x06054b50) { end = index; break; }
  }
  if (end < 0) throw new ImportError("This .docx file is corrupt. Try exporting it again.");
  const count = bytes.readUInt16LE(end + 10);
  let offset = bytes.readUInt32LE(end + 16);
  let expanded = 0;
  let hasDocument = false;
  if (count > 1000) throw new ImportError("This .docx file is too complex. Try a smaller document.");
  for (let index = 0; index < count; index++) {
    if (offset + 46 > bytes.length || bytes.readUInt32LE(offset) !== 0x02014b50) throw new ImportError("This .docx file is corrupt.");
    expanded += bytes.readUInt32LE(offset + 24);
    const nameLength = bytes.readUInt16LE(offset + 28);
    const extraLength = bytes.readUInt16LE(offset + 30);
    const commentLength = bytes.readUInt16LE(offset + 32);
    if (bytes.subarray(offset + 46, offset + 46 + nameLength).toString("utf8") === "word/document.xml") hasDocument = true;
    offset += 46 + nameLength + extraLength + commentLength;
    if (expanded > 20 * 1024 * 1024) throw new ImportError("This .docx file expands beyond the import limit. Try a smaller document.");
  }
  if (!hasDocument) throw new ImportError("This isn't a valid Word document. Please choose a .docx file.");
}

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function parseImport(file: { name: string; type: string; size: number; arrayBuffer(): Promise<ArrayBuffer> }): Promise<{ title: string; content: JSONContent }> {
  const validation = importFileSchema.safeParse(file);
  if (!validation.success) throw new ImportError(validation.error.issues[0].message);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.byteLength !== file.size) throw new ImportError("Couldn't read this file. Please select it again.");
  const extension = file.name.toLowerCase().split(".").pop();
  let html: string;
  if (extension === "docx") {
    validateDocxArchive(bytes);
    try {
      const result = await mammoth.convertToHtml({
        buffer: bytes,
      }, {
        convertImage: mammoth.images.imgElement(async () => ({ src: "" })),
      });
      html = result.value;
    } catch { throw new ImportError("Couldn't read this .docx file. Try exporting it again."); }
  } else {
    let text: string;
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
    catch { throw new ImportError("Please upload a UTF-8 text file."); }
    if (text.includes("\0")) throw new ImportError("This looks like a binary file. Choose a text or Word document.");
    if (!text.trim()) throw new ImportError("This file is empty. Add some text and try again.");
    html = extension === "md"
      ? await marked.parse(text)
      : text.replace(/\r\n?/g, "\n").split("\n\n").map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`).join("");
  }
  const sanitized = sanitizeImportedHtml(html);
  const content = generateJSON(sanitized, documentExtensions());
  function hasText(node: JSONContent): boolean {
    return !!node.text?.trim() || !!node.content?.some(hasText);
  }
  if (!hasText(content)) throw new ImportError("No editable text was found. Image-only documents aren't supported.");
  if (contentValidationError(content)) throw new ImportError("This file is too complex to import. Try a simpler document.");
  if (Buffer.byteLength(JSON.stringify(content)) > 900_000) throw new ImportError("The imported content is too large to edit. Try a smaller file.");
  return { title: titleFromFilename(file.name), content };
}
