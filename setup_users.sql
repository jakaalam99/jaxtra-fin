-- JAXTRA FIN - REFINED BOOTSTRAP SCRIPT (Login Compatibility Fix)

-- 1. Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. CREATE TABLES (IF NOT EXISTS)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  avatar_url TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  amount DECIMAL(12,2) NOT NULL,
  category_name TEXT NOT NULL,
  type TEXT CHECK (type IN ('income', 'expense')),
  date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  UNIQUE(user_id, category_name, month, year)
);

CREATE TABLE IF NOT EXISTS public.app_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

-- 3. ENABLE RLS & POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- 4. INSERT USERS (With all required auth fields for GoTrue login)
-- Admin
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, instance_id, aud)
SELECT 
  'a0000000-0000-0000-0000-000000000001',
  'jakaalam.ja@gmail.com',
  crypt('Jaxtra@123', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Jaka Ryomen"}',
  now(),
  now(),
  'authenticated',
  '00000000-0000-0000-0000-000000000000',
  'authenticated'
WHERE NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'jakaalam.ja@gmail.com');

-- Regular User
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, instance_id, aud)
SELECT 
  'b0000000-0000-0000-0000-000000000002',
  'jakaalam.jklm@gmail.com',
  crypt('Jaxtra@123', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Jaka Alam"}',
  now(),
  now(),
  'authenticated',
  '00000000-0000-0000-0000-000000000000',
  'authenticated'
WHERE NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'jakaalam.jklm@gmail.com');

-- 5. AUTH IDENTITIES
INSERT INTO auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at, provider_id)
VALUES 
  ('a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', format('{"sub":"%s","email":"%s"}','a0000000-0000-0000-0000-000000000001','jakaalam.ja@gmail.com')::jsonb, 'email', now(), now(), now(), 'a0000000-0000-0000-0000-000000000001'),
  ('b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', format('{"sub":"%s","email":"%s"}','b0000000-0000-0000-0000-000000000002','jakaalam.jklm@gmail.com')::jsonb, 'email', now(), now(), now(), 'b0000000-0000-0000-0000-000000000002')
ON CONFLICT (id) DO NOTHING;

-- 6. FINAL PROFILE UPDATE
INSERT INTO public.profiles (id, full_name, role)
VALUES 
  ('a0000000-0000-0000-0000-000000000001', 'Jaka Ryomen', 'admin'),
  ('b0000000-0000-0000-0000-000000000002', 'Jaka Alam', 'user')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, full_name = EXCLUDED.full_name;

-- 7. CATEGORIES TABLE (REQUIRED FOR TRANSACTION ENTRY)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT,
  type TEXT CHECK (type IN ('income', 'expense')),
  color TEXT,
  is_default BOOLEAN DEFAULT false
);

-- Note: In older Postgres versions, NULL is not distinct for UNIQUE.
-- This unique index ensures no duplicates for global (NULL) or user categories.
CREATE UNIQUE INDEX IF NOT EXISTS categories_name_user_type_idx ON public.categories (COALESCE(user_id, '00000000-0000-0000-0000-000000000000'), name, type);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Select policy: defaults + user's own
DROP POLICY IF EXISTS "Users can see categories" ON public.categories;
CREATE POLICY "Users can see categories" ON public.categories FOR SELECT 
USING (auth.uid() = user_id OR is_default = true);

-- Insert policy: user's own only
DROP POLICY IF EXISTS "Users can insert categories" ON public.categories;
CREATE POLICY "Users can insert categories" ON public.categories FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Delete policy: user's own only (and not defaults)
DROP POLICY IF EXISTS "Users can delete categories" ON public.categories;
CREATE POLICY "Users can delete categories" ON public.categories FOR DELETE 
USING (auth.uid() = user_id AND is_default = false);

-- 8. SEED DEFAULT CATEGORIES (BAHASA INDONESIA)
INSERT INTO public.categories (name, icon, type, color, is_default)
VALUES 
  ('Gaji', 'DollarSign', 'income', '#10B981', true),
  ('Bonus', 'TrendingUp', 'income', '#3B82F6', true),
  ('Makanan', 'Utensils', 'expense', '#F59E0B', true),
  ('Transportasi', 'Car', 'expense', '#3B82F6', true),
  ('Sewa / Kontrak', 'Home', 'expense', '#EF4444', true),
  ('Belanja', 'ShoppingBag', 'expense', '#EC4899', true),
  ('Hiburan', 'Film', 'expense', '#8B5CF6', true),
  ('Kesehatan', 'HeartPulse', 'expense', '#10B981', true),
  ('Lainnya', 'Grid', 'expense', '#94A3B8', true)
ON CONFLICT (COALESCE(user_id, '00000000-0000-0000-0000-000000000000'), name, type) DO NOTHING;

