// C Plus: signed links for the client portal (proyecto.html?p=TOKEN).
// Photos and documents live in private buckets. The client has no login, only the private project token,
// so this function checks the token with client_project() and signs ONLY the files that function already
// shows the client (shared photos, photos inside updates, sent or signed documents). Links expire in 6 hours.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const TTL = 6 * 3600;
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function sign(bucket: string, paths: string[]) {
  const out: Record<string, string> = {};
  const list = [...new Set(paths.filter((p) => typeof p === "string" && p && !p.includes("..")))];
  for (let i = 0; i < list.length; i += 100) {
    const { data } = await admin.storage.from(bucket).createSignedUrls(list.slice(i, i + 100), TTL);
    (data || []).forEach((x: { path: string | null; signedUrl: string }) => { if (x.path && x.signedUrl) out[x.path] = x.signedUrl; });
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  const body = await req.json().catch(() => ({}));
  const tok = typeof body.tok === "string" ? body.tok.trim() : "";
  if (tok.length < 16 || tok.length > 200) return reply({ error: "invalid" }, 400);

  const { data: b, error } = await admin.rpc("client_project", { tok });
  if (error) { console.error("client_project", error.message); return reply({ error: "server" }, 500); }
  if (!b) return reply({ error: "invalid" }, 404);

  // only files inside this project's own folder: a path written into an update cannot reach another project
  const mine = (p: unknown): p is string => typeof p === "string" && p.startsWith(String(b.project?.id) + "/");
  const photoPaths: string[] = [];
  for (const p of b.photos || []) if (p && mine(p.path)) photoPaths.push(p.path);
  for (const u of b.updates || []) for (const p of u.photos || []) if (mine(p)) photoPaths.push(p);
  const docPaths: string[] = [];
  for (const d of b.documents || []) if (d && mine(d.file)) docPaths.push(d.file);

  const [photos, docs] = await Promise.all([sign("photos", photoPaths), sign("docs", docPaths)]);
  return reply({ photos, docs, ttl: TTL });
});
