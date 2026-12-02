import { NextResponse } from "next/server";
import { ApiError, documentAccess, errorResponse, jsonBody } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { removeShareSchema, shareSchema } from "@/lib/schemas";

type Context = { params: Promise<{ id: string }> };
const genericMessage = "Couldn't grant access. Check the email and existing access, then try again.";

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { supabase } = await documentAccess(id, "share");
    const { data: shares, error } = await supabase.from("document_shares").select("id,user_id,role,created_at").eq("document_id", id).order("created_at");
    if (error) throw new ApiError(503, "SHARES_FAILED", "Couldn't load collaborators.");
    if (!shares.length) return NextResponse.json({ collaborators: [] });
    // Email is only returned for already-shared collaborators after an owner check.
    const { data: profiles, error: profileError } = await createAdminClient().from("profiles").select("id,email,display_name").in("id", shares.map((share) => share.user_id));
    if (profileError) throw new ApiError(503, "SHARES_FAILED", "Couldn't load collaborators.");
    return NextResponse.json({ collaborators: shares.map((share) => ({
      ...share, email: profiles.find((profile) => profile.id === share.user_id)?.email || "",
      display_name: profiles.find((profile) => profile.id === share.user_id)?.display_name || "Collaborator",
    })) });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { supabase, user } = await documentAccess(id, "share");
    const input = shareSchema.parse(await jsonBody(request));
    // Never provide a standalone account-lookup endpoint or return a matched profile.
    const { data: recipient, error: lookupError } = await createAdminClient().from("profiles").select("id").eq("email", input.email).maybeSingle();
    if (lookupError || !recipient || recipient.id === user.id) throw new ApiError(400, "SHARE_FAILED", genericMessage);
    const { error } = await supabase.from("document_shares").insert({ document_id: id, user_id: recipient.id, role: input.role });
    if (error) throw new ApiError(400, "SHARE_FAILED", genericMessage);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { supabase } = await documentAccess(id, "share");
    const input = removeShareSchema.parse(await jsonBody(request));
    const { error } = await supabase.from("document_shares").delete().eq("document_id", id).eq("user_id", input.user_id);
    if (error) throw new ApiError(503, "REMOVE_FAILED", "Couldn't remove access. Please try again.");
    return NextResponse.json({ success: true });
  } catch (error) { return errorResponse(error); }
}
