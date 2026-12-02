import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "../lib/supabase/database.types";
import { makeDocxFixture } from "../tests/helpers/docx";
import { MAX_IMPORT_BYTES } from "../lib/import/validation";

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

    const aliceCookie = await cookieFor("alice");
    for (const file of [
      new File(["A paragraph\n\nAnother paragraph"], "verification.txt", { type: "text/plain" }),
      new File(["# Heading\n\n- First\n- Second"], "verification.md", { type: "text/markdown" }),
      new File([makeDocxFixture()], "verification.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }),
    ]) {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch(`${baseUrl}/api/import`, { method: "POST", headers: { Cookie: aliceCookie }, body });
      assert.equal(response.status, 201, `${file.name} must import successfully.`);
      const imported = await response.json() as { id: string };
      try {
        const read = await alice.client.from("documents").select("content,owner_id").eq("id", imported.id).single();
        assert.equal(read.error, null);
        assert.equal(read.data?.owner_id, alice.id);
        assert.ok(read.data?.content.content?.length);
      } finally {
        const removed = await alice.client.from("documents").delete().eq("id", imported.id);
        assert.equal(removed.error, null);
      }
    }
    for (const [file, expected] of [
      [new File(["invalid"], "wrong.exe"), 400],
      [new File(["corrupt"], "broken.docx"), 400],
      [new File([new Uint8Array(MAX_IMPORT_BYTES + 1)], "large.txt", { type: "text/plain" }), 413],
    ] as const) {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch(`${baseUrl}/api/import`, { method: "POST", headers: { Cookie: aliceCookie }, body });
      assert.equal(response.status, expected);
      const payload = await response.json() as { error?: { code?: string } };
      assert.ok(payload.error?.code);
    }
    console.log("PASS API: text/Markdown/DOCX imports persist; wrong type, corrupt, and oversize files rejected.");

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
