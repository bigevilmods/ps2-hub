alter table public.posts
 add column version text check(char_length(version)<=48),
 add column installation text check(char_length(installation)<=6000),
 add column requirements text check(char_length(requirements)<=1500),
 add column compatibility text check(char_length(compatibility)<=160),
 add column tags text check(char_length(tags)<=240),
 add column video_id text check(video_id ~ '^[A-Za-z0-9_-]{11}$'),
 add column gallery_count smallint not null default 0 check(gallery_count between 0 and 8);
grant update(version,installation,requirements,compatibility,tags,video_id,gallery_count)
 on public.posts to authenticated;
-- The existing edit_own_source policy limits UPDATE to visible posts by their owner.
create policy gallery_files on storage.objects for all to authenticated
 using (bucket_id='covers' and owner_id=auth.uid()::text and name ~ '^[0-9a-f-]{36}/[1-8][.]webp$')
 with check (bucket_id='covers' and owner_id=auth.uid()::text and name ~ '^[0-9a-f-]{36}/[1-8][.]webp$'
 and exists(select from public.posts p where p.owner_id=auth.uid() and p.id::text=split_part(storage.objects.name,'/',1)));
