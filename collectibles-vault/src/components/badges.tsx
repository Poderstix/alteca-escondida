import type { ItemStatus, MarketTrendTag } from '@/lib/types';

const STATUS_STYLE: Record<ItemStatus, string> = {
  HOLD: 'bg-slate-700 text-slate-100',
  WATCH: 'bg-blue-900 text-blue-200',
  'SELL NOW': 'bg-red-900 text-red-200',
  LISTED: 'bg-purple-900 text-purple-200',
  SOLD: 'bg-emerald-900 text-emerald-200',
};

const TREND_STYLE: Record<MarketTrendTag, string> = {
  HOT: 'bg-red-900 text-red-200',
  RISING: 'bg-orange-900 text-orange-200',
  STABLE: 'bg-slate-700 text-slate-100',
  COOLING: 'bg-cyan-900 text-cyan-200',
  COLD: 'bg-blue-950 text-blue-300',
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return <span className={`badge ${STATUS_STYLE[status]}`}>{status}</span>;
}

export function TrendBadge({ tag }: { tag: MarketTrendTag }) {
  return <span className={`badge ${TREND_STYLE[tag]}`}>{tag}</span>;
}

export function ImageNeededBadge() {
  return <span className="badge bg-amber-900 text-amber-200">IMAGE NEEDED</span>;
}
