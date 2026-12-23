-- edit_own_source checks the authenticated author and excludes hidden posts.
grant update (title, description, category) on public.posts to authenticated;
