"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useEditor, EditorContent } from "@tiptap/react";
import Placeholder from "@tiptap/extension-placeholder";
import { ArrowLeft, Check, CloudUpload, AlertCircle, Eye, Users } from "lucide-react";
import { documentExtensions } from "@/lib/editor-extensions";
import { api, jsonOptions } from "@/lib/client-api";
import type { DocumentRecord } from "@/lib/types";
import type { Role } from "@/lib/permissions";
import { Toolbar } from "./toolbar";
import { titleSchema } from "@/lib/schemas";

type SaveStatus = "saved" | "pending" | "saving" | "error";

export function DocumentEditor({ document, role, ownerName, shareAction }: {
  document: DocumentRecord; role: Exclude<Role, null>; ownerName: string; shareAction?: React.ReactNode;
}) {
  const editable = role !== "viewer";
  const [title, setTitle] = useState(document.title);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState("");
  const [words, setWords] = useState(0);
  const [toolbarVersion, setToolbarVersion] = useState(0);
  const latest = useRef({ title: document.title, content: document.content });
  const revision = useRef(0);
  const savedRevision = useRef(0);
  const saving = useRef(false);
  const inFlight = useRef<Promise<unknown> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef<() => Promise<void>>(async () => {});

  const scheduleSave = useCallback(() => {
    revision.current += 1;
    setStatus("pending");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveRef.current(), 800);
  }, []);

  const editor = useEditor({
    extensions: [...documentExtensions(), Placeholder.configure({ placeholder: "Start writing. A good idea can begin anywhere…" })],
    content: document.content,
    editable,
    immediatelyRender: false,
    editorProps: { attributes: { class: "prose-editor", "aria-label": "Document content", role: "textbox", "aria-multiline": "true", "aria-readonly": String(!editable) } },
    onUpdate: ({ editor: instance }) => {
      latest.current.content = instance.getJSON();
      setWords(instance.getText().trim().split(/\s+/).filter(Boolean).length);
      scheduleSave();
    },
    onTransaction: () => setToolbarVersion((value) => value + 1),
    onCreate: ({ editor: instance }) => setWords(instance.getText().trim().split(/\s+/).filter(Boolean).length),
  });

  const save = useCallback(async () => {
    if (!editable || saving.current || savedRevision.current === revision.current) return;
    const parsedTitle = titleSchema.safeParse(latest.current.title);
    if (!parsedTitle.success) { setSaveError(parsedTitle.error.issues[0].message); setStatus("error"); return; }
    saving.current = true;
    const snapshot = revision.current;
    setStatus("saving");
    try {
      inFlight.current = api(`/api/documents/${document.id}`, jsonOptions("PATCH", { ...latest.current, title: parsedTitle.data }));
      await inFlight.current;
      savedRevision.current = snapshot;
      if (snapshot === revision.current) setStatus("saved");
      else {
        setStatus("pending");
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => void saveRef.current(), 0);
      }
      setSaveError("");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Couldn't save. Please retry.");
      setStatus("error");
    } finally { saving.current = false; inFlight.current = null; }
  }, [document.id, editable]);
  useEffect(() => { saveRef.current = save; }, [save]);
  useEffect(() => { window.document.title = `${title || "Untitled document"} · Ajaia Docs`; }, [title]);
  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (revision.current !== savedRevision.current) { event.preventDefault(); }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => { window.removeEventListener("beforeunload", beforeUnload); if (timer.current) clearTimeout(timer.current); };
  }, []);
  async function goBack(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (revision.current !== savedRevision.current) {
      if (inFlight.current) {
        try { await inFlight.current; } catch { /* The save handler displays the error. */ }
      }
      await save();
    }
    // Fetch a fresh dashboard after document edits instead of its prefetched copy.
    if (savedRevision.current === revision.current) window.location.assign("/");
  }
  return <div className="min-h-dvh bg-[#eef0ec]">
    <header className="bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4 sm:px-8">
        <Link href="/" onClick={goBack} aria-label="Save and return to documents" className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"><ArrowLeft size={20} /></Link>
        <div className="min-w-0 flex-1">
          <input value={title} readOnly={!editable} maxLength={200} aria-label="Document title" onChange={(event) => { setTitle(event.target.value); latest.current.title = event.target.value; scheduleSave(); }} onBlur={() => { if (!latest.current.title.trim()) { setTitle("Untitled document"); latest.current.title = "Untitled document"; scheduleSave(); } }} className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-base font-semibold outline-teal-700 hover:border-stone-200 focus:border-teal-600 sm:text-lg" />
          <div className="mt-0.5 flex items-center gap-1.5 pl-1 text-[11px] text-stone-400"><span>Ajaia Docs</span><span>·</span>{!editable ? <span className="flex items-center gap-1"><Eye size={12} />View only</span> : <span aria-live="polite" className="flex items-center gap-1">{status === "saved" ? <><Check size={12} className="text-teal-700" />Saved</> : status === "error" ? <><AlertCircle size={12} className="text-red-600" /><button onClick={() => void save()} className="text-red-700 underline">Error — retry</button></> : <><CloudUpload size={12} />{status === "saving" ? "Saving…" : "Unsaved changes"}</>}</span>}</div>
        </div>
        {shareAction}
      </div>
      {role !== "owner" && <div className="flex items-center justify-center gap-2 border-t border-stone-100 bg-teal-50 px-4 py-2 text-xs text-teal-900"><Users size={13} />Shared by {ownerName}<span className="text-teal-900/40">·</span>{editable ? "You can edit this document" : "View only — you can't edit this document"}</div>}
    </header>
    <div data-toolbar-version={toolbarVersion}><Toolbar editor={editor} disabled={!editable} /></div>
    {status === "error" && <div role="alert" className="mx-auto mt-4 max-w-3xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{saveError} Your unsaved draft remains in this tab.</div>}
    <main className="px-3 py-6 sm:px-6 sm:py-9">
      <div className="mx-auto min-h-[75vh] max-w-[816px] rounded-sm border border-stone-200 bg-white px-6 py-10 shadow-sm sm:px-20 sm:py-16">
        <EditorContent editor={editor} />
      </div>
      <div className="mx-auto mt-4 flex max-w-[816px] justify-between px-1 text-[10px] text-stone-400"><span>{words} {words === 1 ? "word" : "words"}</span><span>{editable ? "Changes save automatically" : "Read-only document"}</span></div>
    </main>
  </div>;
}
