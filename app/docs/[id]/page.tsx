import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ApiError, documentAccess } from "@/lib/api";
import { DocumentEditor } from "@/components/editor/document-editor";
import type { DocumentRecord } from "@/lib/types";
import { ShareDialog } from "@/components/share-dialog";

export const metadata: Metadata = { title: "Document" };

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await documentAccess(id).catch((error: unknown) => {
    if (error instanceof ApiError && (error.status === 404 || error.status === 403) || error instanceof Error && error.name === "ZodError") notFound();
    throw error;
  });
  const { data: owner } = await access.supabase.from("profiles").select("display_name").eq("id", access.document.owner_id).maybeSingle();
  return <DocumentEditor key={id} document={access.document as DocumentRecord} role={access.role!} ownerName={owner?.display_name || "A collaborator"} shareAction={access.role === "owner" ? <ShareDialog documentId={id} /> : undefined} />;
}
