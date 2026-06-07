-- ============================================================================
-- membership.sql — grant a user access to vaults.
-- ----------------------------------------------------------------------------
-- RLS denies everything until a user is a vault_member. After a user signs in
-- once (so they exist in auth.users), run this with the service role to grant
-- access. Replace the email with the real account.
--
-- JP gets BOTH vaults (PERSONAL + ALTECA). Mike (when added) gets ALTECA only.
-- ============================================================================

-- Grant JP access to every vault.
insert into vault_members (vault_id, user_id, role)
select v.id, u.id, 'owner'
from vaults v
cross join auth.users u
where u.email = 'jason@toptenwholesale.com'
on conflict (vault_id, user_id) do nothing;

-- Example: grant Mike ALTECA only (uncomment + set email when onboarding).
-- insert into vault_members (vault_id, user_id, role)
-- select v.id, u.id, 'member'
-- from vaults v
-- join auth.users u on u.email = 'mike@example.com'
-- where v.slug = 'alteca'
-- on conflict (vault_id, user_id) do nothing;
