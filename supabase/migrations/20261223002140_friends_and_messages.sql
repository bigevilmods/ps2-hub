-- Store only server timestamps. Separate sessions keep other devices online at sign-out.
create table public.hub_presence (
 user_id uuid references auth.users on delete cascade,
 device text not null,
 seen_at timestamptz not null default now(),
 primary key(user_id,device)
);
alter table public.hub_presence enable row level security;
revoke all on public.hub_presence from public,anon,authenticated;
create index presence_recent on public.hub_presence(seen_at);
create function public.hub_heartbeat(active boolean default true) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); sid text:=coalesce(auth.jwt()->>'session_id','default');
begin
 if uid is null then raise insufficient_privilege; end if;
 if active then
  insert into public.hub_presence(user_id,device) values(uid,sid)
  on conflict(user_id,device) do update set seen_at=now();
  delete from public.hub_presence where user_id=uid and seen_at<now()-interval '2 minutes';
 else
  delete from public.hub_presence where user_id=uid and device=sid;
 end if;
end $$;
create function public.online_members() returns table(user_id uuid)
language sql stable security definer set search_path='' as $$
 select distinct h.user_id from public.hub_presence h
 where auth.uid() is not null and h.seen_at>now()-interval '90 seconds'
$$;
revoke all on function public.hub_heartbeat(boolean),public.online_members() from public,anon;
grant execute on function public.hub_heartbeat(boolean),public.online_members() to authenticated;

create table public.friendships (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null default auth.uid() references auth.users on delete cascade,
 recipient uuid not null references auth.users on delete cascade,
 accepted boolean not null default false,
 created_at timestamptz not null default now(),
 check(sender<>recipient)
);
create unique index one_friendship on public.friendships(least(sender,recipient),greatest(sender,recipient));
create index friend_sender on public.friendships(sender);
create index friend_recipient on public.friendships(recipient);
alter table public.friendships enable row level security;
revoke all on public.friendships from public,anon,authenticated;
grant select,insert(recipient),update(accepted),delete on public.friendships to authenticated;
create policy friends_read on public.friendships for select to authenticated using(auth.uid() in (sender,recipient));
create policy friends_request on public.friendships for insert to authenticated with check(sender=auth.uid() and not accepted);
create policy friends_accept on public.friendships for update to authenticated
 using(recipient=auth.uid() and not accepted) with check(recipient=auth.uid() and accepted);
create policy friends_remove on public.friendships for delete to authenticated using(auth.uid() in (sender,recipient));

create table public.direct_messages (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null default auth.uid() references auth.users on delete cascade,
 recipient uuid not null references auth.users on delete cascade,
 body text not null check(char_length(body) between 1 and 2000 and body ~ '[^[:space:]]'),
 seen boolean not null default false,
 created_at timestamptz not null default now(),
 check(sender<>recipient)
);
create index dm_pair on public.direct_messages(sender,recipient,created_at desc,id desc);
create index dm_inbox on public.direct_messages(recipient,created_at desc);
alter table public.direct_messages enable row level security;
revoke all on public.direct_messages from public,anon,authenticated;
grant select,insert(recipient,body),update(seen) on public.direct_messages to authenticated;
create policy dm_read on public.direct_messages for select to authenticated using(auth.uid() in (sender,recipient));
create policy dm_send on public.direct_messages for insert to authenticated with check(
 sender=auth.uid() and not seen and exists(select from public.friendships f where f.accepted and
 ((f.sender=direct_messages.sender and f.recipient=direct_messages.recipient)
 or (f.sender=direct_messages.recipient and f.recipient=direct_messages.sender))));
create policy dm_seen on public.direct_messages for update to authenticated
 using(recipient=auth.uid() and not seen) with check(recipient=auth.uid() and seen);

create function public.dm_threads() returns table(peer uuid,latest timestamptz,unread bigint)
language sql stable security invoker set search_path='' as $$
 select case when sender=auth.uid() then recipient else sender end, max(created_at),
 count(*) filter(where recipient=auth.uid() and not seen)
 from public.direct_messages where auth.uid() in (sender,recipient) group by 1 order by 2 desc
$$;
revoke all on function public.dm_threads() from public,anon;
grant execute on function public.dm_threads() to authenticated;
alter publication supabase_realtime add table public.friendships,public.direct_messages;
