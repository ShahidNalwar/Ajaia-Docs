import { createClient } from "@supabase/supabase-js";
import type { Database } from "../lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_PASSWORD || "AjaiaDemo2026!";
if (!url || !key) throw new Error("Configure Supabase URL and service role key in .env.local.");
const admin = createClient<Database>(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

async function seed() {
  const { error: adminError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
  if (adminError) throw new Error("The server key cannot access Supabase Auth admin. Use the service_role key, not the publishable/anon key.");
  const ids: Record<string, string> = {};
  for (const name of ["Alice", "Bob", "Carol"]) {
    const email = `${name.toLowerCase()}@ajaia.demo`;
    const { data: existing, error: lookupError } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
    if (lookupError) throw new Error(`Cannot read profiles: ${lookupError.message}. Check the SQL migration and server key.`);
    if (existing) {
      ids[name] = existing.id;
      const { error } = await admin.auth.admin.updateUserById(existing.id, { password, email_confirm: true });
      if (error) throw error;
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { display_name: name },
      });
      if (error) throw error;
      ids[name] = data.user.id;
    }
    console.log(`${name}: ready`);
  }
  const samples = [
    { title: "A little space for big ideas", owner_id: ids.Alice, heading: "Welcome to Ajaia Docs", text: "This is your space to think out loud. Try a heading, make a list, or invite someone into the conversation.", shared: false },
    { title: "The next chapter", owner_id: ids.Alice, heading: "Good things start with a rough draft", text: "A shared space for our next idea. Bob can edit this document; Carol can read it.", shared: true },
    { title: "Notes from the week", owner_id: ids.Bob, heading: "A few things worth remembering", text: "Small observations, unfinished thoughts, and ideas to come back to.", shared: false },
  ];
  for (const sample of samples) {
    const { data: existing } = await admin.from("documents").select("id").eq("owner_id", sample.owner_id).eq("title", sample.title).maybeSingle();
    let id: string;
    if (existing) id = existing.id;
    else {
      const { data, error } = await admin.from("documents").insert({
        owner_id: sample.owner_id, title: sample.title,
        content: { type: "doc", content: [
          { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: sample.heading }] },
          { type: "paragraph", content: [{ type: "text", text: sample.text }] },
          { type: "bulletList", content: ["Write something that matters", "Share it with someone you trust", "Make a little progress, together"].map((text) => ({
            type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text }] }],
          })) },
        ] },
      }).select("id").single();
      if (error) throw error;
      id = data.id;
    }
    if (sample.shared) {
      const { error } = await admin.from("document_shares").upsert([
        { document_id: id, user_id: ids.Bob, role: "editor" },
        { document_id: id, user_id: ids.Carol, role: "viewer" },
      ], { onConflict: "document_id,user_id" });
      if (error) throw error;
    }
  }
  console.log("Demo documents and sharing ready. Existing document content was preserved.");
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exitCode = 1;
});
