import { NextResponse } from "next/server";
import { ApiError, documentAccess, errorResponse, jsonBody } from "@/lib/api";
import { updateDocumentSchema } from "@/lib/schemas";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { document, role } = await documentAccess(id);
    return NextResponse.json({ document, role });
  } catch (error) { return errorResponse(error); }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { supabase } = await documentAccess(id, "write");
    const input = updateDocumentSchema.parse(await jsonBody(request));
    const { data, error } = await supabase.from("documents").update(input).eq("id", id).select("updated_at").single();
    if (error) throw new ApiError(503, "SAVE_FAILED", "Couldn't save your changes. Your draft is still here; please retry.");
    return NextResponse.json(data);
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { supabase } = await documentAccess(id, "delete");
    const { data, error } = await supabase.from("documents").delete().eq("id", id).select("id").single();
    if (error || !data) throw new ApiError(503, "DELETE_FAILED", "Couldn't delete this document. Please try again.");
    return NextResponse.json({ success: true });
  } catch (error) { return errorResponse(error); }
}
