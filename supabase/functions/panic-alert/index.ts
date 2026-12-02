import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const toE164 = (p: string) => { const d = p.replace(/\D/g, ""); return d.length <= 11 ? "+55" + d : "+" + d; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  // Usa o login de quem chamou: os contatos lidos são sempre os dela (RLS).
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: u, error: ue } = await sb.auth.getUser();
  if (ue || !u.user) return json({ error: "unauthorized" }, 401);

  // Proteção contra abuso e custo: no máximo 10 acionamentos por hora.
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await sb.from("panic_events").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= 10) return json({ error: "rate_limited" }, 429);

  const body = await req.json().catch(() => ({}));
  const lat = typeof body.lat === "number" ? body.lat : null;
  const lng = typeof body.lng === "number" ? body.lng : null;

  const { data: contacts } = await sb.from("contacts").select("name,phone").order("created_at");
  if (!contacts?.length) return json({ error: "no_contacts" }, 400);
  const { data: prof } = await sb.from("profiles").select("full_name").maybeSingle();
  const nome = prof?.full_name?.trim() || "Uma pessoa que cadastrou você";
  const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  const loc = lat !== null && lng !== null ? `Localização: https://maps.google.com/?q=${lat},${lng}` : "Localização não disponível.";
  const text = `ALERTA Eva: ${nome} acionou o botão de pânico às ${hora} e pode precisar de ajuda. ${loc} Tente ligar para ela ou acione o 190.`;

  const sid = Deno.env.get("TWILIO_ACCOUNT_SID")!;
  const token = Deno.env.get("TWILIO_AUTH_TOKEN")!;
  const from = Deno.env.get("TWILIO_FROM")!;

  const results = await Promise.all(contacts.map(async (c) => {
    try {
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: { Authorization: "Basic " + btoa(`${sid}:${token}`), "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ To: toE164(c.phone), From: from, Body: text }),
      });
      return { name: c.name, ok: r.ok };
    } catch { return { name: c.name, ok: false }; }
  }));

  await sb.from("panic_events").insert({ lat, lng, sent: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length });
  return json({ results });
});
