import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getActiveVault } from '@/lib/vault';
import { quantityLabel, valuationLabel, conditionLabel, isPlaceholder } from '@/lib/format';
import { StatusBadge, TrendBadge, ImageNeededBadge } from '@/components/badges';
import type { Item } from '@/lib/types';

// Inventory list — scoped to the active vault. RLS guarantees only this
// tenant's rows return even though we never pass vault_id to .select().
export default async function InventoryPage({
  params,
}: {
  params: Promise<{ vaultSlug: string }>;
}) {
  const { vaultSlug } = await params;
  const vault = await getActiveVault(vaultSlug);
  const supabase = await createClient();

  const { data } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false });
  const items = (data ?? []) as Item[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{vault.name}</h1>
          <p className="text-sm text-vault-muted">
            {items.length} item{items.length === 1 ? '' : 's'} · prefix {vault.item_prefix}-
          </p>
        </div>
        <Link href={`/${vaultSlug}/inventory/new`} className="btn btn-accent">
          + Add item
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="panel p-10 text-center text-vault-muted">
          No items yet. Add one or seed the vault.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/${vaultSlug}/inventory/${item.item_id}`}
              className="panel p-3 hover:border-vault-accent transition-colors"
            >
              <div className="relative">
                {/* Every tile renders its image — solves the blocked image layer */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.photo_url}
                  alt={item.item_name}
                  className="w-full h-40 object-cover rounded-md bg-vault-bg border border-vault-edge"
                />
                {(item.image_status === 'NEEDED' || isPlaceholder(item.photo_url)) && (
                  <div className="absolute top-2 left-2">
                    <ImageNeededBadge />
                  </div>
                )}
              </div>
              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-vault-muted">{item.item_id}</span>
                  <TrendBadge tag={item.market_trend_tag} />
                </div>
                <h3 className="font-medium leading-tight">{item.item_name}</h3>
                <p className="text-xs text-vault-muted">
                  {[item.year_era, item.brand_set, conditionLabel(item)].filter(Boolean).join(' · ')}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <StatusBadge status={item.status} />
                  <span className="text-xs text-vault-muted">Qty {quantityLabel(item)}</span>
                </div>
                <p className="text-sm">{valuationLabel(item)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
