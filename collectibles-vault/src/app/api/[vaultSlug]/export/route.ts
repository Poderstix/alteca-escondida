import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { exportItems, type ExportFormat } from '@/lib/export';
import type { Item } from '@/lib/types';

// GET /api/<vaultSlug>/export?format=csv|json|md
// Streams the active tenant's inventory. RLS scopes the query, so even if a
// caller guesses another vault's slug they get only rows they're a member of.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ vaultSlug: string }> },
) {
  const { vaultSlug } = await params;
  const fmt = (req.nextUrl.searchParams.get('format') ?? 'csv') as ExportFormat;

  const supabase = await createClient();

  const { data: vault } = await supabase.from('vaults').select('id, slug').eq('slug', vaultSlug).single();
  if (!vault) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('vault_id', vault.id)
    .order('item_id');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { body, contentType, ext } = exportItems((data ?? []) as Item[], fmt);
  const filename = `${vaultSlug}-inventory-${new Date().toISOString().slice(0, 10)}.${ext}`;

  return new NextResponse(body, {
    headers: {
      'Content-Type': `${contentType}; charset=utf-8`,
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
