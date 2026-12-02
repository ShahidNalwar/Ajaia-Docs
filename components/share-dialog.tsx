"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Users, Trash2, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { api, jsonOptions } from "@/lib/client-api";
import { shareSchema } from "@/lib/schemas";

interface Collaborator { user_id: string; email: string; display_name: string; role: "editor" | "viewer" }

export function ShareDialog({ documentId }: { documentId: string }) {
  const [open, setOpen] = useState(false);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endpoint = `/api/documents/${documentId}/share`;
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { const data = await api<{ collaborators: Collaborator[] }>(endpoint); setCollaborators(data.collaborators); }
    catch (error) { setError(error instanceof Error ? error.message : "Couldn't load collaborators."); }
    finally { setLoading(false); }
  }, [endpoint]);
  useEffect(() => { if (open) void load(); }, [open, load]);
  async function invite(event: FormEvent) {
    event.preventDefault();
    const input = shareSchema.safeParse({ email, role });
    if (!input.success) { setError("Enter a valid email address."); return; }
    setBusy(true);
    setError("");
    try {
      await api(endpoint, jsonOptions("POST", input.data));
      toast.success("Access granted");
      setEmail("");
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : "Couldn't grant access."); }
    finally { setBusy(false); }
  }
  async function remove(userId: string) {
    setBusy(true);
    try { await api(endpoint, jsonOptions("DELETE", { user_id: userId })); toast.success("Access removed"); await load(); }
    catch (error) { setError(error instanceof Error ? error.message : "Couldn't remove access."); }
    finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button size="sm"><Users size={15} />Share</Button></DialogTrigger>
    <DialogContent>
      <DialogTitle className="text-xl font-semibold">Invite someone in.</DialogTitle>
      <DialogDescription className="mt-2 pr-4 text-sm leading-6 text-stone-500">Share this document with an existing Ajaia Docs account. You stay in control.</DialogDescription>
      <form onSubmit={invite} className="mt-6">
        <label htmlFor="share-email" className="mb-2 block text-xs font-medium">Email address</label>
        <div className="flex flex-wrap gap-2"><input id="share-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="input min-w-40 flex-1" placeholder="name@example.com" /><select aria-label="Access role" value={role} onChange={(event) => setRole(event.target.value as "viewer" | "editor")} className="rounded-lg border border-stone-300 bg-white px-3 text-sm"><option value="viewer">Viewer</option><option value="editor">Editor</option></select></div>
        <p className="mt-2 text-xs leading-5 text-stone-400">{role === "viewer" ? "Viewers can read, but can't change the document." : "Editors can change the title and content, but can't share or delete."}</p>
        <Button className="mt-4 w-full" type="submit" disabled={busy || loading}>{busy ? "Please wait…" : "Grant access"}</Button>
      </form>
      {error && <div role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">{error}<button className="ml-2 underline" onClick={() => void load()}>Refresh list</button></div>}
      <section className="mt-7 border-t border-stone-200 pt-5">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-500">People with access</h3>
        <div className="mb-4 flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-teal-800"><LockKeyhole size={14} /></span><span className="flex-1 text-sm">You</span><span className="text-xs text-stone-400">Owner</span></div>
        {loading ? <p role="status" className="text-sm text-stone-400">Loading collaborators…</p> : collaborators.length ? collaborators.map((person) => <div key={person.user_id} className="flex items-center gap-3 py-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs">{person.display_name.slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm">{person.display_name}</p><p className="truncate text-xs text-stone-400">{person.email}</p></div><span className="text-xs capitalize text-stone-500">{person.role}</span><Button size="icon" variant="ghost" disabled={busy} aria-label={`Remove access for ${person.display_name}`} onClick={() => void remove(person.user_id)}><Trash2 size={14} /></Button></div>) : <p className="text-sm text-stone-400">Just you, for now.</p>}
        <p className="mt-4 text-[11px] leading-5 text-stone-400">To change a role, remove access and invite again. No public links. Access is limited to the accounts listed here.</p>
      </section>
    </DialogContent>
  </Dialog>;
}
