"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/brand";
import { authSchema } from "@/lib/schemas";

export function LoginForm() {
  const router = useRouter();
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function authenticate(email: string, password: string, create = false) {
    setError("");
    const parsed = authSchema.safeParse({ email, password });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true);
    try {
      const client = createClient();
      const result = create
        ? await client.auth.signUp({ ...parsed.data, options: { data: { display_name: email.split("@")[0] } } })
        : await client.auth.signInWithPassword(parsed.data);
      if (result.error) { setError(create ? "Couldn't create an account. Try another email or sign in." : "Couldn't sign in. Check your email and password."); return; }
      if (!result.data.session) { setError("Check your email to confirm your account, then sign in."); return; }
      router.push("/");
      router.refresh();
    } catch { setError("Couldn't connect. Please try again."); }
    finally { setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void authenticate(String(data.get("email")), String(data.get("password")), signup);
  }
  return <main className="min-h-dvh">
    <div className="mx-auto max-w-6xl px-6 py-7"><Brand /></div>
    <div className="mx-auto grid max-w-5xl items-center gap-14 px-6 py-12 md:grid-cols-2 md:py-20">
      <section>
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800"><span className="h-1.5 w-1.5 rounded-full bg-teal-600" /> LESS FRICTION. MORE FLOW.</span>
        <h1 className="max-w-md text-5xl font-semibold leading-[1.12] tracking-tight sm:text-6xl">Good ideas deserve<br /><span className="font-serif font-normal italic text-teal-800">a little space.</span></h1>
        <p className="mt-6 max-w-sm text-base leading-7 text-stone-500">A calm place to put your thoughts into words. Write, bring your files, and invite someone in.</p>
        <div className="mt-10 flex flex-wrap gap-5 text-xs text-stone-500"><span className="flex items-center gap-2"><FileText size={15} /> Rich-text editing</span><span className="flex items-center gap-2"><Users size={15} /> Thoughtful sharing</span><span className="flex items-center gap-2"><ShieldCheck size={15} /> Yours to control</span></div>
      </section>
      <section className="rounded-2xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9">
        <h2 className="text-2xl font-semibold tracking-tight">{signup ? "Make yourself at home" : "Welcome back"}</h2>
        <p className="mt-2 text-sm text-stone-500">{signup ? "Create your Ajaia Docs account." : "Your next good idea is waiting."}</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <div><label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email address</label><input className="input" id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></div>
          <div><label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label><input className="input" id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={8} placeholder="At least 8 characters" /></div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}<ArrowRight size={16} /></Button>
        </form>
        <p className="mt-5 text-center text-sm text-stone-500">{signup ? "Already have an account?" : "New here?"} <button disabled={busy} onClick={() => { setSignup(!signup); setError(""); }} className="font-medium text-teal-800 underline-offset-4 hover:underline">{signup ? "Sign in" : "Create an account"}</button></p>
        <div className="my-7 flex items-center gap-3 text-xs text-stone-400"><span className="h-px flex-1 bg-stone-200" /> JUST EXPLORING? <span className="h-px flex-1 bg-stone-200" /></div>
        <div className="grid grid-cols-3 gap-2">{["Alice", "Bob", "Carol"].map((name) => <Button key={name} variant="outline" disabled={busy} onClick={() => void authenticate(`${name.toLowerCase()}@ajaia.demo`, process.env.NEXT_PUBLIC_DEMO_PASSWORD || "AjaiaDemo2026!")} aria-label={`Login as ${name}`}>{name}</Button>)}</div>
        <p className="mt-3 text-center text-xs leading-5 text-stone-400">Try a demo account. Shared documents are visible to invited accounts. Please don&apos;t add sensitive information.</p>
      </section>
    </div>
    <footer className="px-6 pb-8 text-center text-xs text-stone-400">Ajaia Docs · A little space for big ideas.</footer>
  </main>;
}
