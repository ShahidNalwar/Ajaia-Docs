import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { error } = await createAdminClient().from("documents").select("id").limit(1);
    if (error) throw new Error("Database unavailable");
    return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: { code: "UNHEALTHY", message: "Database connection is unavailable." } }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
