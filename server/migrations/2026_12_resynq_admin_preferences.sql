-- RESYNQ Admin Settings v3.6
-- Run ONCE in pgAdmin against the existing RESYNQ database.
-- This creates a new preferences table only, without changing any student or backup records.
CREATE TABLE IF NOT EXISTS public.resynq_admin_preferences (
  user_id INTEGER PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
  preferences JSONB NOT NULL DEFAULT '{"density":"comfortable","defaultLanguage":"EN","reducedMotion":false,"pageSize":10}'::jsonb,
  notifications JSONB NOT NULL DEFAULT '{"recordActivity":true,"draftActivity":true,"adminAlerts":true}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
