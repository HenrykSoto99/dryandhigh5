import { describe, expect, it } from "vitest";
import { donationAmounts, donationSchema, isPaid, secondsLeft } from "./donations";
import { signStandardWebhook, verifyStandardWebhook } from "../../supabase/functions/_shared/standard-webhooks";

describe("donativos CoDi", () => {
  it("ofrece 50, 100, 200 y 500 MXN", () => expect(donationAmounts).toEqual([50, 100, 200, 500]));
  it("acepta montos entre 10 y 10,000", () => { for (const amount of [10, 73.25, 10000]) expect(donationSchema.safeParse({ amount }).success).toBe(true); });
  it("rechaza montos inválidos", () => { for (const amount of [0, 9.99, 10000.01, -5, NaN, 12.345]) expect(donationSchema.safeParse({ amount }).success).toBe(false); });
  it("solo 'paid' confirma el donativo", () => { expect(isPaid("paid")).toBe(true); for (const s of ["pending", "expired", "failed"]) expect(isPaid(s)).toBe(false); });
  it("el QR expira al terminar el tiempo", () => { expect(secondsLeft(new Date(1000 + 900_000).toISOString(), 1000)).toBe(900); expect(secondsLeft(new Date(0).toISOString(), 5000)).toBe(0); });
});

describe("firma del webhook de pey", () => {
  const secret = "whsec_" + btoa("super-secret-key-for-tests");
  const body = '{"type":"codi.qr.payment_received","transactionId":"T1"}';
  const now = 1_790_000_000;
  async function headers(sigBody = body, ts = now) { const sig = await signStandardWebhook(secret, "msg_1", String(ts), sigBody); return new Headers({ "webhook-id": "msg_1", "webhook-timestamp": String(ts), "webhook-signature": `v1,${sig}` }); }
  it("acepta una firma válida sobre el cuerpo original", async () => expect(await verifyStandardWebhook(secret, await headers(), body, now)).toBe(true));
  it("rechaza un cuerpo alterado", async () => expect(await verifyStandardWebhook(secret, await headers(), body.replace("T1", "T2"), now)).toBe(false));
  it("rechaza firmas viejas", async () => expect(await verifyStandardWebhook(secret, await headers(body, now - 600), body, now)).toBe(false));
});
