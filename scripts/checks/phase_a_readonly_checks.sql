-- Phase A, step 1: READ-ONLY checks against the live "public" schema.
-- No INSERT/UPDATE/DELETE/DDL anywhere in this file — only SELECTs.
-- Run with: node scripts/db.mjs scripts/checks/phase_a_readonly_checks.sql --rollback
-- Each of the 7 requested checks gets its own explicit, labeled query below — nothing
-- is left to be inferred from another query's result.

-- 1. Row counts of every old public table.
-- NOTE: notifications, friends, and email_queue do NOT exist on this live database at
-- all (confirmed via information_schema.tables) even though the local migration files
-- under supabase/migrations/ create them — this live DB's actual applied-migration
-- state does not match the local migration history. Only the 11 tables that actually
-- exist are listed here; see the chat reply for what this means for migration 2.
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM public.users
UNION ALL SELECT 'user_skills', COUNT(*) FROM public.user_skills
UNION ALL SELECT 'projects', COUNT(*) FROM public.projects
UNION ALL SELECT 'project_skills_have', COUNT(*) FROM public.project_skills_have
UNION ALL SELECT 'project_skills_need', COUNT(*) FROM public.project_skills_need
UNION ALL SELECT 'project_members', COUNT(*) FROM public.project_members
UNION ALL SELECT 'connection_requests', COUNT(*) FROM public.connection_requests
UNION ALL SELECT 'connections', COUNT(*) FROM public.connections
UNION ALL SELECT 'ratings', COUNT(*) FROM public.ratings
UNION ALL SELECT 'teammate_reviews', COUNT(*) FROM public.teammate_reviews
UNION ALL SELECT 'project_reviews', COUNT(*) FROM public.project_reviews
ORDER BY table_name;

-- 2. How many public.project_reviews rows exist (also visible in query 1, repeated
-- standalone so it isn't left implicit).
SELECT COUNT(*) AS project_reviews_row_count FROM public.project_reviews;

-- 3. Projects with the same skill text in both project_skills_have and
-- project_skills_need (the new orbyt.project_skills PK can't represent this).
SELECT h.project_id, h.skill
FROM public.project_skills_have h
JOIN public.project_skills_need n
  ON n.project_id = h.project_id AND n.skill = h.skill
ORDER BY h.project_id, h.skill;

-- 4. (project, rater, rated) triples present in BOTH ratings and teammate_reviews
-- (the new orbyt.ratings UNIQUE constraint can't represent this twice).
SELECT r.project_id, r.from_user_id, r.to_user_id
FROM public.ratings r
JOIN public.teammate_reviews t
  ON t.project_id = r.project_id
 AND t.from_user_id = r.from_user_id
 AND t.to_user_id = r.to_user_id
ORDER BY r.project_id;

-- 5. Row count of the old public.connections table (also visible in query 1,
-- repeated standalone so it isn't left implicit).
SELECT COUNT(*) AS connections_row_count FROM public.connections;

-- 6. public.users rows with empty first_name/last_name, or an email that fails the
-- new ck_users_email_format regex.
SELECT id, first_name, last_name, email,
       (length(btrim(first_name)) = 0) AS empty_first_name,
       (length(btrim(last_name)) = 0) AS empty_last_name,
       (email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') AS bad_email_format
FROM public.users
WHERE length(btrim(first_name)) = 0
   OR length(btrim(last_name)) = 0
   OR email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$';

-- 7. public.projects.project_link values that are not NULL and do not start with
-- http:// or https:// (would fail the new ck_projects_link CHECK).
SELECT id, project_link
FROM public.projects
WHERE project_link IS NOT NULL
  AND project_link !~* '^https?://';
