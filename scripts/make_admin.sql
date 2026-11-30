-- Promotes one user to admin in orbyt.users. NOT run automatically - the user
-- registers on the live site first (so their orbyt.users row exists via
-- on_auth_user_created_orbyt), then this is run manually:
--   node scripts/db.mjs scripts/make_admin.sql
--
-- This connects as the raw "postgres" role via DATABASE_URL, with no Supabase JWT
-- attached - auth.uid() is NULL in that context, so orbyt.is_admin() would evaluate
-- false and trg_users_guard_privileged_columns would reject this very UPDATE (it
-- exists specifically to stop a logged-in end user from self-promoting). Bootstrap
-- problem: disable the trigger for just this one statement, then re-enable it
-- immediately - its protection for real end-user sessions is unaffected.

SET LOCAL search_path = orbyt, public;

ALTER TABLE users DISABLE TRIGGER trg_users_guard_privileged_columns;

UPDATE users
SET role = 'admin'
WHERE email = 'xalilovagulsen2006@gmail.com'
RETURNING user_id, email, role;

ALTER TABLE users ENABLE TRIGGER trg_users_guard_privileged_columns;
