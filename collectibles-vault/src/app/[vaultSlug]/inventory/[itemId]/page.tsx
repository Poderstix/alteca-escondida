import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getActiveVault } from '@/lib/vault';
import { money, quantityLabel, valuationLabel, conditionLabel, isPlaceholder } from '@/lib/format';
import { evaluateStrategy } from '@/lib/strategy';
import { StatusBadge, TrendBadge, ImageNeededBadge } from '@/components/badges';
import type { Item, ItemVersion, Comp } from '@/lib/types';

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ vaultSlug: string; itemId: string }>;
}) {
  const { vaultSlug, itemId } = await params;
  await getActiveVault(vaultSlug);
  const supabase = await createClient();

  const { data: item } = await supabase
    .from('items')
    .select('*')
    .eq('item_id', itemId)
    .single();
  if (!item) notFound();
  const it = item as Item;

  // Append-only history + sold comps (active listings are never comps).
  const [{ data: versions }, { data: comps }] = await Promise.all([
    supabase.from('item_versions').select('*').eq('item_pk', it.id).order('version', { ascending: false }),
    supabase.from('comps').select('*').eq('item_pk', it.id).order('sold_date', { ascending: false }),
  ]);

  const strategy = evaluateStrategy({ item: it, comps: (comps ?? []) as Comp[] });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/${vaultSlug}/inventory`} className="text-sm text-vault-muted hover:text-vault-accent">
            ← Inventory
          </Link>
          <h1 className="text-2xl font-semibold">{it.item_name}</h1>
          <span className="text-sm text-vault-muted">{it.item_id}</span>
        </div>
        <Link href={`/${vaultSlug}/inventory/${itemId}/edit`} className="btn">
          Edit
        </Link>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-3">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={it.photo_url}
              alt={it.item_name}
              className="w-full rounded-md border border-vault-edge bg-vault-bg object-cover"
            />
            {(it.image_status === 'NEEDED' || isPlaceholder(it.photo_url)) && (
              <div className="absolute top-2 left-2">
                <ImageNeededBadge />
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <StatusBadge status={it.status} />
            <TrendBadge tag={it.market_trend_tag} />
          </div>
        </div>

        <div className="md:col-span-2 grid sm:grid-cols-2 gap-4">
          <Detail label="Category" value={[it.category, it.subcategory].filter(Boolean).join(' / ')} />
          <Detail label="Year / Era" value={it.year_era} />
          <Detail label="Brand / Set" value={it.brand_set} />
          <Detail label="Subject" value={it.subject} />
          <Detail label="Condition" value={conditionLabel(it)} />
          <Detail label="Population" value={it.population} />
          <Detail label="Quantity" value={quantityLabel(it)} />
          <Detail label="Est. value" value={valuationLabel(it)} />
          <Detail label="Asking price" value={money(it.asking_price)} />
          <Detail label="Location" value={it.location} />

          {/* Currency source-of-truth — original preserved alongside USD basis */}
          <Detail
            label="Purchase (original)"
            value={
              it.purchase_price_original !== null
                ? `${money(it.purchase_price_original, it.purchase_currency)}  @ ${it.fx_rate_to_usd} (${it.fx_date ?? 'no date'})`
                : '—'
            }
          />
          <Detail label="Purchase (USD)" value={money(it.purchase_price_usd)} />
          <Detail label="Date acquired" value={it.date_acquired} />
          <Detail label="Last valuation" value={it.last_valuation_date} />
          <div className="sm:col-span-2">
            <Detail label="Provenance" value={it.provenance_notes} />
          </div>
        </div>
      </div>

      {/* Strategy: surface the backing data, not just the conclusion */}
      <section className="panel p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Strategy signal</h2>
          <span className="badge bg-vault-accent text-black">{strategy.signal}</span>
        </div>
        {strategy.reasons.length === 0 ? (
          <p className="text-sm text-vault-muted mt-2">
            Not enough data to score. Add valuation and sold comps.
          </p>
        ) : (
          <ul className="mt-3 space-y-1 text-sm">
            {strategy.reasons.map((r, i) => (
              <li key={i} className="flex justify-between gap-4 border-b border-vault-edge/50 py-1">
                <span>
                  <span className="text-vault-muted">[{r.rule}]</span> {r.detail}
                </span>
                <span className={r.weight > 0 ? 'text-red-300' : 'text-emerald-300'}>
                  {r.weight > 0 ? `+${r.weight}` : r.weight}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Sold comps */}
      <section className="panel p-4">
        <h2 className="font-semibold">Sold comps</h2>
        <p className="text-xs text-vault-muted">Verified sold/completed sales only — active listings are not comps.</p>
        {comps && comps.length > 0 ? (
          <table className="w-full text-sm mt-3">
            <thead className="text-vault-muted text-left">
              <tr>
                <th>Date</th>
                <th>Source</th>
                <th>Price</th>
                <th>Flags</th>
              </tr>
            </thead>
            <tbody>
              {(comps as Comp[]).map((c) => (
                <tr key={c.id} className="border-t border-vault-edge/50">
                  <td>{c.sold_date}</td>
                  <td>{c.source}</td>
                  <td>{money(c.sold_price, c.currency)}</td>
                  <td>{c.is_outlier ? <span className="badge bg-amber-900 text-amber-200">OUTLIER</span> : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-vault-muted mt-2">No comps logged yet.</p>
        )}
      </section>

      {/* Append-only version history */}
      <section className="panel p-4">
        <h2 className="font-semibold">Version history</h2>
        <p className="text-xs text-vault-muted">Append, never overwrite — every edit is preserved.</p>
        <ul className="mt-3 space-y-1 text-sm">
          {(versions as ItemVersion[] | null)?.map((v) => (
            <li key={v.id} className="flex justify-between border-t border-vault-edge/50 py-1">
              <span>v{v.version}</span>
              <span className="text-vault-muted">{new Date(v.changed_at).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="text-sm">{value === null || value === undefined || value === '' ? '—' : value}</div>
    </div>
  );
}
