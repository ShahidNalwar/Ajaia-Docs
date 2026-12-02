import { NextResponse } from "next/server";
import { authenticated, ApiError, errorResponse } from "@/lib/api";
import { ImportError, MAX_IMPORT_BYTES } from "@/lib/import/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { supabase, user } = await authenticated();
    if (Number(request.headers.get("content-length")) > MAX_IMPORT_BYTES + 65536) throw new ApiError(413, "TOO_LARGE", "Choose a file smaller than 2 MB.");
    let form: FormData;
    try { form = await request.formData(); }
    catch { throw new ApiError(400, "INVALID_FILE", "Choose a .txt, .md, or .docx file."); }
    const file = form.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "INVALID_FILE", "Choose a file to import.");
    if (file.size > MAX_IMPORT_BYTES) throw new ApiError(413, "TOO_LARGE", "Choose a file smaller than 2 MB.");
    // Keep serverless parser initialization inside the normal error boundary.
    const { parseImport } = await import("@/lib/import/parse");
    const parsed = await parseImport(file);
    const { data, error } = await supabase.from("documents").insert({ ...parsed, owner_id: user.id }).select("id").single();
    if (error) throw new ApiError(503, "IMPORT_FAILED", "Couldn't save your imported document. Please try again.");
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    if (error instanceof ImportError) return errorResponse(new ApiError(400, "INVALID_FILE", error.message));
    return errorResponse(error);
  }
}
