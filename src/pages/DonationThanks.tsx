import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/safe-client";
import { isPaid } from "@/lib/donations";

export default function DonationThanks() {
  const [state, setState] = useState("checking");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setState("checking");
    async function check() {
      try {
        const stored = sessionStorage.getItem("donation-receipt");
        if (!stored) { if (active) setState("unknown"); return; }
        const receipt = JSON.parse(stored);
        const { data, error } = await supabase.functions.invoke("donation-checkout", { body: { action: "status", ...receipt, origin: window.location.origin } });
        if (active) setState(error ? "error" : isPaid(data?.status) ? "paid" : "pending");
      } catch { if (active) setState("error"); }
    }
    void check(); return () => { active = false; };
  }, [attempt]);
  return <main className="dark min-h-screen bg-background text-foreground font-body flex items-center justify-center px-6 py-12"><section className="max-w-xl text-center space-y-6"><HeartHandshake className="h-16 w-16 text-gold mx-auto"/><p className="font-display text-xl text-gold">Dry &amp; High Five</p><h1 className="font-display text-4xl text-gold">{state === "paid" ? "¡Gracias por apoyar Dry&High5!" : "Gracias por tu intención de apoyar"}</h1><p role="status" className="text-muted-foreground">{state === "checking" ? "Estamos verificando tu donativo…" : state === "paid" ? "Tu donativo está confirmado. Gracias por ayudar a mantener este espacio disponible, compa." : state === "pending" ? "El proveedor aún no confirma el pago. Si ya pagaste, espera un momento y vuelve a verificar antes de intentar otro donativo." : state === "unknown" ? "No encontramos una referencia de pago en este navegador. Esta página por sí sola no confirma un donativo." : "No pudimos verificar el pago. Revisa tu comprobante y vuelve a consultar; no realices otro pago si ya te cobraron."}</p><div className="flex flex-wrap justify-center gap-3">{state !== "paid" && state !== "unknown" && <Button disabled={state === "checking"} onClick={() => setAttempt(n => n + 1)}>Verificar de nuevo</Button>}<Button asChild variant="outline"><Link to="/">Volver al inicio</Link></Button><Button asChild variant="ghost"><Link to="/donar">Donar</Link></Button></div></section></main>;
}