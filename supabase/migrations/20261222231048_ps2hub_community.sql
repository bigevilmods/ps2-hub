create table public.posts (
 id uuid primary key,
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 title text not null check(length(trim(title)) between 1 and 80),
 description text not null check(length(description) between 1 and 2000),
 category text not null check(category in ('Mods','Texturas','Ferramentas','Código','Modelos','Áudio','Tutoriais')),
 ext text not null check(ext in ('zip','7z','rar','pdf','txt')),
 bytes integer not null check(bytes between 1 and 52428800),
 created_at timestamptz not null default now()
);
alter table public.posts enable row level security;
revoke all on public.posts from anon,authenticated;
grant select on public.posts to anon,authenticated;
grant insert(id,title,description,category,ext,bytes) on public.posts to authenticated;
create policy leitura on public.posts for select using(true);
create policy publicar on public.posts for insert to authenticated with check (
 owner_id=auth.uid() and exists(select 1 from storage.objects o where o.bucket_id='packages' and o.name=posts.id::text||'.'||posts.ext and o.owner_id=auth.uid()::text and (o.metadata->>'size')::bigint=posts.bytes)
);
create policy enviar_pacote on storage.objects for insert to authenticated with check (
 bucket_id='packages' and name ~ '^[a-f0-9-]{36}[.](zip|7z|rar|txt|pdf)$'
);
create policy verificar_envio on storage.objects for select to authenticated using(bucket_id='packages' and owner_id=auth.uid()::text);
create policy limpar_envio on storage.objects for delete to authenticated using(bucket_id='packages' and owner_id=auth.uid()::text and not exists(select 1 from public.posts p where p.id::text||'.'||p.ext=objects.name));
alter table public.posts add column hidden boolean not null default false;
drop policy leitura on public.posts;
create policy visible_posts on public.posts for select using (not hidden);

create table public.profiles (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 display_name text not null check(length(trim(display_name)) between 1 and 40),
 bio text not null default '' check(length(bio)<=400)
);
create table public.comments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 post_id uuid not null references public.posts on delete cascade,
 body text not null check(length(trim(body)) between 1 and 1500),
 created_at timestamptz not null default now(),
 hidden boolean not null default false
);
create table public.ratings (
 user_id uuid default auth.uid() references auth.users on delete cascade,
 post_id uuid references public.posts on delete cascade,
 score smallint not null check(score between 1 and 5),
 primary key(user_id,post_id)
);
create table public.favorites (
 user_id uuid default auth.uid() references auth.users on delete cascade,
 post_id uuid references public.posts on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,post_id)
);
create table public.downloads (
 user_id uuid default auth.uid() references auth.users on delete cascade,
 post_id uuid references public.posts on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,post_id)
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users on delete cascade,
 comment_id uuid unique not null references public.comments on delete cascade,
 seen boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.reports (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 post_id uuid references public.posts on delete cascade,
 comment_id uuid references public.comments on delete cascade,
 reason text not null check(length(trim(reason)) between 1 and 500),
 state text not null default 'open' check(state in ('open','hidden','dismissed')),
 created_at timestamptz not null default now(),
 check(num_nonnulls(post_id,comment_id)=1),
 unique(user_id,post_id), unique(user_id,comment_id)
);
create index recent_posts on public.posts(created_at desc);
create index post_comments on public.comments(post_id,created_at);
create index post_scores on public.ratings(post_id);
create index inbox on public.notifications(user_id,created_at desc);

do $$
declare n text;
begin
 foreach n in array array['profiles','comments','ratings','favorites','downloads','notifications','reports'] loop
  execute format('alter table public.%I enable row level security',n);
  execute format('revoke all on public.%I from public,anon,authenticated',n);
  execute format('grant select on public.%I to authenticated',n);
 end loop;
 foreach n in array array['favorites','downloads','ratings'] loop
  execute format('grant insert(post_id),delete on public.%I to authenticated',n);
  execute format('create policy own_rows on public.%I for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and exists(select from public.posts where id=post_id))',n);
 end loop;
end $$;
grant select on public.profiles,public.comments to anon;
grant insert(display_name,bio),update(display_name,bio) on public.profiles to authenticated;
grant insert(body,post_id),delete on public.comments to authenticated;
grant insert(score),update(score) on public.ratings to authenticated;
grant update(seen) on public.notifications to authenticated;
grant insert(post_id,comment_id,reason) on public.reports to authenticated;
create policy public_profile on public.profiles for select using(true);
create policy my_profile on public.profiles for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy read_comments on public.comments for select using(not hidden and exists(select from public.posts where id=post_id));
create policy add_comment on public.comments for insert to authenticated with check(user_id=auth.uid() and exists(select from public.posts where id=post_id));
create policy remove_comment on public.comments for delete to authenticated using(user_id=auth.uid());
create policy inbox_only on public.notifications for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy submit_report on public.reports for insert to authenticated with check(user_id=auth.uid() and
 (exists(select from public.posts where id=post_id) or exists(select from public.comments where id=comment_id)));
create policy view_reports on public.reports for select to authenticated using(user_id=auth.uid() or auth.jwt()->'app_metadata'->>'role'='moderator');

create function public.notify_author() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.notifications(user_id,comment_id)
 select owner_id,new.id from public.posts where id=new.post_id and owner_id<>new.user_id;
 return new;
end $$;
revoke all on function public.notify_author() from public,anon,authenticated;
create trigger notify_comment after insert on public.comments for each row execute function public.notify_author();

create view public.post_stats as
select p.id, (select round(avg(score),1) from public.ratings where post_id=p.id) as rating,
 (select count(*) from public.downloads where post_id=p.id) as downloads
from public.posts p where not p.hidden;
revoke all on public.post_stats from public,anon,authenticated;
grant select on public.post_stats to anon,authenticated;

create function public.review_report(report uuid, hide boolean) returns void language plpgsql security definer set search_path='' as $$
declare r public.reports;
begin
 if auth.uid() is null or (auth.jwt()->'app_metadata'->>'role') is distinct from 'moderator' then
  raise insufficient_privilege;
 end if;
 select * into strict r from public.reports where id=report and state='open' for update;
 if hide then
  update public.posts set hidden=true where id=r.post_id;
  update public.comments set hidden=true where id=r.comment_id;
 end if;
 update public.reports set state=case when hide then 'hidden' else 'dismissed' end where id=r.id;
end $$;
revoke all on function public.review_report(uuid,boolean) from public,anon;
grant execute on function public.review_report(uuid,boolean) to authenticated;
alter publication supabase_realtime add table public.comments, public.notifications;

-- Images use a fixed path per user or post, with no client-supplied external URLs.
create policy owner_images on storage.objects for all to authenticated using (
 owner_id=auth.uid()::text and bucket_id in ('avatars','covers')
) with check (
 owner_id=auth.uid()::text and (
 (bucket_id='avatars' and name=auth.uid()::text||'.webp') or
 (bucket_id='covers' and exists(select from public.posts p where p.owner_id=auth.uid() and storage.objects.name=p.id::text||'.webp'))
 ));
