-- Only the confirmed, pinned account can be the administrator. Display names are mutable.
create table public.hub_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 team_role text not null check(team_role in ('admin','moderator','staff')),
 check((team_role='admin')=(user_id='6f7ebc28-81e9-4db9-8c59-c7f20759055e'::uuid))
);
alter table public.hub_roles enable row level security;
revoke all on public.hub_roles from public,anon,authenticated;
do $$
begin
 if not exists(select from auth.users u join public.profiles p on p.user_id=u.id
  where u.id='6f7ebc28-81e9-4db9-8c59-c7f20759055e' and u.email_confirmed_at is not null
  and u.deleted_at is null and lower(trim(p.display_name))='bigevil') then
  raise exception 'Administrator identity changed';
 end if;
 insert into public.hub_roles values ('6f7ebc28-81e9-4db9-8c59-c7f20759055e','admin');
 insert into public.hub_roles select id,raw_app_meta_data->>'role' from auth.users
 where raw_app_meta_data->>'role' in ('staff','moderator') and deleted_at is null on conflict do nothing;
end $$;

create function public.my_hub_role() returns text language sql stable security definer set search_path='' as $$
 select coalesce((select team_role from public.hub_roles where user_id=auth.uid()),'member')
$$;
create function public.admin_set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if public.my_hub_role()<>'admin' or target=auth.uid() or new_role is null
 or new_role not in ('staff','moderator','member') or not exists(
 select from auth.users where id=target and email_confirmed_at is not null and deleted_at is null
 ) then raise insufficient_privilege; end if;
 if new_role='member' then
   delete from public.hub_roles where user_id=target;
 else
   insert into public.hub_roles values(target,new_role)
   on conflict(user_id) do update set team_role=excluded.team_role;
 end if;
end $$;
create function public.admin_posts() returns table(id uuid,title text,owner_id uuid,hidden boolean,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if public.my_hub_role()<>'admin' then raise insufficient_privilege; end if;
 return query select p.id,p.title,p.owner_id,p.hidden,p.created_at from public.posts p order by p.created_at desc,p.id;
end $$;
create function public.admin_visibility(target uuid, hide boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if public.my_hub_role()<>'admin' then raise insufficient_privilege; end if;
 update public.posts set hidden=hide where id=target;
 if not found then raise no_data_found; end if;
end $$;
revoke all on function public.my_hub_role(),public.admin_set_role(uuid,text),public.admin_posts(),public.admin_visibility(uuid,boolean) from public,anon;
grant execute on function public.my_hub_role(),public.admin_set_role(uuid,text),public.admin_posts(),public.admin_visibility(uuid,boolean) to authenticated;

create or replace function public.community_members()
returns table(user_id uuid, display_name text, team_role text, is_modder boolean)
language sql stable security definer set search_path='' as $$
 select u.id,coalesce(p.display_name,'Player '||left(u.id::text,8)),coalesce(r.team_role,'member'),
 exists(select from public.posts m where m.owner_id=u.id and not m.hidden and m.category in ('Mods','Recomps'))
 from auth.users u left join public.profiles p on p.user_id=u.id
 left join public.hub_roles r on r.user_id=u.id
 where u.email_confirmed_at is not null and u.deleted_at is null order by u.id
$$;
alter policy chat_remove on public.chat_messages using (
 user_id=auth.uid() or (select public.my_hub_role()) in ('admin','moderator','staff')
);
alter policy view_reports on public.reports using (
 user_id=auth.uid() or (select public.my_hub_role()) in ('admin','moderator')
);
create or replace function public.review_report(report uuid, hide boolean) returns void language plpgsql security definer set search_path='' as $$
declare r public.reports;
begin
 if public.my_hub_role() not in ('admin','moderator') then raise insufficient_privilege; end if;
 select * into strict r from public.reports where id=report and state='open' for update;
 if hide then
  update public.posts set hidden=true where id=r.post_id;
  update public.comments set hidden=true where id=r.comment_id;
 end if;
 update public.reports set state=case when hide then 'hidden' else 'dismissed' end where id=r.id;
end $$;
