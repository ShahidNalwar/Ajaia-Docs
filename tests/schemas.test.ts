import { describe, expect, it } from "vitest";
import { contentSchema, shareSchema, updateDocumentSchema } from "@/lib/schemas";
import { contentValidationError } from "@/lib/content";

describe("document input validation", () => {
  it("accepts supported rich text and the initial empty document", () => {
    expect(contentSchema.safeParse({ type: "doc", content: [] }).success).toBe(true);
    expect(contentSchema.safeParse({ type: "doc", content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "A heading", marks: [{ type: "bold" }] }] },
      { type: "orderedList", attrs: { start: 1, type: null }, content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }] },
      ] },
    ] }).success).toBe(true);
  });
  it.each([
    { type: "script", text: "alert(1)" },
    { type: "heading", attrs: { level: 6 } },
    { type: "paragraph", content: [{ type: "text", text: "Bad", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] },
    { type: "paragraph", attrs: { onclick: "bad" } },
    { type: "bulletList", content: [{ type: "text", text: "Not a list item" }] },
  ])("rejects unsupported or invalid nodes: $type", (node) => {
    expect(contentSchema.safeParse({ type: "doc", content: [node] }).success).toBe(false);
  });
  it("bounds nesting", () => {
    let node: unknown = { type: "paragraph" };
    for (let i = 0; i < 35; i++) node = { type: "blockquote", content: [node] };
    expect(contentValidationError({ type: "doc", content: [node] })).not.toBeNull();
  });
  it("rejects ownership changes, empty updates, and blank titles", () => {
    expect(updateDocumentSchema.safeParse({ owner_id: "another-user" }).success).toBe(false);
    expect(updateDocumentSchema.safeParse({}).success).toBe(false);
    expect(updateDocumentSchema.safeParse({ title: "   " }).success).toBe(false);
  });
  it("normalizes sharing emails and rejects unknown roles", () => {
    expect(shareSchema.parse({ email: " Bob@Example.com ", role: "viewer" }).email).toBe("bob@example.com");
    expect(shareSchema.safeParse({ email: "bob@example.com", role: "owner" }).success).toBe(false);
  });
});
