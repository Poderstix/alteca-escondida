import type { Item, Comp } from './types';

// ----------------------------------------------------------------------------
// Strategy engine (Phase 3 scaffold). Rules-based scoring that produces a
// SELL NOW / HOLD / WATCH / BUY signal AND the backing data for each signal.
// Designed to be expandable to ML later — every rule returns its own evidence
// so the UI can surface the "why", never just the conclusion.
// ----------------------------------------------------------------------------

export type Signal = 'SELL NOW' | 'HOLD' | 'WATCH' | 'BUY';

export interface SignalReason {
  rule: string;
  detail: string;
  weight: number; // positive = lean SELL, negative = lean BUY/HOLD
}

export interface StrategyResult {
  signal: Signal;
  score: number;
  reasons: SignalReason[];
}

interface Inputs {
  item: Item;
  comps?: Comp[]; // sold comps only — active listings are not comps
}

// Median of sold comp prices (outliers excluded), or null if no valid comps.
function soldMedian(comps: Comp[] = []): number | null {
  const prices = comps.filter((c) => !c.is_outlier).map((c) => c.sold_price).sort((a, b) => a - b);
  if (prices.length === 0) return null;
  const mid = Math.floor(prices.length / 2);
  return prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
}

export function evaluateStrategy({ item, comps = [] }: Inputs): StrategyResult {
  const reasons: SignalReason[] = [];

  // Signal: price peak — current value well above cost basis → lean SELL.
  if (item.purchase_price_usd && item.est_value_mid) {
    const mult = item.est_value_mid / item.purchase_price_usd;
    if (mult >= 2) {
      reasons.push({
        rule: 'price_peak',
        detail: `Est. value (${item.est_value_mid}) is ${mult.toFixed(1)}× cost basis (${item.purchase_price_usd}).`,
        weight: 2,
      });
    } else if (mult <= 0.8) {
      reasons.push({
        rule: 'underwater',
        detail: `Est. value (${item.est_value_mid}) is below cost basis (${item.purchase_price_usd}). Hold for recovery.`,
        weight: -2,
      });
    }
  }

  // Signal: market trend tag.
  const trendWeight: Record<Item['market_trend_tag'], number> = {
    HOT: 2,
    RISING: -1, // rising → hold to capture more upside
    STABLE: 0,
    COOLING: 1,
    COLD: 2,
  };
  const tw = trendWeight[item.market_trend_tag];
  if (tw !== 0) {
    reasons.push({
      rule: 'market_trend',
      detail: `Market trend tagged ${item.market_trend_tag}.`,
      weight: tw,
    });
  }

  // Signal: pop dilution — high graded population pressures price → lean SELL.
  if (item.population && item.population > 5000) {
    reasons.push({
      rule: 'pop_dilution',
      detail: `Graded population is high (${item.population}); supply pressures price.`,
      weight: 1,
    });
  }

  // Signal: cross-platform arbitrage — asking far below sold median → BUY/keep.
  const median = soldMedian(comps);
  if (median !== null && item.asking_price && item.asking_price < median * 0.85) {
    reasons.push({
      rule: 'arbitrage',
      detail: `Asking (${item.asking_price}) sits below sold median (${median}). Undervalued.`,
      weight: -2,
    });
  }

  const score = reasons.reduce((s, r) => s + r.weight, 0);

  let signal: Signal;
  if (score >= 3) signal = 'SELL NOW';
  else if (score >= 1) signal = 'WATCH';
  else if (score <= -2) signal = 'BUY';
  else signal = 'HOLD';

  return { signal, score, reasons };
}
