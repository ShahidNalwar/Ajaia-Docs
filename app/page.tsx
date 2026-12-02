import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/header";
import { Dashboard } from "@/components/dashboard/dashboard";
import type { DashboardDocument } from "@/lib/types";
import { ImportDialog } from "@/components/dashboard/import-dialog";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: docs, error } = await supabase.from("documents").select("id,title,owner_id,updated_at").order("updated_at", { ascending: false });
  if (error) throw new Error("Couldn't load your workspace. Please try again.");
  const { data: shares, error: shareError } = await supabase.from("document_shares").select("document_id,role").eq("user_id", user.id);
  if (shareError) throw new Error("Couldn't load shared access. Please try again.");
  const ownerIds = [...new Set((docs || []).map((doc) => doc.owner_id))];
  const { data: profiles } = ownerIds.length ? await supabase.from("profiles").select("id,display_name").in("id", ownerIds) : { data: [] };
  const documents: DashboardDocument[] = (docs || []).map((doc) => ({
    ...doc,
    role: doc.owner_id === user.id ? "owner" : shares?.find((share) => share.document_id === doc.id)?.role || "viewer",
    owner_name: profiles?.find((profile) => profile.id === doc.owner_id)?.display_name || "A collaborator",
  }));
  const name = typeof user.user_metadata.display_name === "string" && user.user_metadata.display_name.trim()
    ? user.user_metadata.display_name : user.email?.split("@")[0] || "Writer";
  return <><Header name={name} /><Dashboard name={name} documents={documents} importAction={<ImportDialog />} /></>;
}
