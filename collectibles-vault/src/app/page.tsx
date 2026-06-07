import { redirect } from 'next/navigation';
import { getMyVaults } from '@/lib/vault';

// Land on the first vault the user can access. RLS guarantees they only ever
// see their own tenants here.
export default async function Home() {
  const vaults = await getMyVaults();
  if (vaults.length === 0) redirect('/login');
  redirect(`/${vaults[0].slug}/inventory`);
}
