-- Phase B, step 3e: structural verification beyond what validation.sql checks -
-- RLS-enabled status per table, and the auth.users trigger's existence (trigger_schema
-- for a trigger is the schema of the TABLE it's on, so on_auth_user_created_orbyt
-- shows under "auth", not "orbyt", and never appears in a trigger_schema='orbyt'
-- query). Read-only, run with --rollback:
--   node scripts/db.mjs scripts/checks/phase_b_verify_schema.sql --rollback

-- RLS-enabled flag for every table in orbyt.
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'orbyt' AND c.relkind = 'r'
ORDER BY c.relname;

-- on_auth_user_created_orbyt trigger on auth.users.
SELECT event_object_schema AS table_schema, event_object_table AS table_name, trigger_name
FROM information_schema.triggers
WHERE event_object_schema = 'auth'
  AND event_object_table = 'users'
  AND trigger_name = 'on_auth_user_created_orbyt';

-- The pre-existing public trigger, confirmed still present/untouched.
SELECT event_object_schema AS table_schema, event_object_table AS table_name, trigger_name
FROM information_schema.triggers
WHERE event_object_schema = 'auth'
  AND event_object_table = 'users'
ORDER BY trigger_name;
