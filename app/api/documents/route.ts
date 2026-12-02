import { NextResponse } from "next/server";
import { authenticated, ApiError, errorResponse, jsonBody } from "@/lib/api";
import { createDocumentSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    const { supabase, user } = await authenticated();
    const input = createDocumentSchema.parse(await jsonBody(request));
    const { data, error } = await supabase.from("documents").insert({ ...input, owner_id: user.id }).select("id").single();
    if (error) throw new ApiError(503, "CREATE_FAILED", "Couldn't create a document. Please try again.");
    return NextResponse.json(data, { status: 201 });
  } catch (error) { return errorResponse(error); }
}
