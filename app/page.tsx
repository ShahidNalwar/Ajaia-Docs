import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/header";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <><Header name={user.email || "Writer"} /><main className="mx-auto max-w-6xl px-6 py-16"><h1 className="text-4xl font-semibold">Your workspace</h1><p className="mt-4 text-stone-500">Ajaia Docs is connected. Your documents are coming next.</p></main></>;
}
