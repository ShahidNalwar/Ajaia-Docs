const blocks = new Set(["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "horizontalRule"]);
const inline = new Set(["text", "hardBreak"]);
const marks = new Set(["bold", "italic", "underline", "strike", "code"]);

/**
 * Bound recursion and reject unsupported nodes before they reach ProseMirror.
 * This is intentionally narrower than arbitrary Tiptap extension JSON.
 */
export function contentValidationError(value: unknown): string | null {
  let count = 0;
  function visit(node: unknown, parent: string | null, depth: number): boolean {
    if (++count > 20_000 || depth > 30 || typeof node !== "object" || node === null || Array.isArray(node)) return false;
    const item = node as Record<string, unknown>;
    if (Object.keys(item).some((key) => !["type", "content", "attrs", "marks", "text"].includes(key))) return false;
    const type = item.type;
    if (typeof type !== "string") return false;
    if (parent === null && type !== "doc") return false;
    if (parent === "doc" && !blocks.has(type)) return false;
    if ((parent === "paragraph" || parent === "heading") && !inline.has(type)) return false;
    if (parent === "codeBlock" && type !== "text") return false;
    if ((parent === "bulletList" || parent === "orderedList") && type !== "listItem") return false;
    if ((parent === "listItem" || parent === "blockquote") && !blocks.has(type)) return false;
    if (parent !== null && !blocks.has(type) && !inline.has(type) && type !== "listItem") return false;
    if (type === "text") {
      if (typeof item.text !== "string" || item.text.length === 0 || item.content !== undefined) return false;
    } else if (item.text !== undefined) return false;
    if (item.marks !== undefined) {
      if (!inline.has(type) || !Array.isArray(item.marks) || item.marks.length > 5) return false;
      for (const mark of item.marks) {
        if (!mark || typeof mark !== "object" || typeof mark.type !== "string" || !marks.has(mark.type)) return false;
        if (Object.keys(mark).some((key) => key !== "type")) return false;
      }
    }
    if (item.attrs !== undefined) {
      if (!item.attrs || typeof item.attrs !== "object" || Array.isArray(item.attrs)) return false;
      const attrs = item.attrs as Record<string, unknown>;
      const allowed = type === "heading" ? ["level"] : type === "orderedList" ? ["start", "type"] : type === "codeBlock" ? ["language"] : [];
      if (Object.keys(attrs).some((key) => !allowed.includes(key))) return false;
      if (type === "orderedList" && attrs.start !== undefined && (!Number.isInteger(attrs.start) || Number(attrs.start) < 1 || Number(attrs.start) > 1_000_000)) return false;
      if (type === "orderedList" && attrs.type !== undefined && attrs.type !== null && !["1", "a", "A", "i", "I"].includes(String(attrs.type))) return false;
      if (type === "codeBlock" && attrs.language !== undefined && attrs.language !== null && (typeof attrs.language !== "string" || attrs.language.length > 50)) return false;
    }
    if (type === "heading" && (![1, 2, 3].includes(Number((item.attrs as Record<string, unknown> | undefined)?.level)))) return false;
    const children = item.content;
    if (children !== undefined && !Array.isArray(children)) return false;
    if (["text", "hardBreak", "horizontalRule"].includes(type) && children !== undefined) return false;
    if ((type === "bulletList" || type === "orderedList" || type === "listItem" || type === "blockquote") && (!Array.isArray(children) || children.length === 0)) return false;
    if (type === "listItem" && (children as Record<string, unknown>[])[0]?.type !== "paragraph") return false;
    return !Array.isArray(children) || children.every((child) => visit(child, type, depth + 1));
  }
  return visit(value, null, 0) ? null : "Document content is invalid or too complex. Please simplify it and try again.";
}
