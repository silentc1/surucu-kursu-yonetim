-- Create sms_logs table
CREATE TABLE public.sms_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID REFERENCES public.driving_lessons(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  phone_number TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, sent, failed
  provider_response TEXT,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.sms_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view sms logs"
ON public.sms_logs FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert sms logs"
ON public.sms_logs FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update sms logs"
ON public.sms_logs FOR UPDATE
TO authenticated
USING (true);

-- Create sms_settings table for NetGSM credentials
CREATE TABLE public.sms_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usercode TEXT NOT NULL,
  password TEXT NOT NULL,
  msgheader TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.sms_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view sms settings"
ON public.sms_settings FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can manage sms settings"
ON public.sms_settings FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
