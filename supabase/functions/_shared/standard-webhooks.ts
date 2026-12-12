// Standard Webhooks signature check (https://www.standardwebhooks.com/), used by pey.
// Signed content is `${webhook-id}.${webhook-timestamp}.${rawBody}`, HMAC-SHA256, base64.
const enc = new TextEncoder();
function b64decode(s: string) { const bin = atob(s); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
function b64encode(bytes: Uint8Array) { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); }
function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

export async function signStandardWebhook(secret: string, id: string, timestamp: string, body: string) {
  const raw = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = await crypto.subtle.importKey("raw", b64decode(raw), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64encode(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${id}.${timestamp}.${body}`))));
}

export async function verifyStandardWebhook(secret: string, headers: Headers, body: string, nowSeconds = Math.floor(Date.now() / 1000)) {
  const id = headers.get("webhook-id"), ts = headers.get("webhook-timestamp"), sig = headers.get("webhook-signature");
  if (!id || !ts || !sig || !/^\d+$/.test(ts)) return false;
  if (Math.abs(nowSeconds - Number(ts)) > 300) return false;
  const expected = await signStandardWebhook(secret, id, ts, body);
  return sig.split(" ").some(part => { const [v, s] = part.split(","); return v === "v1" && !!s && safeEqual(s, expected); });
}
