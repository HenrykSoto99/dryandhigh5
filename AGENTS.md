# Architecture
- Keep donation credentials and pey calls in the Cloud donation-checkout function; Netlify hosts only the React client so secrets never enter its bundle.
- Confirm donations through the provider's authenticated status API and a signed link receipt, never through a return URL; redirects are not proof of payment.
- Pin payment API and checkout hosts and allow only explicit application origins; untrusted input must not choose outbound payment destinations.