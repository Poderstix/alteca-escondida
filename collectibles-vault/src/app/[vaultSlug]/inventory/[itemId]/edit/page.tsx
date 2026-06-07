import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getActiveVault } from '@/lib/vault';
import { ItemForm } from '@/components/ItemForm';
import { updateItem } from '../../actions';
import type { Item } from '@/lib/types';

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ vaultSlug: string; itemId: string }>;
}) {
  const { vaultSlug, itemId } = await params;
  await getActiveVault(vaultSlug);
  const supabase = await createClient();

  const { data } = await supabase.from('items').select('*').eq('item_id', itemId).single();
  if (!data) notFound();
  const item = data as Item;

  // Editing saves a NEW version (append, never overwrite).
  const action = updateItem.bind(null, vaultSlug, itemId);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href={`/${vaultSlug}/inventory/${itemId}`}
          className="text-sm text-vault-muted hover:text-vault-accent"
        >
          ← {item.item_id}
        </Link>
        <h1 className="text-2xl font-semibold">Edit · saves new version</h1>
      </div>
      <div className="panel p-6">
        <ItemForm vaultSlug={vaultSlug} action={action} item={item} />
      </div>
    </div>
  );
}
