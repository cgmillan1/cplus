// Hourly cleanup, called only by pg_cron with the x-hook-secret header (deploy with verify_jwt off).
// Removes quote-form photos that were uploaded but never sent with a lead.
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: sec } = await db.from("private_config").select("value").eq("key", "hook_secret").maybeSingle();
  if (!sec?.value || req.headers.get("x-hook-secret") !== sec.value) return new Response("forbidden", { status: 403 });
  const { data: names, error } = await db.rpc("orphan_lead_photos");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const list = (names || []) as string[];
  let removed = 0;
  for (let i = 0; i < list.length; i += 100) {
    const { data, error: e } = await db.storage.from("lead_photos").remove(list.slice(i, i + 100));
    if (e) return Response.json({ error: e.message, removed }, { status: 500 });
    removed += (data || []).length;
  }
  return Response.json({ ok: true, removed });
});
