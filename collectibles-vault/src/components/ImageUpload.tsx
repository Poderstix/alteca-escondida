'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { uploadItemImage } from '@/lib/storage';
import { PLACEHOLDER_PHOTO_URL } from '@/lib/format';

// Uploads the chosen file to Supabase Storage and writes the resulting public
// URL into a hidden `photo_url` input that the item form submits. If the user
// uploads nothing, the hidden field keeps the placeholder sentinel so the
// NOT NULL photo_url rule is always satisfied (image_status resolves to NEEDED).
export function ImageUpload({ vaultSlug, initialUrl }: { vaultSlug: string; initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl || PLACEHOLDER_PHOTO_URL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const { url } = await uploadItemImage(supabase, vaultSlug, file);
      setUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  const isPlaceholder = url === PLACEHOLDER_PHOTO_URL;

  return (
    <div className="space-y-2">
      <label className="label">Item image (required)</label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt="item"
        className="w-40 h-40 object-cover rounded-md border border-vault-edge bg-vault-bg"
      />
      <input type="hidden" name="photo_url" value={url} />
      <input type="file" accept="image/*" onChange={onPick} className="text-sm" disabled={busy} />
      {busy && <p className="text-xs text-vault-muted">Uploading…</p>}
      {isPlaceholder && (
        <p className="text-xs text-amber-300">
          No image yet — saved as placeholder, image_status will be NEEDED.
        </p>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
