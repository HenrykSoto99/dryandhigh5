CREATE TABLE public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amount numeric NOT NULL,
  concept text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','expired','failed')),
  provider text DEFAULT 'pey_codi',
  codi_qr_id text,
  transaction_id text UNIQUE,
  qr_string text,
  qr_image text,
  donor_name text,
  donor_email text,
  metadata jsonb,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX donations_status_idx ON public.donations (status);
CREATE INDEX donations_codi_qr_id_idx ON public.donations (codi_qr_id);
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view donations" ON public.donations FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)));