# Collectibles Vault

Multi-tenant collectibles inventory, market-intelligence, and buy/sell/hold
strategy platform. **Next.js (App Router) + TypeScript** on Vercel, **Supabase**
(Postgres + Storage + Auth + RLS).

This is the **Phase 1 — Foundation** build. See `BUILD_SPEC` context for the
full roadmap (Phase 2 Market Intelligence, Phase 3 Strategy Engine).

## Tenancy (non-negotiable)

Each **vault** is a tenant; data never commingles across tenants.

| Vault | Slug | Prefix | Scope |
|-------|------|--------|-------|
| JP's Private Vault | `personal` | `JP-` | Full, private |
| Alteca Home Builders Vault | `alteca` | `ALC-` | Joint (JP + Mike), strict P&L separation |

Isolation is enforced by **Postgres Row-Level Security** keyed on
`vault_members` membership — not by application code alone. Every domain row
carries a `vault_id`, and every query is scoped through RLS.

## Hard rules encoded in the schema

- **Append, never overwrite** — every item write mirrors to `item_versions` (trigger).
- **`photo_url` is `NOT NULL`** — no-image intake stores a placeholder + `image_status='NEEDED'`.
- **Unknown quantity → `TBD`**; **unknown value → `Est. Needed`** (never guessed).
- **Currency source-of-truth** — original amount + currency + dated FX rate kept; USD is derived.
- **Active listings are not comps** — `comps` requires `sold_price` + `sold_date`.
- **Don't fabricate** — seed data is scaffolded with gaps flagged.

## Setup

1. **Install**
   ```bash
   cd collectibles-vault
   npm install
   ```

2. **Create a Supabase project**, then copy env:
   ```bash
   cp .env.example .env.local   # fill in URL + anon key + service role key
   ```

3. **Apply the database** (Supabase SQL editor or `psql`), in order:
   ```
   supabase/schema.sql      # tables, enums, triggers, RLS, bootstraps both vaults
   supabase/storage.sql     # item-images bucket + policies
   supabase/seed.sql        # scaffold PERSONAL vault (optional)
   ```

4. **Run the app**, sign in once with your email (magic link), then grant
   yourself access (RLS denies until you're a member):
   ```bash
   npm run dev
   # after first sign-in, run supabase/membership.sql with the service role
   ```

## Routes

- `/` → redirects to your first vault's inventory
- `/login` → magic-link sign-in
- `/<vault>/inventory` → list (scoped to the vault via RLS)
- `/<vault>/inventory/new` → create (versioned, image upload)
- `/<vault>/inventory/<itemId>` → detail + version history + strategy signal + sold comps
- `/<vault>/inventory/<itemId>/edit` → edit (saves a **new version**)
- `/api/<vault>/export?format=csv|json|md` → export

## Project layout

```
supabase/
  schema.sql        # source-of-truth migration (RLS, triggers, enums)
  storage.sql       # item-images bucket
  seed.sql          # scaffolded PERSONAL inventory
  membership.sql    # grant users vault access
src/
  lib/              # supabase clients, types, vault resolution, export, storage, strategy, format
  components/       # ItemForm, ImageUpload, badges
  app/
    [vaultSlug]/    # tenant-scoped shell, inventory CRUD
    api/[vaultSlug]/export/   # CSV/JSON/Markdown export
    auth/callback/  # magic-link exchange
  middleware.ts     # refreshes Supabase auth session
```

## What's next (not in Phase 1)

- **Phase 2:** scheduled comp pulls (Vercel Cron), price-history timelines, anomaly detection, benchmarking vs. cost basis.
- **Phase 3:** expand `lib/strategy.ts` rules; ML scoring. Every recommendation already surfaces its backing data.
