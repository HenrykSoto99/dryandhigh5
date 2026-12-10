import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, HeartHandshake, Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/safe-client";
import { donationAmounts, donationSchema } from "@/lib/donations";
import mascotImg from "@/assets/mascot.jpg";

export default function Donate() {
  const [params] = useSearchParams();
  const [amount, setAmount] = useState("100");
  const [anonymous, setAnonymous] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    const parsed = donationSchema.safeParse({ amount: Number(amount), anonymous, name: anonymous ? "" : name, email: anonymous ? "" : email, message });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Revisa los datos."); return; }
    setBusy(true);
    try {
      const { data, error: requestError } = await supabase.functions.invoke("donation-checkout", { body: { action: "create", ...parsed.data, origin: window.location.origin } });
      if (requestError) {
        const context = "context" in requestError ? requestError.context : null;
        const details = context instanceof Response ? await context.json().catch(() => null) : null;
        throw new Error(details?.error ?? "No pudimos conectar con el servicio de cobro. Intenta de nuevo.");
      }
      if (!data?.url || !data?.id || !data?.receipt) throw new Error("No se pudo crear el enlace de pago.");
      const url = new URL(data.url);
      if (url.protocol !== "https:" || url.hostname !== "app.pey.mx") throw new Error("El enlace de cobro no es válido.");
      sessionStorage.setItem("donation-receipt", JSON.stringify({ id: data.id, receipt: data.receipt }));
      window.location.assign(url.href);
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo iniciar el donativo."); setBusy(false); }
  }
  return <main className="dark min-h-screen bg-background text-foreground font-body">
    <nav aria-label="Navegación principal" className="border-b border-border"><div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-3 px-6 py-4"><Link to="/" className="font-display text-xl text-gold">Dry &amp; High Five</Link><Button asChild variant="ghost"><Link to="/"><ArrowLeft className="h-4 w-4 mr-2"/>Inicio</Link></Button></div></nav>
    <section className="mx-auto max-w-5xl px-6 py-10 sm:py-14 grid gap-10 md:grid-cols-2">
      <div className="space-y-6"><img src={mascotImg} alt="Mascota de Dry & High Five dando un high five" className="w-36 h-36 rounded-full object-cover border-2 border-gold"/><h1 className="font-display text-4xl sm:text-5xl text-gold">Apoya Dry&amp;High5</h1><p className="text-lg leading-relaxed">Tu donativo ayuda a mantener Dry&amp;High5 disponible para más personas que quieren dejar de beber alcohol.</p><p className="text-muted-foreground leading-relaxed">Los donativos se utilizan para cubrir los costos de mantenimiento, hosting y desarrollo de la app.</p><p className="text-sm text-muted-foreground">Tu aportación es voluntaria y de una sola vez.</p></div>
      <form onSubmit={submit} className="space-y-6 min-w-0">
        {params.get("estado") === "cancelado" && <p role="status" className="border border-border rounded-md p-3 text-sm">Regresaste del checkout sin confirmar el donativo. Puedes intentar de nuevo.</p>}
        <fieldset disabled={busy} className="space-y-3"><legend className="font-display text-2xl mb-3">Tu donativo · MXN</legend><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{donationAmounts.map(n => <Button type="button" key={n} variant={amount === String(n) ? "default" : "outline"} aria-pressed={amount === String(n)} onClick={() => setAmount(String(n))}>${n}</Button>)}</div><Label htmlFor="amount">Monto personalizado (MXN)</Label><Input id="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)}/></fieldset>
        <div className="flex items-center gap-3"><Checkbox id="anonymous" checked={anonymous} disabled={busy} onCheckedChange={v => setAnonymous(v === true)}/><Label htmlFor="anonymous">Donar de forma anónima</Label></div>
        {!anonymous && <div className="grid gap-4"><div className="space-y-2"><Label htmlFor="name">Nombre (opcional)</Label><Input id="name" autoComplete="name" maxLength={100} value={name} disabled={busy} onChange={e => setName(e.target.value)}/></div><div className="space-y-2"><Label htmlFor="email">Correo electrónico (opcional)</Label><Input id="email" type="email" autoComplete="email" maxLength={254} value={email} disabled={busy} onChange={e => setEmail(e.target.value)}/></div></div>}
        <div className="space-y-2"><Label htmlFor="message">Mensaje o dedicatoria (opcional)</Label><Textarea id="message" maxLength={500} value={message} disabled={busy} onChange={e => setMessage(e.target.value)} /></div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Button type="submit" size="lg" disabled={busy} className="w-full">{busy ? <Loader2 className="mr-2 h-5 w-5 animate-spin"/> : <HeartHandshake className="mr-2 h-5 w-5"/>}{busy ? "Preparando tu donativo…" : "Donar ahora"}</Button>
        <p className="flex gap-2 text-sm text-muted-foreground"><LockKeyhole className="h-4 w-4 shrink-0 mt-0.5"/>El pago se realiza en el checkout de pey. No pedimos datos de tu tarjeta aquí.</p>
        <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">Privacidad y condiciones del donativo</summary><p className="mt-3">Los datos opcionales acompañan tu solicitud de pago. Al elegir anonimato no enviamos tu nombre ni correo; el proveedor de pago puede solicitar datos para procesar la operación. Esta aportación no crea una suscripción. El aviso de privacidad y los términos completos del proyecto están pendientes de publicación.</p></details>
      </form>
    </section>
  </main>;
}