-- Limit the public directory to a stable ID, display name and badge flags.
-- No grants on auth.users, and no role fields in client-writable profiles.
create function public.community_members()
returns table(user_id uuid, display_name text, team_role text, is_modder boolean)
language sql stable security definer set search_path=''
as $$
 select u.id, coalesce(p.display_name, 'Player ' || left(u.id::text,8)),
   case when u.raw_app_meta_data->>'role' in ('moderator','staff')
        then u.raw_app_meta_data->>'role' else 'member' end,
   exists(select 1 from public.posts m where m.owner_id=u.id and not m.hidden
     and m.category in ('Mods','Recomps'))
 from auth.users u left join public.profiles p on p.user_id=u.id
 where u.email_confirmed_at is not null and u.deleted_at is null
 order by u.id
$$;
revoke all on function public.community_members() from public;
grant execute on function public.community_members() to anon,authenticated;
create index public_mod_authors on public.posts(owner_id) where not hidden and category in ('Mods','Recomps');

create table public.chat_messages (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 body text not null check(char_length(body) between 1 and 800 and body ~ '[^[:space:]]'),
 created_at timestamptz not null default now()
);
create index recent_messages on public.chat_messages(created_at desc,id desc);
alter table public.chat_messages enable row level security;
revoke all on public.chat_messages from public,anon,authenticated;
grant select,insert(body),delete on public.chat_messages to authenticated;
create policy chat_read on public.chat_messages for select to authenticated using (auth.uid() is not null);
create policy chat_write on public.chat_messages for insert to authenticated with check(user_id=auth.uid());
create policy chat_remove on public.chat_messages for delete to authenticated using (
 user_id=auth.uid() or auth.jwt()->'app_metadata'->>'role' in ('staff','moderator')
);
alter publication supabase_realtime add table public.chat_messages;
