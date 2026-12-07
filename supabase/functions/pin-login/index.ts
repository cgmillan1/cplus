// C Plus: entrada con PIN de 6 numeros.
// El PIN se revisa en la base (pin_check: hash bcrypt, 5 intentos malos por direccion cada 15 min
// y 30 en total por hora). Si es correcto, se crea un enlace de un solo uso para esa persona
// y el navegador lo canjea por una sesion normal de Supabase. El PIN nunca vive en la app.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const { pin } = await req.json().catch(() => ({}));
    if (typeof pin !== "string" || !/^[0-9]{6}$/.test(pin)) return json({ error: "bad_pin" }, 400);
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
    const { data: email, error } = await db.rpc("pin_check", { p_ip: ip, p_pin: pin });
    if (error) { console.error(error); return json({ error: "server" }, 500); }
    if (email === "locked") return json({ error: "locked" }, 429);
    if (!email) return json({ error: "wrong_pin" }, 401);
    const { data: link, error: le } = await db.auth.admin.generateLink({ type: "magiclink", email });
    if (le || !link?.properties?.hashed_token) { console.error(le); return json({ error: "server" }, 500); }
    return json({ token_hash: link.properties.hashed_token });
  } catch (e) {
    console.error(e);
    return json({ error: "server" }, 500);
  }
});
