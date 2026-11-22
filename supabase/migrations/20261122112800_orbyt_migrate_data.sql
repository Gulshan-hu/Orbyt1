-- Orbyt DBMS-course capstone: copy existing data from the live "public" schema into the
-- new "orbyt" schema created by 20261122112700_orbyt_schema.sql.
--
-- PHASE A — NON-DESTRUCTIVE. This migration only reads from "public" and INSERTs into
-- "orbyt". It never UPDATEs, DELETEs, or DROPs anything in "public" — the live app keeps
-- running unmodified against public.* the whole time.
--
-- Known gaps that could NOT be mapped cleanly are called out inline with
-- "-- CANNOT MAP CLEANLY" and are summarized again in the chat reply — read those
-- before applying this in Phase B.
--
-- No BEGIN/COMMIT in this file: scripts/db.mjs wraps whatever .sql file it's given in
-- one transaction ("everything in one transaction" requirement is satisfied by the
-- runner, not this file).

SET LOCAL search_path = orbyt, public;

-- =====================================================================================
-- Disable triggers on orbyt target tables that have them, so the copy doesn't:
--   (1) generate thousands of fake "new_member"/"status_change"/"connection_*"/
--       "new_rating" notifications for historical rows, and
--   (2) have trg_ratings_require_connection reject historical ratings/reviews whose
--       sender/receiver pair doesn't (yet) have a matching *new* orbyt.connections row.
-- FK-enforcement triggers are untouched by DISABLE TRIGGER USER (only user-defined
-- triggers are affected), so referential integrity is still checked normally.
-- =====================================================================================
ALTER TABLE orbyt.projects DISABLE TRIGGER USER;
ALTER TABLE orbyt.ratings DISABLE TRIGGER USER;
ALTER TABLE orbyt.connections DISABLE TRIGGER USER;
ALTER TABLE orbyt.project_members DISABLE TRIGGER USER;

-- =====================================================================================
-- 1. USERS  (public.users.id, a UUID = auth.users.id  ->  orbyt.users.auth_id)
-- auth_id round-trips the old UUID, so no separate id-mapping table is needed for users:
-- any later step can resolve "old UUID -> new integer user_id" via
-- "JOIN orbyt.users u ON u.auth_id = <old uuid column>".
-- =====================================================================================
INSERT INTO orbyt.users (auth_id, first_name, last_name, email, university, major, avatar_url, created_at)
SELECT id, first_name, last_name, email, university, major, avatar_url, created_at
FROM public.users
ON CONFLICT (auth_id) DO NOTHING;

-- =====================================================================================
-- 2. SKILLS  (old schema has NO skills table at all — skill names are free text on
-- user_skills.skill / project_skills_have.skill / project_skills_need.skill).
-- category has no old source, so every migrated skill gets the column default
-- ('General'), same as schema.sql intends for a freshly-seeded skill.
-- =====================================================================================
INSERT INTO orbyt.skills (skill_name)
SELECT DISTINCT skill_text FROM (
    SELECT skill AS skill_text FROM public.user_skills
    UNION
    SELECT skill FROM public.project_skills_have
    UNION
    SELECT skill FROM public.project_skills_need
) all_skill_texts
ON CONFLICT (skill_name) DO NOTHING;

-- =====================================================================================
-- 3. USER_SKILLS
-- =====================================================================================
INSERT INTO orbyt.user_skills (user_id, skill_id)
SELECT u.user_id, s.skill_id
FROM public.user_skills us
JOIN orbyt.users u ON u.auth_id = us.user_id
JOIN orbyt.skills s ON s.skill_name = us.skill
ON CONFLICT (user_id, skill_id) DO NOTHING;

-- =====================================================================================
-- 4. PROJECTS  (name -> title, project_link -> link)
-- Old project ids are UUIDs with no slot to preserve them on the new integer-PK row, so
-- we round-trip them through a throwaway column: add _old_id, bulk insert with it filled
-- in, snapshot the old->new pairing into a temp mapping table, then drop the column.
-- By COMMIT, orbyt.projects has exactly the columns schema.sql defines — nothing extra
-- left behind.
-- =====================================================================================
ALTER TABLE orbyt.projects ADD COLUMN _old_id UUID;

INSERT INTO orbyt.projects (captain_id, title, description, link, status, created_at, updated_at, _old_id)
SELECT u.user_id, p.name, p.description, p.project_link, p.status, p.created_at, p.created_at, p.id
FROM public.projects p
JOIN orbyt.users u ON u.auth_id = p.captain_id;

CREATE TEMP TABLE project_id_map ON COMMIT DROP AS
SELECT _old_id AS old_id, project_id AS new_id FROM orbyt.projects;

ALTER TABLE orbyt.projects DROP COLUMN _old_id;

-- =====================================================================================
-- 5. PROJECT_SKILLS_HAVE / PROJECT_SKILLS_NEED  ->  PROJECT_SKILLS (skill_type)
--
-- CANNOT MAP CLEANLY: project_skills_need.note has no destination column — schema.sql's
-- unified project_skills table only has (project_id, skill_id, skill_type), no note/
-- description field. Any "need" notes in the live data are dropped by this migration.
--
-- CANNOT MAP CLEANLY: the new table's PK is (project_id, skill_id) with no skill_type in
-- the key, so a skill cannot be both "have" and "need" on the same project any more. If
-- the live data has a project where the exact same skill text appears in BOTH
-- project_skills_have and project_skills_need (structurally allowed by the old two-table
-- design), only the "have" row survives below (it's inserted first; the conflicting
-- "need" row is silently skipped by ON CONFLICT DO NOTHING). We have not checked the live
-- data for this overlap — the row-count query at the end of this file will under-count
-- project_skills vs (old "have" count + old "need" count) if it occurs.
-- =====================================================================================
INSERT INTO orbyt.project_skills (project_id, skill_id, skill_type)
SELECT m.new_id, s.skill_id, 'have'
FROM public.project_skills_have h
JOIN project_id_map m ON m.old_id = h.project_id
JOIN orbyt.skills s ON s.skill_name = h.skill
ON CONFLICT (project_id, skill_id) DO NOTHING;

INSERT INTO orbyt.project_skills (project_id, skill_id, skill_type)
SELECT m.new_id, s.skill_id, 'need'
FROM public.project_skills_need n
JOIN project_id_map m ON m.old_id = n.project_id
JOIN orbyt.skills s ON s.skill_name = n.skill
ON CONFLICT (project_id, skill_id) DO NOTHING;

-- =====================================================================================
-- 6. PROJECT_MEMBERS
-- Old table has no member_role column at all; we derive it by comparing the old member's
-- user_id to the old project's captain_id (both old UUIDs, compared directly — no mapping
-- needed for the comparison itself, only for the INSERT target columns).
-- =====================================================================================
INSERT INTO orbyt.project_members (project_id, user_id, member_role, joined_at)
SELECT m.new_id, u.user_id,
       CASE WHEN pm.user_id = p.captain_id THEN 'captain' ELSE 'member' END,
       pm.joined_at
FROM public.project_members pm
JOIN public.projects p ON p.id = pm.project_id
JOIN project_id_map m ON m.old_id = pm.project_id
JOIN orbyt.users u ON u.auth_id = pm.user_id
ON CONFLICT (project_id, user_id) DO NOTHING;

-- =====================================================================================
-- 7. CONNECTION_REQUESTS -> CONNECTIONS
-- Old table has no responded_at column; per instruction, non-pending rows get
-- responded_at = created_at (satisfies both ck_connections_responded and
-- ck_connections_dates). project_id is nullable on both sides, hence the LEFT JOIN.
--
-- NOTE: the OLD public.connections table (a separate pairwise user_a/user_b "friendship"
-- table, distinct from connection_requests) is intentionally NOT read here. Nothing in
-- any of the 10 existing migrations ever inserts into it, and the task maps
-- connection_requests (not connections) to the new schema's connections table.
-- =====================================================================================
INSERT INTO orbyt.connections (sender_id, receiver_id, project_id, message, status, created_at, responded_at)
SELECT su.user_id, ru.user_id, pmap.new_id, cr.message, cr.status, cr.created_at,
       CASE WHEN cr.status <> 'pending' THEN cr.created_at ELSE NULL END
FROM public.connection_requests cr
JOIN orbyt.users su ON su.auth_id = cr.from_user_id
JOIN orbyt.users ru ON ru.auth_id = cr.to_user_id
LEFT JOIN project_id_map pmap ON pmap.old_id = cr.project_id;

-- =====================================================================================
-- 8. RATINGS + TEAMMATE_REVIEWS -> RATINGS
--
-- CANNOT MAP CLEANLY: public.teammate_reviews has no overall_score/overall_stars column
-- at all (only communication/timeliness/technical_skill/teamwork), but
-- orbyt.ratings.overall_stars is NOT NULL. We approximate it as the rounded average of
-- the other four 1-5 scores. This is a judgment call, not a real historical value — flag
-- for review before Phase B if an exact figure matters for the course report.
--
-- CANNOT MAP CLEANLY: orbyt.ratings has UNIQUE (rater_id, rated_user_id, project_id). If
-- the same (project, rater, rated) triple exists in BOTH old ratings and old
-- teammate_reviews (plausible, since teammate_reviews superseded ratings as the live
-- mechanism per the old migrations), only the row from "ratings" is kept below (inserted
-- first); the ON CONFLICT DO NOTHING on the teammate_reviews insert silently drops its
-- duplicate. We have not checked the live data for this overlap.
--
-- timeliness (old) -> punctuality (new): rename only, same 1-5 meaning, no gap.
-- empty comment -> 'No comment', per instruction (both old tables allow '' via
-- NOT NULL DEFAULT '').
-- =====================================================================================
INSERT INTO orbyt.ratings (rater_id, rated_user_id, project_id, overall_stars, communication, punctuality, technical_skill, teamwork, comment, created_at)
SELECT ru.user_id, tu.user_id, pmap.new_id,
       r.overall_score, r.communication, r.timeliness, r.technical_skill, r.teamwork,
       CASE WHEN btrim(r.comment) = '' THEN 'No comment' ELSE r.comment END,
       r.created_at
FROM public.ratings r
JOIN orbyt.users ru ON ru.auth_id = r.from_user_id
JOIN orbyt.users tu ON tu.auth_id = r.to_user_id
JOIN project_id_map pmap ON pmap.old_id = r.project_id;

INSERT INTO orbyt.ratings (rater_id, rated_user_id, project_id, overall_stars, communication, punctuality, technical_skill, teamwork, comment, created_at)
SELECT ru.user_id, tu.user_id, pmap.new_id,
       ROUND((tr.communication + tr.timeliness + tr.technical_skill + tr.teamwork) / 4.0)::SMALLINT,
       tr.communication, tr.timeliness, tr.technical_skill, tr.teamwork,
       CASE WHEN btrim(tr.comment) = '' THEN 'No comment' ELSE tr.comment END,
       tr.created_at
FROM public.teammate_reviews tr
JOIN orbyt.users ru ON ru.auth_id = tr.from_user_id
JOIN orbyt.users tu ON tu.auth_id = tr.to_user_id
JOIN project_id_map pmap ON pmap.old_id = tr.project_id
ON CONFLICT (rater_id, rated_user_id, project_id) DO NOTHING;

-- =====================================================================================
-- 9. PROJECT_REVIEWS  —  NOT MIGRATED, NEEDS YOUR DECISION
--
-- CANNOT MAP CLEANLY (blocking): public.project_reviews has review_text but NO stars/
-- rating column whatsoever, while orbyt.project_reviews.stars is NOT NULL CHECK (1-5).
-- There is no source value to put there, so this migration does NOT copy
-- project_reviews — fabricating a stars value would misrepresent the historical data.
--
-- Pick one before Phase B and tell me which, or write the INSERT yourself:
--   (a) pick a fixed placeholder stars value (e.g. 5, or NULL if we relax the NOT NULL
--       constraint added to this table specifically — a schema deviation from
--       schema.sql),
--   (b) make orbyt.project_reviews.stars nullable (deviates from schema.sql, needs a
--       migration-1 amendment),
--   (c) skip migrating these rows permanently (old review_text history is lost from
--       orbyt; it still exists untouched in public.project_reviews).
-- The row-count comparison at the end of this file will show old project_reviews count
-- vs. 0 in orbyt, making this gap visible every time it's run.
-- =====================================================================================

-- =====================================================================================
-- 10. NOTIFICATIONS — only types that map onto the new CHECK list are copied; the rest
-- are skipped outright, per instruction.
--
--   connect_request_received -> connection_request
--   connect_request_accepted -> connection_accepted
--   project_status_change    -> status_change
--   friend_new_project        SKIPPED — no equivalent concept in the new design
--   project_invite             SKIPPED — no equivalent concept in the new design
--
-- CANNOT MAP CLEANLY: old notifications split a message across title + message (+
-- optional link + metadata jsonb); orbyt.notifications has a single NOT NULL content
-- column. We concatenate title and message; link and metadata have no destination and
-- are dropped. is_read <- old "read" boolean (just a rename, no gap).
-- =====================================================================================
INSERT INTO orbyt.notifications (user_id, type, content, is_read, created_at)
SELECT u.user_id,
       CASE n.type
           WHEN 'connect_request_received' THEN 'connection_request'
           WHEN 'connect_request_accepted' THEN 'connection_accepted'
           WHEN 'project_status_change' THEN 'status_change'
       END,
       n.title || ' — ' || n.message,
       n.read,
       n.created_at
FROM public.notifications n
JOIN orbyt.users u ON u.auth_id = n.user_id
WHERE n.type IN ('connect_request_received', 'connect_request_accepted', 'project_status_change');

-- NOTE: public.friends is intentionally NOT migrated — orbyt.v_friends computes the same
-- relationship live from project_members, per instruction.
-- NOTE: public.email_queue is operational infrastructure, not business data covered by
-- schema.sql, and is intentionally left alone.

-- =====================================================================================
-- Re-enable the triggers we disabled at the top.
-- =====================================================================================
ALTER TABLE orbyt.projects ENABLE TRIGGER USER;
ALTER TABLE orbyt.ratings ENABLE TRIGGER USER;
ALTER TABLE orbyt.connections ENABLE TRIGGER USER;
ALTER TABLE orbyt.project_members ENABLE TRIGGER USER;

-- =====================================================================================
-- Old vs. new row counts — run this after applying to sanity-check the copy.
-- "skills" has no old source table (old_count is NULL by construction).
-- "project_reviews" will show old_count > 0 / new_count = 0 until item 9 above is
-- resolved.
-- =====================================================================================
SELECT 'users' AS table_name,
       (SELECT COUNT(*) FROM public.users) AS old_count,
       (SELECT COUNT(*) FROM orbyt.users) AS new_count
UNION ALL
SELECT 'skills', NULL, (SELECT COUNT(*) FROM orbyt.skills)
UNION ALL
SELECT 'user_skills',
       (SELECT COUNT(*) FROM public.user_skills),
       (SELECT COUNT(*) FROM orbyt.user_skills)
UNION ALL
SELECT 'projects',
       (SELECT COUNT(*) FROM public.projects),
       (SELECT COUNT(*) FROM orbyt.projects)
UNION ALL
SELECT 'project_skills',
       (SELECT COUNT(*) FROM public.project_skills_have) + (SELECT COUNT(*) FROM public.project_skills_need),
       (SELECT COUNT(*) FROM orbyt.project_skills)
UNION ALL
SELECT 'project_members',
       (SELECT COUNT(*) FROM public.project_members),
       (SELECT COUNT(*) FROM orbyt.project_members)
UNION ALL
SELECT 'connections',
       (SELECT COUNT(*) FROM public.connection_requests),
       (SELECT COUNT(*) FROM orbyt.connections)
UNION ALL
SELECT 'ratings',
       (SELECT COUNT(*) FROM public.ratings) + (SELECT COUNT(*) FROM public.teammate_reviews),
       (SELECT COUNT(*) FROM orbyt.ratings)
UNION ALL
SELECT 'project_reviews',
       (SELECT COUNT(*) FROM public.project_reviews),
       (SELECT COUNT(*) FROM orbyt.project_reviews)
UNION ALL
SELECT 'notifications',
       (SELECT COUNT(*) FROM public.notifications
         WHERE type IN ('connect_request_received', 'connect_request_accepted', 'project_status_change')),
       (SELECT COUNT(*) FROM orbyt.notifications)
ORDER BY table_name;
