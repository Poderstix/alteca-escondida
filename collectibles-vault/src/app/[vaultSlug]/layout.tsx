import Link from 'next/link';
import { getActiveVault, getMyVaults } from '@/lib/vault';

// App shell for a single tenant. The vault switcher only lists vaults the user
// belongs to (RLS), and every link stays scoped under /<slug>.
export default async function VaultLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ vaultSlug: string }>;
}) {
  const { vaultSlug } = await params;
  const [vault, vaults] = await Promise.all([getActiveVault(vaultSlug), getMyVaults()]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-vault-edge">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href={`/${vaultSlug}/inventory`} className="font-semibold">
              Collectibles Vault
            </Link>
            <span className="badge bg-vault-edge text-vault-ink">{vault.item_prefix}</span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href={`/${vaultSlug}/inventory`} className="hover:text-vault-accent">
              Inventory
            </Link>
            <form action={`/api/${vaultSlug}/export`} method="get" className="flex items-center gap-1">
              <select name="format" className="bg-vault-bg border border-vault-edge rounded px-1 py-0.5 text-xs">
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
                <option value="md">Markdown</option>
              </select>
              <button className="btn text-xs py-1" type="submit">
                Export
              </button>
            </form>
          </nav>
        </div>
        <div className="max-w-6xl mx-auto px-4 pb-2 flex gap-2">
          {vaults.map((v) => (
            <Link
              key={v.id}
              href={`/${v.slug}/inventory`}
              className={`badge ${
                v.slug === vaultSlug ? 'bg-vault-accent text-black' : 'bg-vault-edge text-vault-muted'
              }`}
            >
              {v.name}
            </Link>
          ))}
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
