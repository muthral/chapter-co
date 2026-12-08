// Edge Function "apply": cek kuota, simpan pendaftar, kirim email berisi link grup (otomatis)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function sendEmail(to: string, name: string, g: any) {
  const html = `<div style="font-family:Georgia,serif;max-width:480px;margin:auto;color:#3a2a1e;line-height:1.6">
    <h2 style="margin-bottom:4px">Welcome to Circle ${esc(g.code)}, ${esc(name)}!</h2>
    <p>You're in. This circle is currently reading <b>${esc(g.book_title)}</b>${g.book_author ? " by " + esc(g.book_author) : ""}.</p>
    ${g.schedule ? `<p>Schedule: ${esc(g.schedule)}</p>` : ""}
    <p><a href="${esc(g.join_link || "#")}" style="background:#7b5638;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;display:inline-block">Join the group chat</a></p>
    <p style="font-size:13px;color:#8a7260">Please don't share this link outside the circle.<br>— Chapter &amp; Co.</p></div>`;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { name: "Chapter & Co.", email: Deno.env.get("SENDER_EMAIL") },
      to: [{ email: to, name }],
      subject: `You're in! Circle ${g.code} · ${g.book_title}`,
      htmlContent: html,
    }),
  });
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { group_id, name, age, email } = await req.json();
    const n = String(name || "").trim().slice(0, 80);
    const e = String(email || "").trim().toLowerCase().slice(0, 120);
    const a = Number(age);
    if (!n || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || !(a >= 10 && a <= 99))
      return json({ error: "Please check your name, age, and email." }, 400);

    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: g } = await sb.from("groups").select("*").eq("id", group_id).eq("is_active", true).maybeSingle();
    if (!g) return json({ error: "This circle is no longer available." }, 404);

    const { data: existing } = await sb.from("applications").select("id").eq("group_id", g.id).eq("email", e).maybeSingle();
    if (!existing) {
      const { count } = await sb.from("applications").select("*", { count: "exact", head: true }).eq("group_id", g.id);
      const members = g.count_mode === "manual" ? g.manual_count : count ?? 0;
      if (members >= g.capacity) return json({ error: "Sorry, this circle just filled up." }, 409);
      const { error } = await sb.from("applications").insert({ group_id: g.id, name: n, age: a, email: e, book_title: g.book_title });
      if (error) return json({ error: "Something went wrong. Please try again." }, 500);
    }
    const sent = await sendEmail(e, n, g);
    return json({ ok: true, emailed: sent });
  } catch (_) {
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
