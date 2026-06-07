-- ============================================================================
-- Storage: the `item-images` bucket (solves the previously-blocked image layer)
-- ----------------------------------------------------------------------------
-- Every item must reference a hosted image (photo_url NOT NULL). Intake uploads
-- to this bucket; the public URL is written to items.photo_url. Items lacking a
-- real image use a placeholder URL + image_status = 'NEEDED'.
--
-- Run after schema.sql. Bucket is public-read so item tiles always render; you
-- can switch to signed URLs later by setting `public => false` and using
-- createSignedUrl in storage.ts.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do nothing;

-- Anyone can READ images (public bucket → item tiles render everywhere).
drop policy if exists "item-images read" on storage.objects;
create policy "item-images read" on storage.objects
  for select using (bucket_id = 'item-images');

-- Only authenticated users may upload/update/delete images.
drop policy if exists "item-images write" on storage.objects;
create policy "item-images write" on storage.objects
  for insert to authenticated with check (bucket_id = 'item-images');

drop policy if exists "item-images update" on storage.objects;
create policy "item-images update" on storage.objects
  for update to authenticated using (bucket_id = 'item-images');

drop policy if exists "item-images delete" on storage.objects;
create policy "item-images delete" on storage.objects
  for delete to authenticated using (bucket_id = 'item-images');
