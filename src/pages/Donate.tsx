import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, HeartHandshake, Loader2, LockKeyhole, RefreshCw, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/safe-client";
import { donationAmounts, donationSchema, isPaid, secondsLeft, MIN_DONATION, MAX_DONATION } from "@/lib/donations";
import mascotImg from "@/assets/mascot.jpg";

type Phase = "idle" | "creating" | "pending" | "paid" | "expired" | "error";
type Qr = { donationId: string; receipt: string; qrString: string; qrImage: string | null; amount: number; concept: string; expiresAt: string };

async function readError(err: unknown) {
  const ctx = err && typeof err === "object" && "context" in err ? (err as { context: unknown }).context : null;
  const d = ctx instanceof Response ? await ctx.json().catch(() => null) : null;
  return d?.error ?? "No pudimos conectar con el servicio de cobro. Intenta de nuevo.";
}

export default function Donate() {
  const [preset, setPreset] = useState<string>("100");
  const [custom, setCustom] = useState("");
  const [donorName, setName] = useState("");
  const [donorEmail, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [qr, setQr] = useState<Qr | null>(null);
  const [left, setLeft] = useState(0);
  const amount = preset === "otro" ? Number(custom) : Number(preset);

  async function create() {
    setError("");
    const parsed = donationSchema.safeParse({ amount, donorName, donorEmail, message });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Revisa los datos."); return; }
    setPhase("creating");
    const { data, error: e } = await supabase.functions.invoke("create-donation", { body: { action: "create", ...parsed.data } });
    if (e || !data?.donationId) { setError(e ? await readError(e) : "No se pudo generar el código."); setPhase("error"); return; }
    setQr(data); setLeft(secondsLeft(data.expiresAt)); setPhase("pending");
  }

  useEffect(() => {
    if (phase !== "pending" || !qr) return;
    const tick = setInterval(() => { const s = secondsLeft(qr.expiresAt); setLeft(s); if (s === 0) setPhase("expired"); }, 1000);
    const poll = setInterval(async () => {
      const { data } = await supabase.functions.invoke("create-donation", { body: { action: "status", donationId: qr.donationId, receipt: qr.receipt } });
      if (isPaid(data?.status)) setPhase("paid"); else if (data?.status === "expired") setPhase("expired");
    }, 5000);
    return () => { clearInterval(tick); clearInterval(poll); };
  }, [phase, qr]);

  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const money = (n: number) => n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });

  return <main className="dark min-h-screen bg-background text-foreground font-body">
    <nav aria-label="Navegación principal" className="border-b border-border"><div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-3 px-6 py-4"><Link to="/" className="font-display text-xl text-gold">Dry &amp; High Five</Link><Button asChild variant="ghost"><Link to="/"><ArrowLeft className="h-4 w-4 mr-2"/>Inicio</Link></Button></div></nav>
    <section className="mx-auto max-w-5xl px-6 py-10 sm:py-14 grid gap-10 md:grid-cols-2">
      <div className="space-y-6"><img src={mascotImg} alt="Mascota de Dry & High Five dando un high five" className="w-36 h-36 rounded-full object-cover border-2 border-gold"/><h1 className="font-display text-4xl sm:text-5xl text-gold">Apoya Dry&amp;High5</h1><p className="text-lg leading-relaxed">Tu donativo ayuda a mantener Dry&amp;High5 disponible para más personas que quieren dejar de beber alcohol.</p><p className="text-muted-foreground leading-relaxed">Se usa para cubrir mantenimiento, hosting y desarrollo de la app. Pagas con CoDi desde tu app bancaria, sin tarjeta.</p></div>

      <div className="min-w-0">
        {phase === "paid" && qr ? <div role="status" className="text-center space-y-5 border border-gold/40 rounded-lg p-8"><HeartHandshake className="h-16 w-16 text-gold mx-auto"/><h2 className="font-display text-3xl text-gold">¡Gracias por tu donativo!</h2><p>Recibimos {money(qr.amount)}. Gracias por ayudar a mantener este espacio disponible, compa.</p><Button asChild variant="outline"><Link to="/">Volver al inicio</Link></Button></div>

        : (phase === "pending" || phase === "expired") && qr ? <div className="space-y-5 border border-border rounded-lg p-6 text-center">
            <h2 className="font-display text-2xl text-gold">{phase === "expired" ? "El código expiró" : "Escanea para donar"}</h2>
            <p className="text-sm">Abre tu app bancaria, selecciona CoDi, escanea este código y confirma el pago.</p>
            <div className={`mx-auto w-fit rounded-md bg-white p-3 ${phase === "expired" ? "opacity-30" : ""}`}>
              {qr.qrImage ? <img src={`data:image/png;base64,${qr.qrImage}`} alt="Código QR CoDi para donar" className="w-56 h-56"/> : <QRCodeSVG value={qr.qrString} size={224} aria-label="Código QR CoDi para donar"/>}
            </div>
            <p className="font-display text-3xl">{money(qr.amount)}</p><p className="text-sm text-muted-foreground">{qr.concept}</p>
            {phase === "pending" ? <p className="flex items-center justify-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin"/>Esperando tu pago · expira en <span className="font-mono">{mmss}</span></p>
              : <Button onClick={create}><RefreshCw className="h-4 w-4 mr-2"/>Generar nuevo código</Button>}
            <Button variant="ghost" onClick={() => { setPhase("idle"); setQr(null); }}>Cambiar monto</Button>
          </div>

        : <form onSubmit={e => { e.preventDefault(); void create(); }} className="space-y-6">
          <fieldset disabled={phase === "creating"} className="space-y-3"><legend className="font-display text-2xl mb-3">Tu donativo · MXN</legend>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">{donationAmounts.map(n => <Button type="button" key={n} variant={preset === String(n) ? "default" : "outline"} aria-pressed={preset === String(n)} onClick={() => setPreset(String(n))}>${n}</Button>)}<Button type="button" variant={preset === "otro" ? "default" : "outline"} aria-pressed={preset === "otro"} onClick={() => setPreset("otro")}>Otro monto</Button></div>
            {preset === "otro" && <div className="space-y-2"><Label htmlFor="amount">Monto (entre ${MIN_DONATION} y ${MAX_DONATION.toLocaleString("es-MX")} MXN)</Label><Input id="amount" type="number" inputMode="decimal" min={MIN_DONATION} max={MAX_DONATION} step="0.01" required value={custom} onChange={e => setCustom(e.target.value)}/></div>}
            <div className="space-y-2"><Label htmlFor="name">Nombre (opcional)</Label><Input id="name" autoComplete="name" maxLength={100} value={donorName} onChange={e => setName(e.target.value)}/></div>
            <div className="space-y-2"><Label htmlFor="email">Correo electrónico (opcional)</Label><Input id="email" type="email" autoComplete="email" maxLength={254} value={donorEmail} onChange={e => setEmail(e.target.value)}/></div>
            <div className="space-y-2"><Label htmlFor="message">Mensaje (opcional)</Label><Textarea id="message" maxLength={500} value={message} onChange={e => setMessage(e.target.value)}/></div>
          </fieldset>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <Button type="submit" size="lg" disabled={phase === "creating"} className="w-full">{phase === "creating" ? <><Loader2 className="mr-2 h-5 w-5 animate-spin"/>Generando tu código…</> : <><QrCode className="mr-2 h-5 w-5"/>{phase === "error" ? "Reintentar" : "Donar con CoDi"}</>}</Button>
          <p className="flex gap-2 text-sm text-muted-foreground"><LockKeyhole className="h-4 w-4 shrink-0 mt-0.5"/>El pago se hace en tu app bancaria con CoDi. Aquí no pedimos datos bancarios.</p>
        </form>}
      </div>
    </section>
  </main>;
}
