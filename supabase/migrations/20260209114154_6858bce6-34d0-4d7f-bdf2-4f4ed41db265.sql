
-- Admin write policies using correct has_role(uuid, app_role) signature
CREATE POLICY "Admin insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admin update products"
  ON public.products FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admin delete products"
  ON public.products FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
