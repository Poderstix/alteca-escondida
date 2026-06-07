'use client';

import { createBrowserClient } from '@supabase/ssr';

// Browser-side Supabase client. Uses the public anon key — RLS is what keeps
// tenants isolated, so the anon key alone can never read across vaults.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
