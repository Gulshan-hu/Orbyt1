-- Phase A, step 1: READ-ONLY checks against the live "public" schema.
-- No INSERT/UPDATE/DELETE/DDL anywhere in this file — only SELECTs.
-- Run with: node scripts/db.mjs scripts/checks/phase_a_readonly_checks.sql

-- 1. Row counts of every old public table.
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
UNION ALL SELECT 'notifications', COUNT(*) FROM public.notifications
UNION ALL SELECT 'friends', COUNT(*) FROM public.friends
UNION ALL SELECT 'email_queue', COUNT(*) FROM public.email_queue
ORDER BY table_name;
-- (this single query also answers "how many project_reviews rows exist" and
-- "row count of the old public.connections table" — see the matching rows above)

-- 2. Projects with the same skill text in both project_skills_have and
-- project_skills_need (the new orbyt.project_skills PK can't represent this).
SELECT h.project_id, h.skill
FROM public.project_skills_have h
JOIN public.project_skills_need n
  ON n.project_id = h.project_id AND n.skill = h.skill
ORDER BY h.project_id, h.skill;

-- 3. (project, rater, rated) triples present in BOTH ratings and teammate_reviews
-- (the new orbyt.ratings UNIQUE constraint can't represent this twice).
SELECT r.project_id, r.from_user_id, r.to_user_id
FROM public.ratings r
JOIN public.teammate_reviews t
  ON t.project_id = r.project_id
 AND t.from_user_id = r.from_user_id
 AND t.to_user_id = r.to_user_id
ORDER BY r.project_id;

-- 4. public.users rows with empty first_name/last_name, or an email that fails the
-- new ck_users_email_format regex.
SELECT id, first_name, last_name, email,
       (length(btrim(first_name)) = 0) AS empty_first_name,
       (length(btrim(last_name)) = 0) AS empty_last_name,
       (email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') AS bad_email_format
FROM public.users
WHERE length(btrim(first_name)) = 0
   OR length(btrim(last_name)) = 0
   OR email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$';

-- 5. public.projects.project_link values that would fail the new ck_projects_link
-- CHECK (must start with http:// or https://).
SELECT id, project_link
FROM public.projects
WHERE project_link IS NOT NULL
  AND project_link !~* '^https?://';
