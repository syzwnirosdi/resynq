-- RESYNQ school DIRECTORY status managed by PPD Besut administrators.
-- All existing schools initially default to Active; review each status in Admin.
-- This does not change student account access, backups or school identifiers.
BEGIN;
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
COMMIT;
