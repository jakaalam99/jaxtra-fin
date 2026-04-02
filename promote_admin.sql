-- PROMOTE USER TO ADMIN
-- Run this SQL in your Supabase SQL Editor to grant admin rights to the specified user.

UPDATE public.profiles 
SET role = 'admin' 
WHERE id = '9fe13b2c-5a43-4341-99ac-0636d8b50aa0';

-- Verification
SELECT * FROM public.profiles WHERE id = '9fe13b2c-5a43-4341-99ac-0636d8b50aa0';
