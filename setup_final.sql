-- JAXTRA FIN - FINAL SCHEMA (ACCOUNTS, TRANSFERS, GOALS)

-- 1. BASE TABLES (PROFILES, CONFIG)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  avatar_url TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS public.app_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

-- 2. ACCOUNTS TABLE
CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('bank', 'e-wallet', 'cash', 'credit-card')),
  balance DECIMAL(15,2) DEFAULT 0,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 3. CATEGORIES TABLE (WITH ROBUST UNIQUE INDEX)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT,
  type TEXT CHECK (type IN ('income', 'expense')),
  color TEXT,
  is_default BOOLEAN DEFAULT false
);

-- Note: Ensure the unique index exists for seeding logic.
CREATE UNIQUE INDEX IF NOT EXISTS categories_name_user_type_idx 
ON public.categories (COALESCE(user_id, '00000000-0000-0000-0000-000000000000'), name, type);

-- 4. TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE,
  to_account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE, -- For Transfers
  amount DECIMAL(15,2) NOT NULL,
  category_name TEXT NOT NULL,
  type TEXT CHECK (type IN ('income', 'expense', 'transfer', 'loan', 'debt')),
  date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Ensure columns exist if table already exists
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS to_account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE;
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_type_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_type_check CHECK (type IN ('income', 'expense', 'transfer', 'loan', 'debt'));

-- 5. LOANS TABLE (NEW)
CREATE TABLE IF NOT EXISTS public.loans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('loan', 'debt')), -- loan: Piutang, debt: Hutang
  total_amount DECIMAL(15,2) NOT NULL,
  current_balance DECIMAL(15,2) NOT NULL,
  due_date DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paid')),
  description TEXT,
  responsible_person TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 6. BUDGETS TABLE
CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  UNIQUE(user_id, category_name, month, year)
);

-- 7. SAVINGS GOALS & ALLOCATIONS
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_amount DECIMAL(15,2) NOT NULL,
  current_amount DECIMAL(15,2) DEFAULT 0,
  deadline DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS public.goal_allocations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Ensure columns exist if table already exists
ALTER TABLE public.goal_allocations ADD COLUMN IF NOT EXISTS account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL;

-- 7. ENABLE RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;

-- 8. RLS POLICIES (Simplified for user access)
DROP POLICY IF EXISTS "Users access own profiles" ON public.profiles;
CREATE POLICY "Users access own profiles" ON public.profiles USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users access own accounts" ON public.accounts;
CREATE POLICY "Users access own accounts" ON public.accounts USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users access own transactions" ON public.transactions;
CREATE POLICY "Users access own transactions" ON public.transactions USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users access own budgets" ON public.budgets;
CREATE POLICY "Users access own budgets" ON public.budgets USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users access own goals" ON public.savings_goals;
CREATE POLICY "Users access own goals" ON public.savings_goals USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users access own allocations" ON public.goal_allocations;
CREATE POLICY "Users access own allocations" ON public.goal_allocations 
USING (goal_id IN (SELECT id FROM public.savings_goals WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Users access own loans" ON public.loans;
CREATE POLICY "Users access own loans" ON public.loans USING (auth.uid() = user_id);

-- 9. AUTOMATIC BALANCE TRIGGERS (CRITICAL)
DROP TRIGGER IF EXISTS transaction_balance_trigger ON public.transactions;

CREATE OR REPLACE FUNCTION public.update_account_balance() 
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT
  IF (TG_OP = 'INSERT') THEN
    IF (NEW.type = 'income' OR NEW.type = 'debt') THEN
      UPDATE public.accounts SET balance = balance + NEW.amount WHERE id = NEW.account_id;
    ELSIF (NEW.type = 'expense' OR NEW.type = 'loan' OR NEW.type = 'transfer') THEN
      UPDATE public.accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
      IF (NEW.type = 'transfer') THEN
        UPDATE public.accounts SET balance = balance + NEW.amount WHERE id = NEW.to_account_id;
      END IF;
    END IF;
  
  -- Handle DELETE
  ELSIF (TG_OP = 'DELETE') THEN
    IF (OLD.type = 'income') THEN
      UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.account_id;
    ELSIF (OLD.type = 'expense') THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
    ELSIF (OLD.type = 'transfer') THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
      UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.to_account_id;
    END IF;

  -- Handle UPDATE
  ELSIF (TG_OP = 'UPDATE') THEN
    -- Reverse OLD effect
    IF (OLD.type = 'income') THEN
      UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.account_id;
    ELSIF (OLD.type = 'expense') THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
    ELSIF (OLD.type = 'transfer') THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
      UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.to_account_id;
    END IF;
    -- Apply NEW effect
    IF (NEW.type = 'income') THEN
      UPDATE public.accounts SET balance = balance + NEW.amount WHERE id = NEW.account_id;
    ELSIF (NEW.type = 'expense') THEN
      UPDATE public.accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
    ELSIF (NEW.type = 'transfer') THEN
      UPDATE public.accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
      UPDATE public.accounts SET balance = balance + NEW.amount WHERE id = NEW.to_account_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transaction_balance_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.transactions
FOR EACH ROW EXECUTE FUNCTION public.update_account_balance();

-- GOAL PROGRESS TRIGGER
CREATE OR REPLACE FUNCTION public.update_goal_progress() 
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE public.savings_goals SET current_amount = current_amount + NEW.amount WHERE id = NEW.goal_id;
    IF (NEW.account_id IS NOT NULL) THEN
      UPDATE public.accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
    END IF;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE public.savings_goals SET current_amount = current_amount - OLD.amount WHERE id = OLD.goal_id;
    IF (OLD.account_id IS NOT NULL) THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
    END IF;
  ELSIF (TG_OP = 'UPDATE') THEN
    UPDATE public.savings_goals SET current_amount = current_amount - OLD.amount + NEW.amount WHERE id = NEW.goal_id;
    IF (OLD.account_id IS NOT NULL) THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
    END IF;
    IF (NEW.account_id IS NOT NULL) THEN
      UPDATE public.accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS goal_allocation_trigger ON public.goal_allocations;
CREATE TRIGGER goal_allocation_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.goal_allocations
FOR EACH ROW EXECUTE FUNCTION public.update_goal_progress();

-- 10. SEED DEFAULT DATA
-- Indonesian Categories (Bahasa)
INSERT INTO public.categories (name, icon, type, color, is_default)
VALUES 
  ('Gaji', 'DollarSign', 'income', '#10B981', true),
  ('Makanan', 'Utensils', 'expense', '#F59E0B', true),
  ('Transportasi', 'Car', 'expense', '#3B82F6', true),
  ('Sewa / Kontrak', 'Home', 'expense', '#EF4444', true),
  ('Hiburan', 'Film', 'expense', '#8B5CF6', true),
  ('Kesehatan', 'HeartPulse', 'expense', '#10B981', true),
  ('Pendidikan', 'Book', 'expense', '#6366F1', true),
  ('Tagihan', 'Receipt', 'expense', '#94A3B8', true)
ON CONFLICT (COALESCE(user_id, '00000000-0000-0000-0000-000000000000'), name, type) DO NOTHING;

-- Indonesian Popular Accounts Placeholder (Optional per user or Global)
-- Usually better to let user create, but can provide some defaults if user_id was fixed.
