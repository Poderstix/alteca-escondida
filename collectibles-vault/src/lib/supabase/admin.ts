import { createClient as createServiceClient } from '@supabase/supabase-js';

// Service-role client — BYPASSES RLS. Server-only. Use exclusively for trusted
// maintenance tasks (seeding, migrations, scheduled comp pulls). Never import
// from a client component, and never expose the service key to the browser.
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');

  return createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
