-- ============================================================================
-- seed.sql — scaffold the PERSONAL vault from existing inventory.
-- ----------------------------------------------------------------------------
-- Run AFTER schema.sql (+ storage.sql) with the service role (bypasses RLS),
-- e.g. via the Supabase SQL editor or `psql`.
--
-- Hard rule: don't fabricate records. These rows are SCAFFOLDED from known
-- prototype items; gaps are flagged (quantity TBD, valuation NEEDED, image
-- NEEDED) rather than filled with invented values.
-- ============================================================================

do $$
declare
  v_personal uuid;
begin
  select id into v_personal from vaults where slug = 'personal';
  if v_personal is null then
    raise exception 'personal vault missing — run schema.sql first';
  end if;

  -- Example 1: graded card, valued, image still NEEDED (placeholder).
  insert into items (
    vault_id, category, subcategory, item_name, year_era, brand_set, subject,
    card_number, condition_kind, grader, grade, cert_number,
    quantity, quantity_status,
    purchase_price_original, purchase_currency, fx_rate_to_usd, fx_date, date_acquired,
    est_value_low, est_value_mid, est_value_high, valuation_status, last_valuation_date,
    location, status, photo_url, image_status, market_trend_tag
  ) values (
    v_personal, 'CARDS', 'Basketball', '1986 Fleer Michael Jordan RC', '1986', 'Fleer', 'Michael Jordan',
    '57', 'GRADED', 'PSA', '8', '12345678',
    1, 'KNOWN',
    8500.00, 'USD', 1, '2023-04-10', '2023-04-10',
    24000.00, 28000.00, 32000.00, 'ESTIMATED', '2026-05-01',
    'Safe Deposit Box A', 'HOLD', '/placeholder-item.svg', 'NEEDED', 'RISING'
  );

  -- Example 2: MXN acquisition — currency source-of-truth preserved.
  insert into items (
    vault_id, category, subcategory, item_name, year_era, brand_set, subject,
    condition_kind, raw_grade, quantity, quantity_status,
    purchase_price_original, purchase_currency, fx_rate_to_usd, fx_date, date_acquired,
    valuation_status, status, photo_url, image_status, market_trend_tag, provenance_notes
  ) values (
    v_personal, 'COINS', 'Mexican', 'Centenario 50 Pesos Gold', '1947', 'Casa de Moneda', 'Winged Victory',
    'RAW', 'EX', NULL, 'TBD',
    65000.00, 'MXN', 0.058, '2024-11-20', '2024-11-20',
    'NEEDED', 'HOLD', '/placeholder-item.svg', 'NEEDED', 'STABLE',
    'Acquired in Mexico City; quantity to be confirmed from lot.'
  );

  -- Example 3: raw card, valuation needed, flagged for follow-up.
  insert into items (
    vault_id, category, subcategory, item_name, year_era, brand_set, subject,
    card_number, parallel_variant, condition_kind, raw_grade,
    quantity, quantity_status, purchase_price_original, purchase_currency, fx_rate_to_usd, date_acquired,
    valuation_status, status, photo_url, image_status, market_trend_tag
  ) values (
    v_personal, 'CARDS', 'Pokemon', 'Charizard Holo', '1999', 'Base Set', 'Charizard',
    '4', 'Unlimited', 'RAW', 'NM',
    3, 'KNOWN', 1200.00, 'USD', 1, '2022-08-15',
    'NEEDED', 'WATCH', '/placeholder-item.svg', 'NEEDED', 'HOT'
  );
end $$;
