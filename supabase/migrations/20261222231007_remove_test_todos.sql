do $$
begin
  lock table public.todos in access exclusive mode;
  if (select count(*) from public.todos) <> 1 or not exists (select from public.todos where title='PS2 HUB')
     or (select count(*) from information_schema.columns where table_schema='public' and table_name='todos') <> 1 then
    raise exception 'Unexpected changes to todos';
  end if;
  drop table public.todos restrict;
end $$;
