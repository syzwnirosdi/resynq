-- RESYNQ admin login migration (pgAdmin 4, resynq DB)
-- Safe to repeat: retains all student rows and reading records.
BEGIN;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'student';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS username VARCHAR(60);
-- Administrators do not belong to an individual school.
-- Student registration still validates schoolCode on the server.
ALTER TABLE public.users ALTER COLUMN school_id DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_username_case_insensitive_unique
ON public.users (LOWER(username)) WHERE username IS NOT NULL;
COMMIT;

-- Inspect accounts without exposing password hashes:
SELECT user_id, full_name, username, role, is_verified, school_id
FROM public.users ORDER BY user_id;
