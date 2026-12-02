import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));
import { ApiError, errorResponse, jsonBody } from "@/lib/api";

describe("API boundary", () => {
  it("reads a valid JSON body", async () => {
    expect(await jsonBody(new Request("http://localhost/api/documents", { method: "POST", body: '{"title":"Hello"}' }))).toEqual({ title: "Hello" });
  });
  it("rejects a declared oversize body", async () => {
    const request = new Request("http://localhost/api/documents", { method: "POST", body: "{}", headers: { "content-length": "1000001" } });
    await expect(jsonBody(request)).rejects.toMatchObject({ status: 413, code: "TOO_LARGE" });
  });
  it("bounds streamed bodies even without a content-length header", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(600_000));
        controller.enqueue(new Uint8Array(600_000));
        controller.close();
      },
    });
    const request = new Request("http://localhost/api/documents", {
      method: "POST", body, duplex: "half",
    } as RequestInit & { duplex: "half" });
    await expect(jsonBody(request)).rejects.toMatchObject({ status: 413 });
  });
  it("returns consistent validation and JSON errors without stack traces", async () => {
    const invalid = z.string().safeParse(42);
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      const response = errorResponse(invalid.error);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ error: { code: "VALIDATION_ERROR" } });
    }
    const malformed = errorResponse(new SyntaxError("private parser details"));
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toEqual({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } });
    const forbidden = errorResponse(new ApiError(403, "FORBIDDEN", "Not allowed."));
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toEqual({ error: { code: "FORBIDDEN", message: "Not allowed." } });
  });
});
