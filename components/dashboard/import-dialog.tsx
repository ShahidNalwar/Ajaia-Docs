"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { importFileSchema, IMPORT_ACCEPT } from "@/lib/import/validation";
import { api } from "@/lib/client-api";

export function ImportDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file) { setError("Choose a file first."); return; }
    const parsed = importFileSchema.safeParse(file);
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    try {
      const result = await api<{ id: string }>("/api/import", { method: "POST", body });
      toast.success("Your file is ready to edit");
      router.push(`/docs/${result.id}`);
    } catch (error) { setError(error instanceof Error ? error.message : "Couldn't import this file."); setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={(value) => { if (!busy) { setOpen(value); setError(""); setFile(null); } }}>
    <DialogTrigger asChild><Button variant="outline"><Upload size={16} />Import file</Button></DialogTrigger>
    <DialogContent>
      <DialogTitle className="text-xl font-semibold">Bring your words along.</DialogTitle>
      <DialogDescription className="mt-2 text-sm leading-6 text-stone-500">Turn a file into a new, editable document.<br />Supported: .txt, .md, .docx (max 2 MB).</DialogDescription>
      <form onSubmit={submit} className="mt-6">
        <label htmlFor="import-file" className="block rounded-xl border-2 border-dashed border-stone-200 bg-stone-50 px-5 py-8 text-center"><FileUp size={28} className="mx-auto mb-3 text-teal-800" /><span className="block text-sm font-medium">Choose a file from your device</span><input id="import-file" type="file" accept={IMPORT_ACCEPT} disabled={busy} className="mt-4 w-full text-xs text-stone-500 file:mr-3 file:rounded-md file:border file:border-stone-300 file:bg-white file:px-3 file:py-2 file:text-xs" onChange={(event) => { setError(""); const selected = event.target.files?.[0] || null; setFile(selected); if (selected) { const result = importFileSchema.safeParse(selected); if (!result.success) setError(result.error.issues[0].message); } }} /></label>
        <p className="mt-3 text-xs leading-5 text-stone-400">Headings, lists, and basic formatting come along. Images, tables, and complex layouts don&apos;t. Your original file stays unchanged.</p>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</p>}
        <Button type="submit" disabled={busy || !file || !importFileSchema.safeParse(file).success} className="mt-5 w-full">{busy ? "Importing…" : "Import document"}</Button>
      </form>
    </DialogContent>
  </Dialog>;
}
