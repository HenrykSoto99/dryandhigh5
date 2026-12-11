import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/safe-client";
import { ensureMemberProfile } from "@/lib/auth-profile";
import { signInWithManagedGoogle } from "@/lib/lovable-oauth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff } from "lucide-react";
import mascotImg from "@/assets/mascot.jpg";

const credentialsSchema = z.object({
  email: z.string().trim().email("Email inválido").max(255, "Email demasiado largo"),
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .max(72, "Máximo 72 caracteres"),
}).required();

const emailOnlySchema = z.object({
  email: z.string().trim().email("Email inválido").max(255),
}).required();

const loginSchema = credentialsSchema.extend({
  password: z.string().min(1, "Escribe tu contraseña"),
});



const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roleLoading, setRoleLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  const redirectByRole = async (userId: string) => {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (!error && data?.role === "admin") {
      navigate("/admin", { replace: true });
      return;
    }

    navigate("/dashboard", { replace: true });
  };

  const finishSignedInUser = async (session: Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]) => {
    if (!session) return;
    await ensureMemberProfile(session.user);
    await redirectByRole(session.user.id);
  };

  // If user is already logged in, send them to the correct area by role
  useEffect(() => {
    let mounted = true;
    let finishing = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = async (session: Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]) => {
      if (!mounted || !session || finishing) return;
      finishing = true;
      try {
        await finishSignedInUser(session);
      } catch {
        if (mounted) toast({ title: "No se pudo completar el acceso", description: "Intenta de nuevo en un momento.", variant: "destructive" });
      } finally {
        finishing = false;
        if (mounted) setRoleLoading(false);
      }
    };
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;

      if (session) return finish(session);

      setRoleLoading(false);
    }).catch(() => { if (mounted) setRoleLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      // Run database requests after the auth callback releases its session lock.
      if (session) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => { void finish(session); }, 0);
        return;
      }

      if (mounted) setRoleLoading(false);
    });
    return () => {
      mounted = false;
      if (timer) clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const parsed = (isLogin ? loginSchema : credentialsSchema).safeParse({ email, password });
    if (!parsed.success) {
      toast({
        title: "Datos inválidos",
        description: parsed.error.errors[0]?.message ?? "Revisa el formulario",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const creds = { email: parsed.data.email, password: parsed.data.password };
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword(creds);
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          ...creds,
          options: { emailRedirectTo: window.location.origin },
        });

        if (error) throw error;
        toast({
          title: "¡Cuenta creada!",
          description: "Revisa tu correo para confirmar tu cuenta.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithManagedGoogle();
      if (result.error) {
        toast({
          title: "Error con Google",
          description: result.error instanceof Error ? result.error.message : String(result.error),
          variant: "destructive",
        });
        return;
      }
      if (result.redirected) return;
      // Tokens already set — onAuthStateChange will redirect by role
    } catch (err: any) {
      toast({
        title: "Error con Google",
        description: err?.message ?? "No se pudo iniciar sesión con Google",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const parsed = emailOnlySchema.safeParse({ email });
    if (!parsed.success) {
      toast({
        title: "Email inválido",
        description: parsed.error.errors[0]?.message ?? "Escribe un correo válido",
        variant: "destructive",
      });
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;

      toast({
        title: "Revisa tu correo 📩",
        description: "Te enviamos un enlace seguro para restablecer tu contraseña.",
      });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-primary/20">
        <CardHeader className="text-center">
          <img src={mascotImg} alt="Dry & High Five" className="w-20 h-20 rounded-full mx-auto mb-3 border-2 border-primary object-cover" />
          <CardTitle className="font-display text-2xl">Dry & High Five 🚫🍺</CardTitle>
          <CardDescription className="font-body">
            {isLogin ? "Inicia sesión para entrar a tu espacio" : "Crea tu cuenta para llevar tu proceso"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            variant="outline"
            className="w-full font-body"
            onClick={handleGoogleLogin}
            disabled={loading}
          >
            <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continuar con Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground font-body">o</span>
            </div>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3">
            <div>
              <Label htmlFor="email" className="font-body text-xs">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@dryandhighfive.com"
                required
                autoComplete="email"
                className="font-body"
              />
            </div>
            <div>
              <Label htmlFor="password" className="font-body text-xs">Contraseña</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  className="font-body pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <Button type="submit" className="w-full font-body" disabled={loading}>
              {loading ? "Cargando..." : isLogin ? "Iniciar Sesión" : "Crear Cuenta"}
            </Button>
          </form>

          {isLogin ? (
            <button
              type="button"
              onClick={handleForgotPassword}
              className="block w-full text-center text-xs font-body text-primary hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </button>
          ) : null}

          {roleLoading && isLogin ? (
            <p className="text-center text-xs font-body text-muted-foreground">Verificando acceso…</p>
          ) : null}

          <p className="text-center text-sm font-body text-muted-foreground">
            {isLogin ? "¿No tienes cuenta?" : "¿Ya tienes cuenta?"}{" "}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-primary hover:underline font-medium"
            >
              {isLogin ? "Regístrate" : "Inicia sesión"}
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
