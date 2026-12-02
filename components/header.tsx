"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase/client";

export function Header({ name }: { name: string }) {
  const router = useRouter();
  async function signOut() {
    const { error } = await createClient().auth.signOut();
    if (error) { toast.error("Couldn't sign out. Please try again."); return; }
    router.push("/login");
    router.refresh();
  }
  return <header className="border-b border-stone-200 bg-white">
    <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
      <Brand />
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-stone-500 sm:inline">{name}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-xs font-semibold text-teal-800">{name.slice(0, 1).toUpperCase()}</span>
        <Button variant="ghost" size="icon" aria-label="Sign out" onClick={signOut}><LogOut size={17} /></Button>
      </div>
    </div>
  </header>;
}
