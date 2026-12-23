-- Accept .exe packages in uploads and GitHub releases.
alter table public.posts
 drop constraint posts_ext_check,
 add constraint posts_ext_check check(ext in ('zip','7z','rar','pdf','txt','exe')),
 drop constraint valid_source,
 add constraint valid_source check (
   (ext is null) = (bytes is null)
   and (ext is not null or github_repo is not null)
   and (num_nonnulls(github_repo,github_asset,github_tag)=0 or (
     num_nonnulls(github_repo,github_asset,github_tag)=3
     and github_repo ~ '^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}/[a-zA-Z0-9_.-]{1,100}$'
     and split_part(github_repo,'/',2) not in ('.','..')
     and length(github_asset) between 1 and 255
     and github_asset ~* '[.](zip|7z|rar|txt|pdf|exe)$'
     and length(github_tag) between 1 and 255
   ))
 );
alter policy enviar_pacote on storage.objects with check (
 bucket_id='packages' and name ~ '^[a-f0-9-]{36}[.](zip|7z|rar|txt|pdf|exe)$'
);
