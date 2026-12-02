import Link from "next/link";
import { FileLock2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main className="mx-auto max-w-lg px-6 py-24 text-center"><FileLock2 size={36} className="mx-auto mb-5 text-teal-800" /><h1 className="text-2xl font-semibold">This page isn&apos;t in your workspace.</h1><p className="my-4 text-sm leading-6 text-stone-500">It may have been deleted, or you may need the owner to share access with your email.</p><Button asChild><Link href="/">Back to documents</Link></Button></main>;
}
