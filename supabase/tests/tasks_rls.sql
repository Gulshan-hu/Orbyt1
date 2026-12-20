-- RLS verification for tasks / task_activity (supabase/migrations/20261210120000_add_tasks.sql).
--
-- Self-contained: creates its own throwaway auth.users -> orbyt.users/projects/tasks
-- fixtures, runs every check as `authenticated` with a specific request.jwt.claims
-- (exactly like a real end-user session) via DO blocks that RAISE NOTICE a
-- 'CHECK n PASS/FAIL: ...' line, and ROLLBACKs everything at the end so nothing here
-- is ever persisted, pass or fail.
--
-- Run with: node scripts/db.mjs supabase/tests/tasks_rls.sql
-- (the explicit ROLLBACK below makes --rollback redundant, but it's harmless to add.)
--
-- CAVEAT: the auth.users INSERT below uses the common GoTrue columns; if this
-- project's actual auth.users schema requires additional NOT NULL columns, that one
-- statement may need adjusting before this runs cleanly.
--
-- Fixture roles: "member" (aaaa...) is the project's captain/creator and owns the
-- test task; "member2" (cccc...) is a second, ordinary project member used as an
-- assignee; "outsider" (bbbb...) is never added to the project.

BEGIN;
SET LOCAL search_path = orbyt, public;

-- ---- Fixtures --------------------------------------------------------------------
INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES
    ('00000000-0000-0000-0000-000000000000',
     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'authenticated', 'authenticated',
     'tasks-rls-member@test.local', '', now(), '{}',
     '{"first_name":"Member","last_name":"Test"}', now(), now()),
    ('00000000-0000-0000-0000-000000000000',
     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'authenticated', 'authenticated',
     'tasks-rls-outsider@test.local', '', now(), '{}',
     '{"first_name":"Outsider","last_name":"Test"}', now(), now()),
    ('00000000-0000-0000-0000-000000000000',
     'cccccccc-cccc-cccc-cccc-cccccccccccc', 'authenticated', 'authenticated',
     'tasks-rls-member2@test.local', '', now(), '{}',
     '{"first_name":"MemberTwo","last_name":"Test"}', now(), now());
-- on_auth_user_created_orbyt fires here and creates the matching orbyt.users rows.

INSERT INTO projects (captain_id, title, description, status)
SELECT user_id, 'RLS test project', 'fixture', 'in_progress'
FROM users WHERE email = 'tasks-rls-member@test.local';
-- trg_projects_add_captain fires here and adds the member to project_members.

INSERT INTO project_members (project_id, user_id, member_role)
SELECT p.project_id, u.user_id, 'member'
FROM projects p, users u
WHERE p.title = 'RLS test project' AND u.email = 'tasks-rls-member2@test.local';

INSERT INTO tasks (project_id, title, status, priority, created_by, position)
SELECT p.project_id, 'RLS test task', 'todo', 'medium', u.user_id, 1000
FROM projects p, users u
WHERE p.title = 'RLS test project' AND u.email = 'tasks-rls-member@test.local';

-- ---- 1. Member sees and can update their own project's task -----------------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

DO $$
DECLARE
    v_count INT;
BEGIN
    SELECT count(*) INTO v_count FROM tasks WHERE title = 'RLS test task';
    IF v_count <> 1 THEN
        RAISE NOTICE 'CHECK 1 FAIL: member should see exactly 1 row, saw %', v_count;
        RETURN;
    END IF;

    UPDATE tasks SET status = 'in_progress' WHERE title = 'RLS test task';
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count = 1 THEN
        RAISE NOTICE 'CHECK 1 PASS: member sees the task (1 row) and updated 1 row';
    ELSE
        RAISE NOTICE 'CHECK 1 FAIL: member update affected % rows, expected 1', v_count;
    END IF;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 2. Non-member sees 0 rows for that project's task -----------------------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

DO $$
DECLARE
    v_count INT;
BEGIN
    SELECT count(*) INTO v_count FROM tasks WHERE title = 'RLS test task';
    IF v_count = 0 THEN
        RAISE NOTICE 'CHECK 2 PASS: outsider sees 0 rows';
    ELSE
        RAISE NOTICE 'CHECK 2 FAIL: outsider saw % rows, expected 0', v_count;
    END IF;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 3. Non-member's INSERT into that project's tasks is rejected -----------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

DO $$
BEGIN
    INSERT INTO tasks (project_id, title, status, priority, created_by, position)
    SELECT p.project_id, 'outsider inject', 'todo', 'medium', u.user_id, 2000
    FROM projects p, users u
    WHERE p.title = 'RLS test project' AND u.email = 'tasks-rls-outsider@test.local';
    RAISE NOTICE 'CHECK 3 FAIL: outsider insert should have been rejected';
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE NOTICE 'CHECK 3 PASS: outsider insert rejected (%)', SQLERRM;
    WHEN OTHERS THEN
        RAISE NOTICE 'CHECK 3 FAIL: unexpected error % (%)', SQLSTATE, SQLERRM;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 4. Assigning the task to a non-member is rejected (composite FK) -------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

DO $$
BEGIN
    UPDATE tasks SET assignee_id = (
        SELECT user_id FROM users WHERE email = 'tasks-rls-outsider@test.local'
    )
    WHERE title = 'RLS test task';
    RAISE NOTICE 'CHECK 4 FAIL: assigning a non-member should have been rejected';
EXCEPTION
    WHEN foreign_key_violation THEN
        RAISE NOTICE 'CHECK 4 PASS: assigning a non-member rejected (%)', SQLERRM;
    WHEN OTHERS THEN
        RAISE NOTICE 'CHECK 4 FAIL: unexpected error % (%)', SQLSTATE, SQLERRM;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 5. Direct INSERT into task_activity is rejected (trigger-only writer) --------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

DO $$
BEGIN
    INSERT INTO task_activity (project_id, task_id, task_title, actor_id, action)
    SELECT t.project_id, t.task_id, t.title, u.user_id, 'created'
    FROM tasks t, users u
    WHERE t.title = 'RLS test task' AND u.email = 'tasks-rls-member@test.local';
    RAISE NOTICE 'CHECK 5 FAIL: direct task_activity insert should have been rejected';
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE NOTICE 'CHECK 5 PASS: direct task_activity insert rejected (%)', SQLERRM;
    WHEN OTHERS THEN
        RAISE NOTICE 'CHECK 5 FAIL: unexpected error % (%)', SQLSTATE, SQLERRM;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 6. Assigning a fellow member notifies them exactly once ----------------------
-- 6a: member assigns member2.
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

UPDATE tasks SET assignee_id = (
    SELECT user_id FROM users WHERE email = 'tasks-rls-member2@test.local'
)
WHERE title = 'RLS test task';

RESET ROLE;
RESET request.jwt.claims;

-- Notification ownership is read as this (elevated) connection, not as member2's own
-- session, since notifications_select_owner would otherwise hide it from anyone else.
DO $$
DECLARE
    v_count INT;
BEGIN
    SELECT count(*) INTO v_count FROM notifications
    WHERE user_id = (SELECT user_id FROM users WHERE email = 'tasks-rls-member2@test.local')
      AND type = 'task_assigned';
    IF v_count = 1 THEN
        RAISE NOTICE 'CHECK 6a PASS: assignee received exactly 1 notification';
    ELSE
        RAISE NOTICE 'CHECK 6a FAIL: assignee has % task_assigned notifications, expected 1', v_count;
    END IF;
END $$;

-- 6b: re-assigning the same person must not duplicate the notification.
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

UPDATE tasks SET assignee_id = (
    SELECT user_id FROM users WHERE email = 'tasks-rls-member2@test.local'
)
WHERE title = 'RLS test task';

RESET ROLE;
RESET request.jwt.claims;

DO $$
DECLARE
    v_count INT;
BEGIN
    SELECT count(*) INTO v_count FROM notifications
    WHERE user_id = (SELECT user_id FROM users WHERE email = 'tasks-rls-member2@test.local')
      AND type = 'task_assigned';
    IF v_count = 1 THEN
        RAISE NOTICE 'CHECK 6b PASS: re-assigning the same person did not duplicate the notification';
    ELSE
        RAISE NOTICE 'CHECK 6b FAIL: assignee now has % task_assigned notifications, expected 1', v_count;
    END IF;
END $$;

-- ---- 7. completed_at follows status into/out of 'done' ----------------------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

DO $$
DECLARE
    v_completed TIMESTAMPTZ;
BEGIN
    UPDATE tasks SET status = 'done' WHERE title = 'RLS test task';
    SELECT completed_at INTO v_completed FROM tasks WHERE title = 'RLS test task';
    IF v_completed IS NOT NULL THEN
        RAISE NOTICE 'CHECK 7a PASS: completed_at was set when status became done';
    ELSE
        RAISE NOTICE 'CHECK 7a FAIL: completed_at is NULL after status became done';
    END IF;

    UPDATE tasks SET status = 'in_progress' WHERE title = 'RLS test task';
    SELECT completed_at INTO v_completed FROM tasks WHERE title = 'RLS test task';
    IF v_completed IS NULL THEN
        RAISE NOTICE 'CHECK 7b PASS: completed_at was cleared when status left done';
    ELSE
        RAISE NOTICE 'CHECK 7b FAIL: completed_at still set (%) after leaving done', v_completed;
    END IF;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 10. task_activity visibility: outsider sees nothing, member sees the trail ---
-- (Run before check 9/8 below, which remove the member/project these rows describe.)
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

DO $$
DECLARE
    v_count INT;
BEGIN
    SELECT count(*) INTO v_count FROM task_activity WHERE task_title = 'RLS test task';
    IF v_count = 0 THEN
        RAISE NOTICE 'CHECK 10a PASS: outsider sees 0 task_activity rows';
    ELSE
        RAISE NOTICE 'CHECK 10a FAIL: outsider saw % task_activity rows, expected 0', v_count;
    END IF;
END $$;

RESET ROLE;
RESET request.jwt.claims;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

DO $$
DECLARE
    v_created INT;
    v_status_changed INT;
BEGIN
    SELECT count(*) INTO v_created FROM task_activity
    WHERE task_title = 'RLS test task' AND action = 'created';
    SELECT count(*) INTO v_status_changed FROM task_activity
    WHERE task_title = 'RLS test task' AND action = 'status_changed';

    IF v_created >= 1 AND v_status_changed >= 1 THEN
        RAISE NOTICE 'CHECK 10b PASS: member sees created (%) and status_changed (%) rows', v_created, v_status_changed;
    ELSE
        RAISE NOTICE 'CHECK 10b FAIL: member sees created=% status_changed=%, expected both >= 1', v_created, v_status_changed;
    END IF;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 9. Removing the assignee from the project is not blocked and clears assignee_id
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims TO '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

DO $$
DECLARE
    v_assignee INT;
BEGIN
    DELETE FROM project_members
    WHERE project_id = (SELECT project_id FROM projects WHERE title = 'RLS test project')
      AND user_id = (SELECT user_id FROM users WHERE email = 'tasks-rls-member2@test.local');

    SELECT assignee_id INTO v_assignee FROM tasks WHERE title = 'RLS test task';
    IF v_assignee IS NULL THEN
        RAISE NOTICE 'CHECK 9 PASS: removing the assignee from the project was not blocked and cleared assignee_id';
    ELSE
        RAISE NOTICE 'CHECK 9 FAIL: assignee_id is still % after removing that member', v_assignee;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'CHECK 9 FAIL: removing the member raised % (%)', SQLSTATE, SQLERRM;
END $$;

RESET ROLE;
RESET request.jwt.claims;

-- ---- 8. Deleting a project that still has tasks does not error --------------------
-- Run as the elevated fixture connection (same role that owns these tables), since
-- this exercises the FK cascade chain itself, not an RLS-restricted end-user action.
DO $$
BEGIN
    DELETE FROM projects WHERE title = 'RLS test project';
    RAISE NOTICE 'CHECK 8 PASS: deleting a project with tasks did not error';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'CHECK 8 FAIL: deleting the project raised % (%)', SQLSTATE, SQLERRM;
END $$;

ROLLBACK;
