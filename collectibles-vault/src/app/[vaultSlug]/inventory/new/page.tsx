import Link from 'next/link';
import { getActiveVault } from '@/lib/vault';
import { ItemForm } from '@/components/ItemForm';
import { createItem } from '../actions';

export default async function NewItemPage({
  params,
}: {
  params: Promise<{ vaultSlug: string }>;
}) {
  const { vaultSlug } = await params;
  await getActiveVault(vaultSlug); // membership guard

  // Bind the server action to this vault.
  const action = createItem.bind(null, vaultSlug);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href={`/${vaultSlug}/inventory`} className="text-sm text-vault-muted hover:text-vault-accent">
          ← Inventory
        </Link>
        <h1 className="text-2xl font-semibold">Add item</h1>
      </div>
      <div className="panel p-6">
        <ItemForm vaultSlug={vaultSlug} action={action} />
      </div>
    </div>
  );
}
