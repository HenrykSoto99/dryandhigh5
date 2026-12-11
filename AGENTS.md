# Architecture
- Keep donation credentials and pey calls in the Cloud donation-checkout function; Netlify hosts only the React client so secrets never enter its bundle.
- Confirm donations through the provider's authenticated status API and a signed link receipt, never through a return URL; redirects are not proof of payment.
- Pin payment API and checkout hosts and allow only explicit application origins; untrusted input must not choose outbound payment destinations.
- Defer database calls from auth-state listeners until after the callback returns; the auth session lock otherwise deadlocks sign-in.
- Keep Netlify's SPA fallback and build output in root netlify.toml; direct links must resolve to the React app.
- On Netlify, use the published app's managed OAuth broker and a same-origin public return URL; external hosting has no built-in OAuth proxy.