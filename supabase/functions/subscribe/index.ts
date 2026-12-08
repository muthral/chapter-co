// Edge Function "subscribe": simpan email + masukkan ke list newsletter di Brevo
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { email } = await req.json();
    const e = String(email || "").trim().toLowerCase().slice(0, 120);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return json({ error: "Please enter a valid email." }, 400);

    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    await sb.from("subscribers").upsert({ email: e }, { onConflict: "email" });

    const r = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "Content-Type": "application/json" },
      body: JSON.stringify({ email: e, listIds: [Number(Deno.env.get("BREVO_LIST_ID"))], updateEnabled: true }),
    });
    if (!r.ok) return json({ error: "Couldn't subscribe right now. Please try again later." }, 502);
    return json({ ok: true });
  } catch (_) {
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
