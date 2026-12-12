import { createClient } from "npm:@supabase/supabase-js@2";
import { verifyStandardWebhook } from "../_shared/standard-webhooks.ts";

// Public endpoint called by pey. Auth = Standard Webhooks signature over the RAW body.
const ok = (body: unknown = { received: true }) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });

Deno.serve(async req => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("PEY_WEBHOOK_SECRET");
  if (!secret) return new Response("Webhook not configured", { status: 503 });
  const raw = await req.text();
  if (raw.length > 65536) return new Response("Payload too large", { status: 413 });
  if (!(await verifyStandardWebhook(secret, req.headers, raw))) return new Response("Invalid signature", { status: 401 });

  let event: Record<string, any>;
  try { event = JSON.parse(raw); } catch { return new Response("Invalid JSON", { status: 400 }); }
  if (event.type !== "codi.qr.payment_received") return ok({ ignored: true });

  const transactionId = typeof event.transactionId === "string" ? event.transactionId.slice(0, 64) : "";
  const codiQrId = typeof event.codiQrId === "string" ? event.codiQrId.slice(0, 64) : "";
  const meta = event.metadata ?? {};
  const donationId = meta?.externalMetadata?.donationId ?? meta?.donationId;
  if (!transactionId) return ok({ ignored: "missing transactionId" });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: dup } = await db.from("donations").select("id").eq("transaction_id", transactionId).maybeSingle();
  if (dup) return ok({ duplicate: true });

  let query = db.from("donations").select("id, status, metadata");
  query = typeof donationId === "string" && /^[0-9a-f-]{36}$/i.test(donationId) ? query.eq("id", donationId) : query.eq("codi_qr_id", codiQrId);
  const { data: donation } = await query.maybeSingle();
  if (!donation) {
    // Log for review; 200 avoids endless provider retries.
    await db.from("bot_events").insert({ event_type: "donation_webhook_unmatched", severity: "warning", event_data: { codiQrId, transactionId } });
    return ok({ unmatched: true });
  }
  if (donation.status === "paid") return ok({ alreadyPaid: true });

  // Never store CLABE/bank metadata; keep only safe payment fields.
  const paidAt = typeof event.datePaid === "number" ? new Date(event.datePaid * 1000).toISOString() : new Date().toISOString();
  const { error } = await db.from("donations").update({
    status: "paid", transaction_id: transactionId, paid_at: paidAt,
    metadata: { ...(donation.metadata ?? {}), payment: { amount: event.amount, numRef: event.numRef ?? null, codiQrId } },
  }).eq("id", donation.id).neq("status", "paid");
  if (error?.code === "23505") return ok({ duplicate: true });
  if (error) return new Response("Update failed", { status: 500 });
  return ok();
});
