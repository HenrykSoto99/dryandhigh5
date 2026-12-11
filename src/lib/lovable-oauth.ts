import { createLovableAuth } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/safe-client";

// External hosting does not provide Lovable's /~oauth proxy endpoints.
const lovableAuth = createLovableAuth({
  oauthBrokerUrl: window.location.hostname.endsWith(".netlify.app")
    ? "https://dryandhigh5.lovable.app/~oauth/initiate"
    : undefined,
});

export async function signInWithManagedGoogle() {
  const result = (await lovableAuth.signInWithOAuth("google", {
    redirect_uri: window.location.origin,
    extraParams: { prompt: "select_account" },
  }));

  if (result.redirected || result.error) return result;

  if (result.tokens) {
    const { error } = await supabase.auth.setSession(result.tokens);
    if (error) return { error };
  }

  return result;
}