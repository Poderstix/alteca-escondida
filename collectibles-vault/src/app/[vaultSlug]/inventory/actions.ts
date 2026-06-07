'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PLACEHOLDER_PHOTO_URL } from '@/lib/format';
import type { ItemInput } from '@/lib/types';

// Parse the shared item form into a typed, rule-compliant payload.
function parseForm(form: FormData): ItemInput {
  const s = (k: string) => {
    const v = form.get(k);
    return v === null || v === '' ? null : String(v);
  };
  const n = (k: string) => {
    const v = s(k);
    return v === null ? null : Number(v);
  };

  // Hard rule: photo_url is never null. No usable image → placeholder + NEEDED.
  const photo = s('photo_url');
  const photo_url = photo ?? PLACEHOLDER_PHOTO_URL;
  const image_status = photo && photo !== PLACEHOLDER_PHOTO_URL ? 'OK' : 'NEEDED';

  // Hard rule: unknown quantity → TBD (and quantity stays null).
  const quantity_status = form.get('quantity_status') === 'TBD' ? 'TBD' : 'KNOWN';
  const quantity = quantity_status === 'TBD' ? null : n('quantity');

  // Hard rule: unknown value → NEEDED ("Est. Needed"), never guessed.
  const mid = n('est_value_mid');
  const valuation_status = mid === null ? 'NEEDED' : 'ESTIMATED';

  const condition_kind = form.get('condition_kind') === 'GRADED' ? 'GRADED' : 'RAW';

  return {
    category: s('category') ?? 'MISC',
    subcategory: s('subcategory'),
    item_name: s('item_name') ?? 'Untitled',
    year_era: s('year_era'),
    brand_set: s('brand_set'),
    subject: s('subject'),
    card_number: s('card_number'),
    parallel_variant: s('parallel_variant'),
    population: n('population'),

    condition_kind,
    raw_grade: condition_kind === 'RAW' ? (s('raw_grade') as ItemInput['raw_grade']) : null,
    grader: condition_kind === 'GRADED' ? (s('grader') as ItemInput['grader']) : null,
    grade: condition_kind === 'GRADED' ? s('grade') : null,
    cert_number: condition_kind === 'GRADED' ? s('cert_number') : null,

    quantity,
    quantity_status,

    // Currency source-of-truth: keep original + dated FX, never discard.
    purchase_price_original: n('purchase_price_original'),
    purchase_currency: s('purchase_currency') ?? 'USD',
    fx_rate_to_usd: n('fx_rate_to_usd') ?? 1,
    fx_date: s('fx_date'),
    date_acquired: s('date_acquired'),

    est_value_low: n('est_value_low'),
    est_value_mid: mid,
    est_value_high: n('est_value_high'),
    valuation_status,
    last_valuation_date: mid === null ? null : (s('last_valuation_date') ?? new Date().toISOString().slice(0, 10)),

    location: s('location'),
    provenance_notes: s('provenance_notes'),

    status: (s('status') as ItemInput['status']) ?? 'HOLD',
    asking_price: n('asking_price'),

    photo_url,
    image_status,

    market_trend_tag: (s('market_trend_tag') as ItemInput['market_trend_tag']) ?? 'STABLE',
  };
}

async function vaultIdForSlug(slug: string): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('vaults').select('id').eq('slug', slug).single();
  if (error || !data) throw new Error('Vault not found or access denied');
  return data.id;
}

export async function createItem(vaultSlug: string, form: FormData) {
  const supabase = await createClient();
  const vault_id = await vaultIdForSlug(vaultSlug);
  const payload = { ...parseForm(form), vault_id };

  // item_id, version, and the item_versions history row are produced by
  // DB triggers — the insert itself records v1 in the append-only history.
  const { data, error } = await supabase.from('items').insert(payload).select('item_id').single();
  if (error) throw new Error(error.message);

  revalidatePath(`/${vaultSlug}/inventory`);
  redirect(`/${vaultSlug}/inventory/${data.item_id}`);
}

export async function updateItem(vaultSlug: string, itemId: string, form: FormData) {
  const supabase = await createClient();
  const vault_id = await vaultIdForSlug(vaultSlug);
  const payload = parseForm(form);

  // Append, never overwrite: the update fires bump_item_version +
  // record_item_version triggers, preserving every prior state in history.
  const { error } = await supabase
    .from('items')
    .update(payload)
    .eq('vault_id', vault_id)
    .eq('item_id', itemId);
  if (error) throw new Error(error.message);

  revalidatePath(`/${vaultSlug}/inventory/${itemId}`);
  redirect(`/${vaultSlug}/inventory/${itemId}`);
}
