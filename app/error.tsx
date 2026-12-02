"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="mx-auto max-w-lg px-6 py-24 text-center"><h1 className="text-2xl font-semibold">A small bump in the road.</h1><p className="my-4 text-sm leading-6 text-stone-500">We couldn&apos;t load this page. Check your connection and try again.</p><div className="flex justify-center gap-3"><Button onClick={reset}>Try again</Button><Button variant="outline" asChild><Link href="/">Back to documents</Link></Button></div></main>;
}
