import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { can, getRole, type Action } from "@/lib/permissions";
import { uuidSchema } from "@/lib/schemas";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export function errorResponse(error: unknown) {
  if (error instanceof ApiError) return NextResponse.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  if (error instanceof z.ZodError) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: error.issues[0]?.message || "Check your input." } }, { status: 400 });
  if (error instanceof SyntaxError) return NextResponse.json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } }, { status: 400 });
  console.error("API request failed:", error instanceof Error ? { name: error.name, message: error.message } : "Unknown error");
  return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } }, { status: 500 });
}

export async function jsonBody(request: Request) {
  const tooLarge = () => new ApiError(413, "TOO_LARGE", "This document is too large to save (maximum 1 MB).");
  if (Number(request.headers.get("content-length")) > 1_000_000) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError("Missing body");
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1_000_000) { await reader.cancel(); throw tooLarge(); }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally { reader.releaseLock(); }
  return JSON.parse(text) as unknown;
}

export async function authenticated() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new ApiError(401, "UNAUTHENTICATED", "Please sign in to continue.");
  return { supabase, user };
}

export async function documentAccess(id: string, action: Action = "read") {
  uuidSchema.parse(id);
  const { supabase, user } = await authenticated();
  const { data: document, error } = await supabase.from("documents").select("*").eq("id", id).maybeSingle();
  if (error) throw new ApiError(503, "DATABASE_ERROR", "Couldn't load this document. Please try again.");
  if (!document) throw new ApiError(404, "NOT_FOUND", "This document doesn't exist or you don't have access.");
  const { data: share } = document.owner_id === user.id
    ? { data: null }
    : await supabase.from("document_shares").select("role").eq("document_id", id).eq("user_id", user.id).maybeSingle();
  const role = getRole(user.id, document.owner_id, share?.role);
  if (!can(role, action)) throw new ApiError(403, "FORBIDDEN", "You don't have permission to do that.");
  return { supabase, user, document, role };
}
