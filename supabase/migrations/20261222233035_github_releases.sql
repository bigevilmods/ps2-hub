alter table public.posts
 alter column ext drop not null,
 alter column bytes drop not null,
 add column github_repo text,
 add column github_asset text,
 add column github_tag text,
 add constraint valid_source check (
   (ext is null) = (bytes is null)
   and (ext is not null or github_repo is not null)
   and (num_nonnulls(github_repo,github_asset,github_tag)=0 or (
     num_nonnulls(github_repo,github_asset,github_tag)=3
     and github_repo ~ '^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}/[a-zA-Z0-9_.-]{1,100}$'
     and split_part(github_repo,'/',2) not in ('.','..')
     and length(github_asset) between 1 and 255
     and github_asset ~* '[.](zip|7z|rar|txt|pdf)$'
     and length(github_tag) between 1 and 255
   ))
 );
grant insert(github_repo,github_asset,github_tag), update(github_repo,github_asset,github_tag) on public.posts to authenticated;
create policy publish_github on public.posts for insert to authenticated
 with check (owner_id=auth.uid() and github_repo is not null and ext is null and bytes is null);
create policy edit_own_source on public.posts for update to authenticated
 using (owner_id=auth.uid() and not hidden)
 with check (owner_id=auth.uid() and not hidden);
