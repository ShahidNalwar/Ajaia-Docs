"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search, ArrowUpRight, Users, Trash2, LayoutGrid, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { api, jsonOptions } from "@/lib/client-api";
import type { DashboardDocument } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Dashboard({ documents, name, importAction }: { documents: DashboardDocument[]; name: string; importAction?: React.ReactNode }) {
  const router = useRouter();
  const [tab, setTab] = useState<"owned" | "shared">("owned");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<DashboardDocument | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const owned = documents.filter((doc) => doc.role === "owner");
  const shared = documents.filter((doc) => doc.role !== "owner");
  const shown = useMemo(() => documents.filter((doc) => (tab === "owned" ? doc.role === "owner" : doc.role !== "owner") && doc.title.toLowerCase().includes(query.toLowerCase())), [documents, tab, query]);
  async function createDocument() {
    setBusy(true);
    try { const data = await api<{ id: string }>("/api/documents", jsonOptions("POST", {})); router.push(`/docs/${data.id}`); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Couldn't create document."); setBusy(false); }
  }
  async function deleteDocument() {
    if (!deleting) return;
    setDeleteBusy(true);
    try { await api(`/api/documents/${deleting.id}`, { method: "DELETE" }); toast.success("Document deleted"); setDeleting(null); router.refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Couldn't delete document."); }
    finally { setDeleteBusy(false); }
  }
  return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
    <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[.15em] text-teal-800"><span className="h-1.5 w-1.5 rounded-full bg-teal-700" /> YOUR WORKSPACE</div>
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">A fresh page, {name.split(" ")[0]}.</h1><p className="mt-3 text-sm text-stone-500">Pick up where you left off, or start something new.</p></div>
      <div className="flex gap-2">{importAction}<Button onClick={createDocument} disabled={busy}><Plus size={17} />{busy ? "Creating…" : "New document"}</Button></div>
    </div>
    <section className="my-9 flex items-center gap-4 rounded-xl border border-teal-900/10 bg-[#eaf1e9] px-5 py-5 sm:px-7">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-teal-900/10 bg-white/60 text-teal-800"><FileText size={22} strokeWidth={1.5} /></div>
      <div><h2 className="text-sm font-medium">Room for your next big idea.</h2><p className="mt-1 text-xs leading-5 text-stone-500">Write freely. Save automatically. Share thoughtfully.</p></div>
      <span className="ml-auto hidden font-serif text-3xl italic text-teal-800/80 sm:block">Make a little progress.</span>
    </section>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200">
      <div role="tablist" aria-label="Document ownership" className="flex gap-6" onKeyDown={(event) => {
        if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          const next = event.key === "Home" ? "owned" : event.key === "End" ? "shared" : tab === "owned" ? "shared" : "owned";
          setTab(next);
          window.document.getElementById(`tab-${next}`)?.focus();
        }
      }}>
        {([{ key: "owned", label: "Owned by me", count: owned.length, Icon: LayoutGrid }, { key: "shared", label: "Shared with me", count: shared.length, Icon: Users }] as const).map(({ key, label, count, Icon }) => <button key={key} id={`tab-${key}`} role="tab" tabIndex={tab === key ? 0 : -1} aria-selected={tab === key} aria-controls="document-panel" onClick={() => setTab(key)} className={cn("flex items-center gap-2 border-b-2 px-0 pb-4 pt-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-teal-700", tab === key ? "border-teal-800 font-medium text-teal-800" : "border-transparent text-stone-500 hover:text-stone-800")}><Icon size={15} />{label}<span className={cn("rounded px-1.5 py-0.5 text-[10px]", tab === key ? "bg-teal-100" : "bg-stone-100")}>{count}</span></button>)}
      </div>
      <div className="relative mb-3"><Search size={15} className="absolute left-3 top-2.5 text-stone-400" /><input aria-label="Search documents by title" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a document…" className="h-9 w-full rounded-lg border border-stone-200 bg-white pl-9 pr-3 text-xs sm:w-56" /></div>
    </div>
    <div id="document-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
      {shown.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((doc) => <article key={doc.id} className="group relative rounded-xl border border-stone-200 bg-white transition-shadow hover:shadow-md">
        <Link href={`/docs/${doc.id}`} className="block rounded-xl p-5 focus-visible:outline-2 focus-visible:outline-teal-700">
          <div className="mb-7 flex items-center justify-between">
            <span className="flex h-11 w-10 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-teal-800"><FileText size={22} strokeWidth={1.3} /></span>
            <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium", doc.role === "owner" ? "border-stone-200 text-stone-500" : doc.role === "editor" ? "border-teal-200 bg-teal-50 text-teal-800" : "border-amber-200 bg-amber-50 text-amber-800")}>{doc.role === "owner" ? "Owner" : doc.role === "editor" ? "Editor" : "Viewer"}</span>
          </div>
          <h3 className="truncate pr-4 text-base font-semibold tracking-tight">{doc.title}</h3>
          <p className="mt-1.5 truncate text-xs text-stone-400">{doc.role === "owner" ? "Owned by you" : `Shared by ${doc.owner_name}`}</p>
          <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4"><span className="flex items-center gap-1.5 text-[11px] text-stone-400"><Clock3 size={12} />{new Date(doc.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span><ArrowUpRight size={16} className="text-stone-300 group-hover:text-teal-800" /></div>
        </Link>
        {doc.role === "owner" && <button aria-label={`Delete ${doc.title}`} onClick={() => setDeleting(doc)} className="absolute right-4 top-[105px] rounded p-1 text-stone-400 opacity-100 hover:bg-red-50 hover:text-red-700 sm:opacity-0 sm:focus:opacity-100 sm:group-hover:opacity-100"><Trash2 size={14} /></button>}
      </article>)}</div> : <div className="rounded-xl border border-dashed border-stone-300 bg-white/50 px-6 py-16 text-center"><FileText size={30} className="mx-auto mb-4 text-stone-300" /><h3 className="font-medium">{query ? "No matching documents" : tab === "shared" ? "Good ideas are better together" : "Your first page is waiting"}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-stone-500">{query ? "Try a different title." : tab === "shared" ? "Documents others share with your email will appear here." : "Create a document or bring in a file to make this space yours."}</p>{!query && tab === "owned" && <Button className="mt-5" onClick={createDocument} disabled={busy}><Plus size={16} />Create your first document</Button>}</div>}
    </div>
    <p className="mt-10 text-center text-[11px] text-stone-400">A little space for big ideas. Made to keep things simple.</p>
    <Dialog open={!!deleting} onOpenChange={(open) => { if (!open && !deleteBusy) setDeleting(null); }}><DialogContent><DialogTitle className="pr-5 text-xl font-semibold">Delete this document?</DialogTitle><DialogDescription className="mt-3 text-sm leading-6 text-stone-500">“{deleting?.title}” and its sharing access will be permanently removed. This can&apos;t be undone.</DialogDescription><div className="mt-6 flex justify-end gap-2"><Button variant="outline" disabled={deleteBusy} onClick={() => setDeleting(null)}>Cancel</Button><Button variant="destructive" disabled={deleteBusy} onClick={deleteDocument}>{deleteBusy ? "Deleting…" : "Delete document"}</Button></div></DialogContent></Dialog>
  </main>;
}
