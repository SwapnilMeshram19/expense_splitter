-- Keep ONE invite code working for 90 days, for Google Play's reviewers (normal codes: 7 days).
-- See docs/play-store.md, "App access". Safe to run again: it restarts the 90 days.
--
-- 1. In the app, create a group "Review demo" with made-up people, and an invite code for it.
-- 2. Dashboard → SQL Editor: put that code in place of ABCD-EFGH below, then Run.
--    One row = done. No rows = wrong code, or it was switched off ("revoked").
-- 3. After approval: the group's Invite screen → "Stop all invite links".
--
-- Anyone with the code can join that group, so never use one that holds real data.

update public.invites
set expires_at = now() + interval '90 days',
    max_uses = 100
where code_hash = private.invite_code_hash(private.normalize_invite_code('ABCD-EFGH'))
  and revoked_at is null
returning
  (select g.name from public.groups g where g.id = group_id) as group_name,
  expires_at,
  use_count,
  max_uses;
