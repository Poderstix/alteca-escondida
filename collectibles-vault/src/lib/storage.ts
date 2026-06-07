import type { SupabaseClient } from '@supabase/supabase-js';

const BUCKET = process.env.NEXT_PUBLIC_ITEM_IMAGES_BUCKET || 'item-images';

// Upload an item image to Supabase Storage and return its public URL.
// Caller writes the returned URL to items.photo_url and sets image_status='OK'.
export async function uploadItemImage(
  supabase: SupabaseClient,
  vaultSlug: string,
  file: File,
): Promise<{ url: string; path: string }> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${vaultSlug}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });

  if (error) throw new Error(`Image upload failed: ${error.message}`);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export { BUCKET as ITEM_IMAGES_BUCKET };
