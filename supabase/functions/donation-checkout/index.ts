import { z } from "npm:zod@3.25.76";

const origins = new Set([
  "https://dryandhighfiveaasupport.netlify.app",
  "https://dryandhigh5.lovable.app",
  "https://id-preview--36a10a99-9f16-4093-84b1-7bc9dc70d552.lovable.app",
  "https://36a10a99-9f16-4093-84b1-7bc9dc70d552.lovableproject.com",
  "http://localhost:8080",
]);
const schema = z.object({ amount: z.number().finite().positive().refine(n => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001), anonymous: z.boolean(), name: z.string().trim().max(100).default(""), email: z.union([z.literal(""), z.string().trim().email().max(254)]).default(""), message: z.string().trim().max(500).default("") });
const idSchema = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/);
const encoder = new TextEncoder();
async function sign(id: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(`donation-receipt-v1:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = await crypto.subtle.sign("HMAC", key, encoder.encode(id));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
}
function equal(a: string, b: string) { if (a.length !== b.length) return false; let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0; }

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  const headers = { "Access-Control-Allow-Origin": origins.has(origin) ? origin : "https://dryandhighfiveaasupport.netlify.app", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "no-store" };
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Método no permitido." }, 405);
  if (!origins.has(origin)) return reply({ error: "Origen no permitido." }, 403);
  try {
    if (Number(req.headers.get("content-length")) > 8192) return reply({ error: "Solicitud demasiado grande." }, 413);
    const text = await req.text();
    if (text.length > 8192) return reply({ error: "Solicitud demasiado grande." }, 413);
    const body = JSON.parse(text);
    const apiKey = Deno.env.get("CODI_API_KEY");
    if (!apiKey) return reply({ error: "Los donativos aún no están habilitados. Falta conectar la cuenta de cobro de pey; no se ha realizado ningún cargo." }, 503);
    const requestHeaders = { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" };
    if (body.action === "status") {
      const id = idSchema.parse(body.id);
      const receipt = z.string().regex(/^[a-f0-9]{64}$/).parse(body.receipt);
      if (!equal(receipt, await sign(id, apiKey))) return reply({ error: "Referencia de pago no válida." }, 403);
      const response = await fetch(`https://api.pey.mx/payment-link/${id}`, { headers: requestHeaders, signal: AbortSignal.timeout(15000) });
      if (!response.ok) return reply({ error: "No pudimos verificar el donativo. Intenta consultar de nuevo.", providerStatus: response.status }, response.status === 429 ? 429 : 502);
      const data = await response.json();
      // Never return donor metadata or transactions to the browser.
      return reply({ status: z.enum(["PENDING", "PROCESSING", "PAID", "PARTIAL"]).parse(data.status) });
    }
    if (body.action !== "create") return reply({ error: "Solicitud no válida." }, 400);
    const input = schema.parse(body);
    const reference = crypto.randomUUID();
    const returnOrigin = origin === "http://localhost:8080" ? "https://dryandhighfiveaasupport.netlify.app" : origin;
    const response = await fetch("https://api.pey.mx/payment-link/create", { method: "POST", headers: requestHeaders, signal: AbortSignal.timeout(15000), body: JSON.stringify({ amount: input.amount, successUrl: `${returnOrigin}/gracias`, backUrl: `${returnOrigin}/donar?estado=cancelado`, clientReferenceId: reference, hasTip: false, isMultiplePayments: false, metadata: { anonymous: input.anonymous, message: input.message, ...(input.anonymous ? {} : { donorName: input.name, donorEmail: input.email }) } }) });
    if (!response.ok) {
      const failure = await response.json().catch(() => null);
      const providerType = typeof failure?.error?.type === "string" ? failure.error.type : "UNKNOWN";
      const missingAccount = failure?.error?.message === "Missing bankAccountId or stripeAccountId in auth information";
      const error = response.status === 429 ? "El servicio de cobro está ocupado. Intenta más tarde." : providerType === "INVALID_STATE" ? "pey rechazó la creación del enlace (INVALID_STATE). El administrador debe revisar el estado de su cuenta de cobro en portal.pey.mx. No se ha realizado ningún cargo." : missingAccount ? "La clave de pey necesita una cuenta de cobro vinculada y activa. No se ha realizado ningún cargo." : providerType === "AUTH_ERROR" || response.status === 401 || response.status === 403 ? "pey no pudo validar la clave de la cuenta de cobro. El administrador debe revisar la conexión; no se ha realizado ningún cargo." : "pey no pudo crear el enlace de pago. No se ha realizado ningún cargo; intenta de nuevo.";
      return reply({ error, providerStatus: response.status, providerType }, response.status === 429 ? 429 : 502);
    }
    const data = await response.json();
    const id = idSchema.parse(data.id);
    const url = new URL(z.string().url().parse(data.url));
    if (url.protocol !== "https:" || url.hostname !== "app.pey.mx") throw new Error("Invalid checkout URL");
    return reply({ id, url: url.href, receipt: await sign(id, apiKey) });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) return reply({ error: "Revisa el monto y los datos del donativo." }, 400);
    return reply({ error: "No se pudo conectar con pey. Intenta de nuevo en unos minutos." }, 502);
  }
});