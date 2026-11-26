-- Drops the legacy pre-migration tables that lived in the "public" schema.
-- All current app code and RLS reads/writes schema "orbyt" exclusively (see
-- 20261122112700_orbyt_schema.sql); these public.* tables are leftover from
-- before that migration and are backed up to backups/2026-11-26T20-41-15-548Z/
-- as JSON before this file is applied.

DROP TABLE IF EXISTS public.connection_requests CASCADE;
DROP TABLE IF EXISTS public.project_reviews CASCADE;
DROP TABLE IF EXISTS public.project_skills_have CASCADE;
DROP TABLE IF EXISTS public.project_skills_need CASCADE;
DROP TABLE IF EXISTS public.project_members CASCADE;
DROP TABLE IF EXISTS public.ratings CASCADE;
DROP TABLE IF EXISTS public.teammate_reviews CASCADE;
DROP TABLE IF EXISTS public.user_skills CASCADE;
DROP TABLE IF EXISTS public.connections CASCADE;
DROP TABLE IF EXISTS public.projects CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
