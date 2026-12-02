import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "../lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const password = process.env.DEMO_PASSWORD || "AjaiaDemo2026!";
const baseUrl = process.env.VERIFY_BASE_URL || "http://localhost:3000";
if (!url || !publicKey) throw new Error("Configure public Supabase environment variables.");

async function login(name: string) {
  const client = createClient<Database>(url!, publicKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email: `${name}@ajaia.demo`, password });
  if (error || !data.user) throw new Error(`Couldn't sign in as ${name}. Run npm run seed first.`);
  return { client, id: data.user.id };
}

async function cookieFor(name: string) {
  const jar = new Map<string, string>();
  const client = createServerClient<Database>(url!, publicKey!, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (items) => items.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const { error } = await client.auth.signInWithPassword({ email: `${name}@ajaia.demo`, password });
  if (error) throw new Error(`Couldn't establish API session for ${name}.`);
  return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
}

async function main() {
  const alice = await login("alice");
  const bob = await login("bob");
  const carol = await login("carol");
  const { data: created, error } = await alice.client.from("documents").insert({
    owner_id: alice.id, title: `Access verification ${Date.now()}`,
  }).select("id").single();
  assert.equal(error, null, "Owner must be able to create a document.");
  assert.ok(created);
  const id = created.id;
  try {
    const noAccess = await carol.client.from("documents").select("id").eq("id", id);
    assert.equal(noAccess.error, null);
    assert.deepEqual(noAccess.data, [], "Unshared user must receive zero rows directly from Postgres RLS.");
    console.log("PASS RLS: unshared user receives zero rows.");

    const invite = await alice.client.from("document_shares").insert([
      { document_id: id, user_id: bob.id, role: "viewer" },
      { document_id: id, user_id: carol.id, role: "editor" },
    ]);
    assert.equal(invite.error, null, "Owner can grant access.");
    const viewerRead = await bob.client.from("documents").select("id").eq("id", id);
    assert.equal(viewerRead.error, null);
    assert.equal(viewerRead.data?.length, 1);
    const viewerWrite = await bob.client.from("documents").update({ title: "Not allowed" }).eq("id", id).select("id");
    assert.equal(viewerWrite.error, null);
    assert.deepEqual(viewerWrite.data, []);
    const viewerDelete = await bob.client.from("documents").delete().eq("id", id).select("id");
    assert.deepEqual(viewerDelete.data, []);
    console.log("PASS RLS: viewer reads but cannot update or delete.");

    const editorWrite = await carol.client.from("documents").update({ title: "Editor update" }).eq("id", id).select("id");
    assert.equal(editorWrite.error, null);
    assert.equal(editorWrite.data?.length, 1);
    const stealOwnership = await carol.client.from("documents").update({ owner_id: carol.id }).eq("id", id);
    assert.ok(stealOwnership.error, "Editor must not be able to change owner_id.");
    const editorDelete = await carol.client.from("documents").delete().eq("id", id).select("id");
    assert.deepEqual(editorDelete.data, []);
    const editorShare = await carol.client.from("document_shares").insert({ document_id: id, user_id: alice.id, role: "viewer" });
    assert.ok(editorShare.error, "Editor cannot grant shares.");
    const directoryRead = await carol.client.from("profiles").select("email");
    assert.ok(directoryRead.error, "Authenticated clients must not read the email directory.");
    console.log("PASS RLS: editor writes but cannot take ownership, delete, share, or read email directory.");

    const bobCookie = await cookieFor("bob");
    const forbidden = await fetch(`${baseUrl}/api/documents/${id}`, {
      method: "PATCH", headers: { Cookie: bobCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Viewer API write" }),
    });
    assert.equal(forbidden.status, 403, "API must reject a viewer write.");
    const forbiddenShare = await fetch(`${baseUrl}/api/documents/${id}/share`, { headers: { Cookie: bobCookie } });
    assert.equal(forbiddenShare.status, 403, "API must reject a viewer's collaborator lookup.");
    const anonymous = await fetch(`${baseUrl}/api/documents/${id}`);
    assert.equal(anonymous.status, 401, "API must reject unauthenticated reads.");
    console.log("PASS API: viewer write/share and anonymous read rejected.");

    const revoke = await alice.client.from("document_shares").delete().eq("document_id", id).eq("user_id", bob.id);
    assert.equal(revoke.error, null);
    const revokedRead = await bob.client.from("documents").select("id").eq("id", id);
    assert.deepEqual(revokedRead.data, []);
    console.log("PASS RLS: removing a share immediately revokes database access.");
  } finally {
    const cleanup = await alice.client.from("documents").delete().eq("id", id);
    assert.equal(cleanup.error, null, "Clean up the temporary verification document.");
  }
  console.log("Access verification complete. Temporary document removed.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Access verification failed.");
  process.exitCode = 1;
});
