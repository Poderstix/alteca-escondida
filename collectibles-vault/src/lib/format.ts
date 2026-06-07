import type { Item } from './types';

// Placeholder image used when intake sources no usable photo. photo_url is
// NEVER null — this sentinel + image_status='NEEDED' satisfies the hard rule.
export const PLACEHOLDER_PHOTO_URL = '/placeholder-item.svg';

export function isPlaceholder(url: string): boolean {
  return url === PLACEHOLDER_PHOTO_URL || url.endsWith('/placeholder-item.svg');
}

export function money(amount: number | null | undefined, currency = 'USD'): string {
  if (amount === null || amount === undefined) return '—';
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

// Quantity unknown -> "TBD" (hard rule).
export function quantityLabel(item: Pick<Item, 'quantity' | 'quantity_status'>): string {
  return item.quantity_status === 'TBD' ? 'TBD' : String(item.quantity ?? 0);
}

// Unknown value -> "Est. Needed" (hard rule, never silently guessed).
export function valuationLabel(
  item: Pick<Item, 'est_value_low' | 'est_value_mid' | 'est_value_high' | 'valuation_status'>,
): string {
  if (item.valuation_status === 'NEEDED' || item.est_value_mid === null) return 'Est. Needed';
  const { est_value_low: lo, est_value_mid: mid, est_value_high: hi } = item;
  if (lo !== null && hi !== null) return `${money(lo)} – ${money(mid)} – ${money(hi)}`;
  return money(mid);
}

export function conditionLabel(item: Item): string {
  if (item.condition_kind === 'GRADED') {
    const cert = item.cert_number ? ` #${item.cert_number}` : '';
    return `${item.grader ?? ''} ${item.grade ?? ''}${cert}`.trim();
  }
  return item.raw_grade ? `Raw ${item.raw_grade}` : 'Raw';
}
