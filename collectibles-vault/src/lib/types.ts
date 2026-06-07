// Domain types — mirror supabase/schema.sql. Hand-maintained (swap for
// `supabase gen types typescript` once the project is linked).

export type VaultKind = 'PERSONAL' | 'ALTECA';
export type ItemStatus = 'HOLD' | 'WATCH' | 'SELL NOW' | 'LISTED' | 'SOLD';
export type ImageStatus = 'OK' | 'NEEDED';
export type MarketTrendTag = 'HOT' | 'RISING' | 'STABLE' | 'COOLING' | 'COLD';
export type QuantityStatus = 'KNOWN' | 'TBD';
export type ValuationStatus = 'ESTIMATED' | 'NEEDED';
export type ConditionKind = 'RAW' | 'GRADED';
export type RawGrade = 'P' | 'G' | 'VG' | 'EX' | 'NM' | 'NM-MT' | 'MT';
export type Grader = 'PSA' | 'BGS' | 'SGC' | 'CGC';
export type CompSource =
  | 'EBAY_SOLD'
  | 'FANATICS_COLLECT'
  | 'GOLDIN'
  | 'PWCC'
  | 'HERITAGE'
  | 'CARD_LADDER'
  | 'OTHER';

export interface Vault {
  id: string;
  slug: string;
  name: string;
  kind: VaultKind;
  item_prefix: string;
  created_at: string;
}

export interface Item {
  id: string;
  vault_id: string;
  item_id: string;

  category: string;
  subcategory: string | null;

  item_name: string;
  year_era: string | null;
  brand_set: string | null;
  subject: string | null;
  card_number: string | null;
  parallel_variant: string | null;
  population: number | null;

  condition_kind: ConditionKind;
  raw_grade: RawGrade | null;
  grader: Grader | null;
  grade: string | null;
  cert_number: string | null;

  quantity: number | null;
  quantity_status: QuantityStatus;

  purchase_price_original: number | null;
  purchase_currency: string;
  fx_rate_to_usd: number;
  fx_date: string | null;
  date_acquired: string | null;
  purchase_price_usd: number | null;

  est_value_low: number | null;
  est_value_mid: number | null;
  est_value_high: number | null;
  valuation_status: ValuationStatus;
  last_valuation_date: string | null;

  location: string | null;
  provenance_notes: string | null;

  status: ItemStatus;
  asking_price: number | null;

  photo_url: string;
  image_status: ImageStatus;

  market_trend_tag: MarketTrendTag;

  version: number;
  created_at: string;
  updated_at: string;
}

export interface ItemVersion {
  id: string;
  item_pk: string;
  vault_id: string;
  version: number;
  snapshot: Item;
  changed_by: string | null;
  changed_at: string;
}

export interface Comp {
  id: string;
  vault_id: string;
  item_pk: string | null;
  source: CompSource;
  sold_price: number;
  currency: string;
  sold_date: string;
  url: string | null;
  title: string | null;
  is_outlier: boolean;
  notes: string | null;
  created_at: string;
}

// Fields the UI/forms may write. Server fills vault_id, item_id, version, etc.
export type ItemInput = Partial<
  Omit<
    Item,
    'id' | 'item_id' | 'vault_id' | 'purchase_price_usd' | 'version' | 'created_at' | 'updated_at'
  >
> & {
  item_name: string;
  category: string;
  photo_url: string;
};

export const STATUSES: ItemStatus[] = ['HOLD', 'WATCH', 'SELL NOW', 'LISTED', 'SOLD'];
export const TREND_TAGS: MarketTrendTag[] = ['HOT', 'RISING', 'STABLE', 'COOLING', 'COLD'];
export const RAW_GRADES: RawGrade[] = ['P', 'G', 'VG', 'EX', 'NM', 'NM-MT', 'MT'];
export const GRADERS: Grader[] = ['PSA', 'BGS', 'SGC', 'CGC'];
export const COMP_SOURCES: CompSource[] = [
  'EBAY_SOLD',
  'FANATICS_COLLECT',
  'GOLDIN',
  'PWCC',
  'HERITAGE',
  'CARD_LADDER',
  'OTHER',
];
