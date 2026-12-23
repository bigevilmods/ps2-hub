alter table public.posts
  drop constraint posts_category_check,
  add constraint posts_category_check check (
    category in ('Mods','Texturas','Ferramentas','Código','Modelos','Áudio','Tutoriais','Recomps')
  );
