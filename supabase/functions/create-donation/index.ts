import { z } from "npm:zod@3.25.76";
import { createClient } from "npm:@supabase/supabase-js@2";

// Explicit application origins only (see AGENTS.md).
const origins = new Set([
  "https://dryandhighfiveaasupport.netlify.app",
  "https://dryandhigh5.lovable.app",
  "https://id-preview--36a10a99-9f16-4093-84b1-7bc9dc70d552.lovable.app",
  "https://36a10a99-9f16-4093-84b1-7bc9dc70d552.lovableproject.com",
  "http://localhost:8080",
]);
const EXPIRATION = 900; // seconds; pey minimum is 360
const CONCEPT = "Donativo Dry & High Five";
const createSchema = z.object({
  action: z.literal("create"),
  amount: z.number().finite().min(10).max(10000).refine(n => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6),
  donorName: z.string().trim().max(100).optional().default(""),
  donorEmail: z.union([z.literal(""), z.string().trim().email().max(254)]).optional().default(""),
  message: z.string().trim().max(500).optional().default(""),
});
const statusSchema = z.object({ action: z.literal("status"), donationId: z.string().uuid(), receipt: z.string().regex(/^[a-f0-9]{64}$/) });
const enc = new TextEncoder();
async function sign(id: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`codi-donation-v1:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(id))), n => n.toString(16).padStart(2, "0")).join("");
}
function equal(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  const headers = { "Access-Control-Allow-Origin": origins.has(origin) ? origin : "https://dryandhighfiveaasupport.netlify.app", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "no-store" };
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Método no permitido." }, 405);
  if (!origins.has(origin)) return reply({ error: "Origen no permitido." }, 403);
  const apiKey = Deno.env.get("CODI_API_KEY");
  if (!apiKey) return reply({ error: "Los donativos aún no están habilitados. No se ha realizado ningún cargo." }, 503);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  try {
    const text = await req.text();
    if (text.length > 8192) return reply({ error: "Solicitud demasiado grande." }, 413);
    const body = JSON.parse(text);

    if (body?.action === "status") {
      const input = statusSchema.parse(body);
      if (!equal(input.receipt, await sign(input.donationId, apiKey))) return reply({ error: "Referencia no válida." }, 403);
      const { data, error } = await db.from("donations").select("status, expires_at").eq("id", input.donationId).maybeSingle();
      if (error || !data) return reply({ error: "No encontramos el donativo." }, 404);
      let status = data.status;
      if (status === "pending" && data.expires_at && new Date(data.expires_at).getTime() < Date.now()) {
        await db.from("donations").update({ status: "expired" }).eq("id", input.donationId).eq("status", "pending");
        status = "expired";
      }
      return reply({ status, expiresAt: data.expires_at });
    }

    const input = createSchema.parse(body);
    const donationId = crypto.randomUUID();
    const response = await fetch("https://api.pey.mx/codi/qr", {
      method: "POST", signal: AbortSignal.timeout(20000),
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: input.amount, concept: CONCEPT, expiration: EXPIRATION, generateImage: true, metadata: { donationId, source: "dry-and-high-five" } }),
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => null);
      const type = typeof failure?.error?.type === "string" ? failure.error.type : "UNKNOWN";
      console.error("pey create QR failed", response.status, type);
      const error = response.status === 429 ? "El servicio de cobro está ocupado. Intenta en un momento."
        : type === "INVALID_STATE" ? "La cuenta de cobro CoDi aún no está activa en pey. No se ha realizado ningún cargo."
        : response.status === 401 || response.status === 403 ? "pey no aceptó la clave de la cuenta de cobro. No se ha realizado ningún cargo."
        : "No pudimos generar el código CoDi. No se ha realizado ningún cargo; intenta de nuevo.";
      return reply({ error, providerStatus: response.status, providerType: type }, response.status === 429 ? 429 : 502);
    }
    const qr = await response.json();
    const codiQrId = z.string().min(1).max(64).parse(qr.id);
    const qrString = z.string().min(1).max(4000).parse(qr.qrString);
    const qrImage = typeof qr.qrImage === "string" && /^[A-Za-z0-9+/=]+$/.test(qr.qrImage) ? qr.qrImage : null;
    const expiresAt = new Date(Date.now() + EXPIRATION * 1000).toISOString();
    const { error } = await db.from("donations").insert({
      id: donationId, amount: input.amount, concept: CONCEPT, status: "pending", codi_qr_id: codiQrId, qr_string: qrString, qr_image: qrImage,
      donor_name: input.donorName || null, donor_email: input.donorEmail || null, expires_at: expiresAt,
      metadata: { message: input.message || null, source: "dry-and-high-five" },
    });
    if (error) { console.error("donation insert failed", error.code); return reply({ error: "No pudimos registrar el donativo. Intenta de nuevo." }, 500); }
    return reply({ donationId, receipt: await sign(donationId, apiKey), qrString, qrImage, amount: input.amount, concept: CONCEPT, expiration: EXPIRATION, expiresAt, status: "pending" });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) return reply({ error: "El monto debe ser entre $10 y $10,000 MXN. Revisa tus datos." }, 400);
    console.error("create-donation error", error instanceof Error ? error.name : "unknown");
    return reply({ error: "No se pudo conectar con pey. Intenta de nuevo en unos minutos." }, 502);
  }
});
