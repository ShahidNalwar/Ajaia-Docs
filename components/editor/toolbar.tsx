"use client";

import type { Editor } from "@tiptap/react";
import { Bold, Italic, Underline, List, ListOrdered, Undo2, Redo2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Toolbar({ editor, disabled }: { editor: Editor | null; disabled: boolean }) {
  if (!editor) return <div className="h-[53px] border-b border-stone-200 bg-white" />;
  const items = [
    { name: "bold", label: "Bold (Ctrl/⌘ B)", Icon: Bold, run: () => editor.chain().focus().toggleBold().run() },
    { name: "italic", label: "Italic (Ctrl/⌘ I)", Icon: Italic, run: () => editor.chain().focus().toggleItalic().run() },
    { name: "underline", label: "Underline (Ctrl/⌘ U)", Icon: Underline, run: () => editor.chain().focus().toggleUnderline().run() },
    { name: "bulletList", label: "Bulleted list (Ctrl/⌘ Shift 8)", Icon: List, run: () => editor.chain().focus().toggleBulletList().run() },
    { name: "orderedList", label: "Numbered list (Ctrl/⌘ Shift 7)", Icon: ListOrdered, run: () => editor.chain().focus().toggleOrderedList().run() },
  ];
  const level = [1, 2, 3].find((value) => editor.isActive("heading", { level: value })) || 0;
  return <div role="toolbar" aria-label="Text formatting" className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-1 border-y border-stone-200 bg-white px-3 py-2">
    <button aria-label="Undo (Ctrl/⌘ Z)" title="Undo (Ctrl/⌘ Z)" disabled={disabled || !editor.can().undo()} onClick={() => editor.chain().focus().undo().run()} className="toolbar-button"><Undo2 size={16} /></button>
    <button aria-label="Redo (Ctrl/⌘ Shift Z)" title="Redo (Ctrl/⌘ Shift Z)" disabled={disabled || !editor.can().redo()} onClick={() => editor.chain().focus().redo().run()} className="toolbar-button"><Redo2 size={16} /></button>
    <span className="mx-2 h-5 w-px bg-stone-200" />
    <select aria-label="Paragraph style" disabled={disabled} value={level} onChange={(event) => { const value = Number(event.target.value); if (!value) editor.chain().focus().setParagraph().run(); else editor.chain().focus().setHeading({ level: value as 1 | 2 | 3 }).run(); }} className="mr-2 h-8 rounded border-0 bg-transparent px-2 text-xs focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50">
      <option value={0}>Normal text</option><option value={1}>Heading 1</option><option value={2}>Heading 2</option><option value={3}>Heading 3</option>
    </select>
    <span className="mx-2 h-5 w-px bg-stone-200" />
    {items.map(({ name, label, Icon, run }) => <button key={name} aria-label={label} title={label} aria-pressed={editor.isActive(name)} disabled={disabled} onClick={run} className={cn("toolbar-button", editor.isActive(name) && "!bg-teal-100 !text-teal-900")}><Icon size={17} /></button>)}
  </div>;
}
