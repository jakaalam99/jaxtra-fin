-- WARNING: THIS WILL DELETE ALL USERS AND THEIR DATA PERMANENTLY
-- This includes all auth accounts, profiles, transactions, and budgets.

-- 1. Disable triggers temporarily if needed (optional but safer)
-- 2. Delete all from auth.users (cascades to all other tables)
DELETE FROM auth.users;

-- 3. Delete all from auth.identities (to be double sure)
DELETE FROM auth.identities;

-- 4. Clear profiles just in case (though cascade should handle it)
DELETE FROM public.profiles;

-- 5. Reset app config if you want a fresh start
DELETE FROM public.app_config;
INSERT INTO public.app_config (key, value) VALUES ('user_features', '{"show_budgeting": true, "show_analytics": true}'::jsonb);

-- Verification
SELECT count(*) FROM auth.users;
