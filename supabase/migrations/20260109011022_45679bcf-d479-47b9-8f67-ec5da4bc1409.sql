-- Add barcode column to products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS barcode text UNIQUE;

-- Create customers table
CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  address text,
  province text,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS for customers
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Create policies for customers (admin only)
CREATE POLICY "Admins can manage customers" ON public.customers
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view customers" ON public.customers
  FOR SELECT USING (true);

-- Create purchases table (wholesale purchases from suppliers)
CREATE TABLE public.purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_name text NOT NULL,
  purchase_date date NOT NULL DEFAULT CURRENT_DATE,
  total_amount numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS for purchases
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;

-- Create policy for purchases (admin only)
CREATE POLICY "Admins can manage purchases" ON public.purchases
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Create purchase_items table
CREATE TABLE public.purchase_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_cost numeric NOT NULL DEFAULT 0,
  total_cost numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS for purchase_items
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;

-- Create policy for purchase_items (admin only)
CREATE POLICY "Admins can manage purchase items" ON public.purchase_items
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Create special_orders table
CREATE TABLE public.special_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  order_date date NOT NULL DEFAULT CURRENT_DATE,
  expected_delivery_date date,
  status text NOT NULL DEFAULT 'new',
  estimated_value numeric NOT NULL DEFAULT 0,
  advance_payment numeric NOT NULL DEFAULT 0,
  reference_link text,
  description text,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS for special_orders
ALTER TABLE public.special_orders ENABLE ROW LEVEL SECURITY;

-- Create policies for special_orders
CREATE POLICY "Admins can manage special orders" ON public.special_orders
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Create manual_invoices table
CREATE TABLE public.manual_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text,
  customer_address text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS for manual_invoices
ALTER TABLE public.manual_invoices ENABLE ROW LEVEL SECURITY;

-- Create policy for manual_invoices (admin only)
CREATE POLICY "Admins can manage manual invoices" ON public.manual_invoices
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Create function to generate order number
CREATE OR REPLACE FUNCTION public.generate_special_order_number()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  new_number text;
  counter integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM 4) AS INTEGER)), 0) + 1
  INTO counter
  FROM public.special_orders;
  
  new_number := 'SO-' || LPAD(counter::text, 4, '0');
  RETURN new_number;
END;
$$;

-- Create function to generate invoice number
CREATE OR REPLACE FUNCTION public.generate_invoice_number()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  new_number text;
  counter integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM 5) AS INTEGER)), 0) + 1
  INTO counter
  FROM public.manual_invoices;
  
  new_number := 'INV-' || LPAD(counter::text, 4, '0');
  RETURN new_number;
END;
$$;

-- Add triggers for updated_at
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_purchases_updated_at
  BEFORE UPDATE ON public.purchases
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_special_orders_updated_at
  BEFORE UPDATE ON public.special_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_manual_invoices_updated_at
  BEFORE UPDATE ON public.manual_invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();