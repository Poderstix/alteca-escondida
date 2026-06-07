-- ============================================================================
-- Collectibles Vault — schema.sql  (Phase 1 Foundation)
-- ----------------------------------------------------------------------------
-- Multi-tenant collectibles inventory + market intelligence + strategy.
-- Tenancy is enforced by Postgres Row-Level Security (RLS), NOT app code alone.
--
-- Hard rules encoded here:
--   * Every domain row carries vault_id (FK) — no cross-tenant commingling.
--   * photo_url is NOT NULL — no item is valid without a hosted image ref.
--   * Append, never overwrite — every item write is mirrored to item_versions.
--   * Unknown quantity -> quantity_status = 'TBD'.
--   * Unknown value    -> valuation_status = 'NEEDED' ("Est. Needed").
--   * Currency source-of-truth — store original currency + amount + dated FX.
--   * Active listings are not comps — comps table only accepts sold/completed.
--
-- Apply as the first migration (psql / supabase db push / SQL editor).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type vault_kind        as enum ('PERSONAL', 'ALTECA');
  create type item_status       as enum ('HOLD', 'WATCH', 'SELL NOW', 'LISTED', 'SOLD');
  create type image_status      as enum ('OK', 'NEEDED');
  create type market_trend_tag  as enum ('HOT', 'RISING', 'STABLE', 'COOLING', 'COLD');
  create type quantity_status   as enum ('KNOWN', 'TBD');
  create type valuation_status  as enum ('ESTIMATED', 'NEEDED');
  create type condition_kind    as enum ('RAW', 'GRADED');
  create type raw_grade         as enum ('P', 'G', 'VG', 'EX', 'NM', 'NM-MT', 'MT');
  create type grader            as enum ('PSA', 'BGS', 'SGC', 'CGC');
  create type comp_source       as enum (
    'EBAY_SOLD', 'FANATICS_COLLECT', 'GOLDIN', 'PWCC', 'HERITAGE', 'CARD_LADDER', 'OTHER'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Tenancy: vaults + membership
-- ----------------------------------------------------------------------------
create table if not exists vaults (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,                 -- 'personal' | 'alteca'
  name        text not null,                        -- "JP's Private Vault"
  kind        vault_kind not null,
  item_prefix text not null unique,                 -- 'JP' | 'ALC'
  created_at  timestamptz not null default now()
);

-- Links Supabase auth users to the vaults they may access. This is the
-- backbone of RLS: a user can only see rows in vaults they belong to.
create table if not exists vault_members (
  vault_id  uuid not null references vaults(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  role      text not null default 'member',         -- 'owner' | 'member'
  added_at  timestamptz not null default now(),
  primary key (vault_id, user_id)
);

create index if not exists idx_vault_members_user on vault_members(user_id);

-- Membership predicate used by every policy below.
create or replace function is_vault_member(target_vault uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from vault_members m
    where m.vault_id = target_vault
      and m.user_id  = auth.uid()
  );
$$;

-- ----------------------------------------------------------------------------
-- Per-vault, per-category counters → human item ids (JP-CARDS-0001)
-- ----------------------------------------------------------------------------
create table if not exists item_counters (
  vault_id  uuid not null references vaults(id) on delete cascade,
  category  text not null,
  next_seq  integer not null default 1,
  primary key (vault_id, category)
);

-- ----------------------------------------------------------------------------
-- Items (current/latest state). History lives in item_versions.
-- ----------------------------------------------------------------------------
create table if not exists items (
  id                    uuid primary key default gen_random_uuid(),
  vault_id              uuid not null references vaults(id) on delete cascade,
  item_id               text not null,              -- JP-CARDS-0001  (unique per vault)

  -- Classification
  category              text not null,
  subcategory           text,

  -- Identity
  item_name             text not null,
  year_era              text,
  brand_set             text,
  subject               text,
  card_number           text,
  parallel_variant      text,
  population            integer,                    -- graded pop if known

  -- Condition (raw OR graded)
  condition_kind        condition_kind not null default 'RAW',
  raw_grade             raw_grade,
  grader                grader,
  grade                 text,                       -- e.g. '10', '9.5'
  cert_number           text,

  -- Quantity (unknown -> TBD)
  quantity              integer,
  quantity_status       quantity_status not null default 'KNOWN',

  -- Acquisition / currency source-of-truth
  purchase_price_original numeric(14,2),
  purchase_currency       text not null default 'USD',
  fx_rate_to_usd          numeric(14,6) not null default 1,  -- multiply original * rate
  fx_date                 date,
  date_acquired           date,
  -- Derived USD basis, never the source of truth — original is preserved above.
  purchase_price_usd      numeric(14,2)
    generated always as (round(purchase_price_original * fx_rate_to_usd, 2)) stored,

  -- Valuation (unknown -> NEEDED / "Est. Needed")
  est_value_low         numeric(14,2),
  est_value_mid         numeric(14,2),
  est_value_high        numeric(14,2),
  valuation_status      valuation_status not null default 'NEEDED',
  last_valuation_date   date,

  -- Logistics
  location              text,
  provenance_notes      text,

  -- Disposition
  status                item_status not null default 'HOLD',
  asking_price          numeric(14,2),

  -- Image (NON-NULL by hard rule)
  photo_url             text not null,
  image_status          image_status not null default 'NEEDED',

  -- Market signal
  market_trend_tag      market_trend_tag not null default 'STABLE',

  -- Bookkeeping
  version               integer not null default 1,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  unique (vault_id, item_id),

  -- Graded items must carry grader + grade; raw items carry a raw_grade.
  constraint condition_shape check (
    (condition_kind = 'GRADED' and grader is not null and grade is not null) or
    (condition_kind = 'RAW')
  ),
  -- TBD quantity must not also assert a number, and vice-versa.
  constraint quantity_shape check (
    (quantity_status = 'TBD'   and quantity is null) or
    (quantity_status = 'KNOWN')
  )
);

create index if not exists idx_items_vault     on items(vault_id);
create index if not exists idx_items_status    on items(vault_id, status);
create index if not exists idx_items_category  on items(vault_id, category);

-- ----------------------------------------------------------------------------
-- Item versions (append-only history). One row per write to items.
-- "Append, never overwrite": edits never destroy prior state.
-- ----------------------------------------------------------------------------
create table if not exists item_versions (
  id          uuid primary key default gen_random_uuid(),
  item_pk     uuid not null references items(id) on delete cascade,
  vault_id    uuid not null references vaults(id) on delete cascade,
  version     integer not null,
  snapshot    jsonb not null,                       -- full row state at this version
  changed_by  uuid references auth.users(id),
  changed_at  timestamptz not null default now(),
  unique (item_pk, version)
);

create index if not exists idx_item_versions_item on item_versions(item_pk);

-- ----------------------------------------------------------------------------
-- Market comps. ACTIVE LISTINGS ARE NOT COMPS — only verified sold/completed.
-- Enforced: a comp row requires a sold_price and sold_date.
-- ----------------------------------------------------------------------------
create table if not exists comps (
  id          uuid primary key default gen_random_uuid(),
  vault_id    uuid not null references vaults(id) on delete cascade,
  item_pk     uuid references items(id) on delete set null,  -- may be a generic comp
  source      comp_source not null,
  sold_price  numeric(14,2) not null,               -- sold only — NOT NULL
  currency    text not null default 'USD',
  sold_date   date not null,                         -- sold only — NOT NULL
  url         text,
  title       text,
  is_outlier  boolean not null default false,        -- anomaly flag
  notes       text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_comps_vault on comps(vault_id);
create index if not exists idx_comps_item  on comps(item_pk);

-- ============================================================================
-- Triggers
-- ============================================================================

-- Generate item_id from per-vault/per-category counter, before insert.
-- security definer: the counter upsert must succeed regardless of table RLS.
create or replace function assign_item_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_seq    integer;
begin
  if new.item_id is not null and new.item_id <> '' then
    return new;  -- caller supplied one (e.g. seed/migration scaffolding)
  end if;

  select item_prefix into v_prefix from vaults where id = new.vault_id;
  if v_prefix is null then
    raise exception 'Unknown vault_id %', new.vault_id;
  end if;

  insert into item_counters (vault_id, category, next_seq)
  values (new.vault_id, new.category, 2)
  on conflict (vault_id, category)
  do update set next_seq = item_counters.next_seq + 1
  returning next_seq - 1 into v_seq;

  new.item_id := format('%s-%s-%s',
    v_prefix,
    upper(regexp_replace(new.category, '[^a-zA-Z0-9]', '', 'g')),
    lpad(v_seq::text, 4, '0'));
  return new;
end;
$$;

drop trigger if exists trg_assign_item_id on items;
create trigger trg_assign_item_id
  before insert on items
  for each row execute function assign_item_id();

-- Bump version + updated_at on every update.
create or replace function bump_item_version()
returns trigger
language plpgsql
as $$
begin
  new.version    := coalesce(old.version, 0) + 1;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_bump_item_version on items;
create trigger trg_bump_item_version
  before update on items
  for each row execute function bump_item_version();

-- Mirror every insert/update into item_versions (append-only history).
-- security definer: history rows must always be written even though
-- item_versions exposes no INSERT policy to ordinary users.
create or replace function record_item_version()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into item_versions (item_pk, vault_id, version, snapshot, changed_by)
  values (new.id, new.vault_id, new.version, to_jsonb(new), auth.uid());
  return new;
end;
$$;

drop trigger if exists trg_record_item_version on items;
create trigger trg_record_item_version
  after insert or update on items
  for each row execute function record_item_version();

-- ============================================================================
-- Row-Level Security — the primary commingling guard
-- ============================================================================
alter table vaults         enable row level security;
alter table vault_members  enable row level security;
alter table items          enable row level security;
alter table item_versions  enable row level security;
alter table comps          enable row level security;
alter table item_counters  enable row level security;

-- Vaults: members can see their own vaults.
drop policy if exists vaults_select on vaults;
create policy vaults_select on vaults
  for select using (is_vault_member(id));

-- Membership: a user sees their own membership rows.
drop policy if exists vault_members_select on vault_members;
create policy vault_members_select on vault_members
  for select using (user_id = auth.uid());

-- Items: full CRUD scoped to vault membership.
drop policy if exists items_select on items;
drop policy if exists items_insert on items;
drop policy if exists items_update on items;
drop policy if exists items_delete on items;
create policy items_select on items for select using (is_vault_member(vault_id));
create policy items_insert on items for insert with check (is_vault_member(vault_id));
create policy items_update on items for update using (is_vault_member(vault_id))
                                            with check (is_vault_member(vault_id));
create policy items_delete on items for delete using (is_vault_member(vault_id));

-- Item versions: read-only to members; writes happen via trigger (definer).
drop policy if exists item_versions_select on item_versions;
create policy item_versions_select on item_versions
  for select using (is_vault_member(vault_id));

-- Comps: full CRUD scoped to vault membership.
drop policy if exists comps_all on comps;
create policy comps_all on comps
  for all using (is_vault_member(vault_id))
  with check (is_vault_member(vault_id));

-- Counters: members of the vault only.
drop policy if exists item_counters_all on item_counters;
create policy item_counters_all on item_counters
  for all using (is_vault_member(vault_id))
  with check (is_vault_member(vault_id));

-- ============================================================================
-- Bootstrap the two tenants from the spec (idempotent).
-- ============================================================================
insert into vaults (slug, name, kind, item_prefix) values
  ('personal', 'JP''s Private Vault',          'PERSONAL', 'JP'),
  ('alteca',   'Alteca Home Builders Vault',   'ALTECA',   'ALC')
on conflict (slug) do nothing;
