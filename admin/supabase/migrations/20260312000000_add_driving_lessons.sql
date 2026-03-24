-- Create enum for lesson type
CREATE TYPE public.lesson_type AS ENUM ('practical', 'theory');

-- Create enum for lesson status
CREATE TYPE public.lesson_status AS ENUM ('scheduled', 'completed', 'cancelled');

-- Create driving_lessons table
CREATE TABLE public.driving_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
  lesson_date DATE NOT NULL,
  lesson_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  instructor_name TEXT,
  lesson_type lesson_type NOT NULL DEFAULT 'practical',
  status lesson_status NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.driving_lessons ENABLE ROW LEVEL SECURITY;

-- RLS policies for driving_lessons
CREATE POLICY "Authenticated users can view lessons"
ON public.driving_lessons FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert lessons"
ON public.driving_lessons FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update lessons"
ON public.driving_lessons FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete lessons"
ON public.driving_lessons FOR DELETE
TO authenticated
USING (true);
