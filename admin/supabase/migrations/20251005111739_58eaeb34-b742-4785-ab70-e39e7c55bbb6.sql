-- Fix search path for update_customer_advance_payment function
CREATE OR REPLACE FUNCTION public.update_customer_advance_payment()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.customers
  SET advance_payment = advance_payment + NEW.amount,
      updated_at = NOW()
  WHERE id = NEW.customer_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public;