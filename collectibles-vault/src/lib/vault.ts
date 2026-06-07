import { notFound, redirect } from 'next/navigation';
import { createClient } from './supabase/server';
import type { Vault } from './types';

// Resolve the active tenant from the URL slug, verifying membership through RLS.
// If the user isn't a member, the vaults row is invisible → notFound().
export async function getActiveVault(slug: string): Promise<Vault> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data, error } = await supabase
    .from('vaults')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error || !data) notFound();
  return data as Vault;
}

// All vaults the signed-in user can access (for the tenant switcher).
export async function getMyVaults(): Promise<Vault[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('vaults').select('*').order('name');
  return (data ?? []) as Vault[];
}
