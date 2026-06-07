import type { Item } from './types';
import { conditionLabel, quantityLabel, valuationLabel } from './format';

// Columns exported across all formats. Keeps CSV/JSON/MD consistent.
const COLUMNS: { key: string; label: string; get: (i: Item) => string | number | null }[] = [
  { key: 'item_id', label: 'Item ID', get: (i) => i.item_id },
  { key: 'item_name', label: 'Name', get: (i) => i.item_name },
  { key: 'category', label: 'Category', get: (i) => i.category },
  { key: 'subcategory', label: 'Subcategory', get: (i) => i.subcategory },
  { key: 'year_era', label: 'Year/Era', get: (i) => i.year_era },
  { key: 'brand_set', label: 'Brand/Set', get: (i) => i.brand_set },
  { key: 'subject', label: 'Subject', get: (i) => i.subject },
  { key: 'condition', label: 'Condition', get: (i) => conditionLabel(i) },
  { key: 'quantity', label: 'Quantity', get: (i) => quantityLabel(i) },
  { key: 'purchase_price_original', label: 'Purchase (orig)', get: (i) => i.purchase_price_original },
  { key: 'purchase_currency', label: 'Currency', get: (i) => i.purchase_currency },
  { key: 'fx_rate_to_usd', label: 'FX→USD', get: (i) => i.fx_rate_to_usd },
  { key: 'fx_date', label: 'FX Date', get: (i) => i.fx_date },
  { key: 'purchase_price_usd', label: 'Purchase (USD)', get: (i) => i.purchase_price_usd },
  { key: 'date_acquired', label: 'Acquired', get: (i) => i.date_acquired },
  { key: 'valuation', label: 'Est. Value', get: (i) => valuationLabel(i) },
  { key: 'status', label: 'Status', get: (i) => i.status },
  { key: 'asking_price', label: 'Asking', get: (i) => i.asking_price },
  { key: 'market_trend_tag', label: 'Trend', get: (i) => i.market_trend_tag },
  { key: 'location', label: 'Location', get: (i) => i.location },
  { key: 'photo_url', label: 'Photo URL', get: (i) => i.photo_url },
  { key: 'image_status', label: 'Image', get: (i) => i.image_status },
];

function cell(v: string | number | null): string {
  return v === null || v === undefined ? '' : String(v);
}

export function toCSV(items: Item[]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const header = COLUMNS.map((c) => esc(c.label)).join(',');
  const rows = items.map((i) => COLUMNS.map((c) => esc(cell(c.get(i)))).join(','));
  return [header, ...rows].join('\r\n');
}

export function toJSON(items: Item[]): string {
  return JSON.stringify(items, null, 2);
}

export function toMarkdown(items: Item[]): string {
  const header = `| ${COLUMNS.map((c) => c.label).join(' | ')} |`;
  const divider = `| ${COLUMNS.map(() => '---').join(' | ')} |`;
  const rows = items.map(
    (i) => `| ${COLUMNS.map((c) => cell(c.get(i)).replace(/\|/g, '\\|')).join(' | ')} |`,
  );
  return [header, divider, ...rows].join('\n');
}

export type ExportFormat = 'csv' | 'json' | 'md';

export function exportItems(items: Item[], format: ExportFormat): { body: string; contentType: string; ext: string } {
  switch (format) {
    case 'json':
      return { body: toJSON(items), contentType: 'application/json', ext: 'json' };
    case 'md':
      return { body: toMarkdown(items), contentType: 'text/markdown', ext: 'md' };
    case 'csv':
    default:
      return { body: toCSV(items), contentType: 'text/csv', ext: 'csv' };
  }
}
