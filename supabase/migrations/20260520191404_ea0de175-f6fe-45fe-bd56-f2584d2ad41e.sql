-- Add extra_costs to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS extra_costs jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Create period_expenses table
CREATE TABLE IF NOT EXISTS public.period_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  category text NOT NULL DEFAULT 'promotion',
  description text,
  amount numeric NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.period_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage period expenses"
ON public.period_expenses
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_period_expenses_updated_at
BEFORE UPDATE ON public.period_expenses
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_period_expenses_date ON public.period_expenses(expense_date DESC);