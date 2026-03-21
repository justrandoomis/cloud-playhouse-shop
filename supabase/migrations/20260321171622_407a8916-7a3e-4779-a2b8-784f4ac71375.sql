
-- Attach the calculate_order_cost trigger to orders table
CREATE TRIGGER trg_calculate_order_cost
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_order_cost();
