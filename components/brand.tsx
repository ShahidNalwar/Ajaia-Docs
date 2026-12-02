import Link from "next/link";
import { FileText } from "lucide-react";

export function Brand() {
  return <Link href="/" className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-teal-700" aria-label="Ajaia Docs home">
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-800 text-white"><FileText size={20} strokeWidth={1.7} /></span>
    <span className="text-lg font-semibold tracking-tight">ajaia<span className="ml-1 font-normal text-stone-500">docs</span></span>
  </Link>;
}
