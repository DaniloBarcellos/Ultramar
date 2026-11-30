-- Ultramar: base do banco (v1). Sem assinatura e sem repasse a artistas.
-- Visitante (anon) só lê. Toda escrita exige login e passa por RLS.
begin;

-- O Supabase costuma liberar tudo em "public" para a API. Aqui começa fechado.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- Funções internas: este schema não é exposto pela API.
create schema private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- ============ TABELAS ============

-- Dados públicos da conta. Conta real: id = auth.users.id.
-- Artista de domínio público não tem login (auth_user_id nulo).
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete cascade,
  kind text not null default 'common' check (kind in ('common', 'artist', 'public_domain')),
  name text not null check (char_length(btrim(name)) between 1 and 30),
  bio text not null default '' check (char_length(bio) <= 100),
  avatar_path text check (avatar_path !~ '^[a-z]+:'),
  followers_count integer not null default 0 check (followers_count >= 0),
  created_at timestamptz not null default now(),
  check ((auth_user_id is null) = (kind = 'public_domain')),
  check (auth_user_id is null or auth_user_id = id)
);

-- Preferências: só o dono lê.
create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  hide_sensitive boolean not null default true
);

create table public.categories (
  id smallint generated always as identity primary key,
  name text not null unique
);

create table public.tags (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 30 and name = btrim(name))
);
create unique index tags_name_unique on public.tags (lower(name));

create table public.artworks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 35),
  description text not null default '' check (char_length(description) <= 400),
  is_sensitive boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'removed')),
  tag_id bigint references public.tags (id) on delete set null,
  rating_count integer not null default 0,
  rating_sum integer not null default 0,
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create index artworks_owner_idx on public.artworks (owner_id);
create index artworks_recent_idx on public.artworks (published_at desc) where status = 'published';
create index artworks_tag_idx on public.artworks (tag_id);

-- Só caminhos do R2, nunca URL. position 1..15 garante o máximo de 15 imagens.
create table public.artwork_images (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  position smallint not null check (position between 1 and 15),
  path text not null unique check (path !~ '^[a-z]+:'),
  thumb_path text not null unique check (thumb_path !~ '^[a-z]+:'),
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  unique (artwork_id, position)
);

create table public.artwork_categories (
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  category_id smallint not null references public.categories (id),
  primary key (artwork_id, category_id)
);
create index artwork_categories_category_idx on public.artwork_categories (category_id);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followed_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);
create index follows_followed_idx on public.follows (followed_id);

create table public.ratings (
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  primary key (artwork_id, user_id)
);
create index ratings_user_idx on public.ratings (user_id);

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id)
);
create index favorites_artwork_idx on public.favorites (artwork_id);

-- Post 24h
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 25),
  body text not null check (char_length(btrim(body)) between 1 and 400),
  is_removed boolean not null default false,
  likes integer not null default 0,
  dislikes integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index posts_owner_idx on public.posts (owner_id, expires_at desc);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 300),
  likes integer not null default 0,
  dislikes integer not null default 0,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
create index post_comments_user_idx on public.post_comments (user_id);

create table public.post_reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  primary key (post_id, user_id)
);
create index post_reactions_user_idx on public.post_reactions (user_id);

create table public.comment_reactions (
  comment_id uuid not null references public.post_comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  primary key (comment_id, user_id)
);
create index comment_reactions_user_idx on public.comment_reactions (user_id);

-- Denúncias: na v1 a moderação lê pelo painel do Supabase.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  artwork_id uuid references public.artworks (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  reason text not null check (reason in ('wrong_category', 'inappropriate', 'ai_generated', 'other')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(artwork_id, post_id) = 1),
  unique (reporter_id, artwork_id),
  unique (reporter_id, post_id)
);
create index reports_artwork_idx on public.reports (artwork_id);
create index reports_post_idx on public.reports (post_id);

create table public.medals (
  id text primary key,
  label text not null,
  color_hex text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$')
);

create table public.user_medals (
  user_id uuid not null references public.profiles (id) on delete cascade,
  medal_id text not null references public.medals (id),
  granted_at timestamptz not null default now(),
  primary key (user_id, medal_id)
);

-- Apagar a linha não apaga o arquivo: o servidor esvazia esta fila no R2.
create table private.r2_delete_queue (
  id bigint generated always as identity primary key,
  path text not null,
  created_at timestamptz not null default now()
);

-- ============ FUNÇÕES E TRIGGERS ============

create function private.is_artist() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and kind = 'artist');
$$;

-- Visitante nunca vê conteúdo sensível. Logado: conforme a preferência.
create function private.shows_sensitive() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select not hide_sensitive from public.user_settings where user_id = auth.uid()), false);
$$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, auth_user_id, name)
  values (new.id, new.id, coalesce(
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 30), ''),
    'Novo usuário'));
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.count_followers() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set followers_count = followers_count + 1 where id = new.followed_id;
  else
    update public.profiles set followers_count = followers_count - 1 where id = old.followed_id;
  end if;
  return null;
end $$;
create trigger follows_count after insert or delete on public.follows
  for each row execute function private.count_followers();

create function private.count_ratings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    update public.artworks set rating_count = rating_count - 1, rating_sum = rating_sum - old.stars
      where id = old.artwork_id;
  end if;
  if tg_op <> 'DELETE' then
    update public.artworks set rating_count = rating_count + 1, rating_sum = rating_sum + new.stars
      where id = new.artwork_id;
  end if;
  return null;
end $$;
create trigger ratings_count after insert or update or delete on public.ratings
  for each row execute function private.count_ratings();

create function private.count_post_reactions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    update public.posts set likes = likes - (old.value = 1)::int, dislikes = dislikes - (old.value = -1)::int
      where id = old.post_id;
  end if;
  if tg_op <> 'DELETE' then
    update public.posts set likes = likes + (new.value = 1)::int, dislikes = dislikes + (new.value = -1)::int
      where id = new.post_id;
  end if;
  return null;
end $$;
create trigger post_reactions_count after insert or update or delete on public.post_reactions
  for each row execute function private.count_post_reactions();

create function private.count_comment_reactions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    update public.post_comments set likes = likes - (old.value = 1)::int, dislikes = dislikes - (old.value = -1)::int
      where id = old.comment_id;
  end if;
  if tg_op <> 'DELETE' then
    update public.post_comments set likes = likes + (new.value = 1)::int, dislikes = dislikes + (new.value = -1)::int
      where id = new.comment_id;
  end if;
  return null;
end $$;
create trigger comment_reactions_count after insert or update or delete on public.comment_reactions
  for each row execute function private.count_comment_reactions();

create function private.limit_categories() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- A trava evita que dois envios simultâneos passem de 5.
  perform 1 from public.artworks where id = new.artwork_id for update;
  if (select count(*) from public.artwork_categories where artwork_id = new.artwork_id) >= 5 then
    raise exception 'Limite de 5 categorias por obra' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger artwork_categories_limit before insert on public.artwork_categories
  for each row execute function private.limit_categories();

create function private.limit_active_posts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profiles where id = new.owner_id for update;
  if exists (select 1 from public.posts where owner_id = new.owner_id and expires_at > now()) then
    raise exception 'Já existe um Post 24h ativo' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger posts_one_active before insert on public.posts
  for each row execute function private.limit_active_posts();

create function private.queue_r2_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.r2_delete_queue (path) values (old.path), (old.thumb_path);
  return null;
end $$;
create trigger artwork_images_queue_delete after delete on public.artwork_images
  for each row execute function private.queue_r2_delete();

-- Chamadas pelo app (rpc).
create function public.become_artist() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set kind = 'artist' where id = auth.uid() and kind = 'common';
end $$;

create function public.publish_artwork(p_artwork_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.artworks
    where id = p_artwork_id and owner_id = auth.uid() and status = 'draft' for update;
  if not found then
    raise exception 'Obra não encontrada ou não pode ser publicada' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.artwork_images where artwork_id = p_artwork_id) then
    raise exception 'A obra precisa de pelo menos 1 imagem' using errcode = 'check_violation';
  end if;
  update public.artworks set status = 'published', published_at = now() where id = p_artwork_id;
end $$;

-- ============ PERMISSÕES ============

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema private from public;
revoke all on function public.become_artist(), public.publish_artwork(uuid) from public, anon, authenticated;
grant execute on function private.is_artist(), private.shows_sensitive() to anon, authenticated;
grant execute on function public.become_artist(), public.publish_artwork(uuid) to authenticated;
grant all on all tables in schema public to service_role;
grant all on all tables in schema private to service_role;

grant select on public.profiles, public.categories, public.tags, public.artworks, public.artwork_images,
  public.artwork_categories, public.posts, public.post_comments, public.medals, public.user_medals
  to anon, authenticated;
grant select on public.user_settings, public.follows, public.ratings, public.favorites,
  public.post_reactions, public.comment_reactions to authenticated;

-- Colunas fora destas listas (kind, status, contadores, expires_at...) não são editáveis pelo app.
grant update (name, bio) on public.profiles to authenticated;
grant update (theme, hide_sensitive) on public.user_settings to authenticated;
grant insert (name) on public.tags to authenticated;
grant insert (owner_id, title, description, is_sensitive, tag_id) on public.artworks to authenticated;
grant update (title, description, is_sensitive, tag_id) on public.artworks to authenticated;
grant delete on public.artworks to authenticated;
grant insert (artwork_id, category_id), delete on public.artwork_categories to authenticated;
grant insert (follower_id, followed_id), delete on public.follows to authenticated;
grant insert (artwork_id, user_id, stars), update (stars), delete on public.ratings to authenticated;
grant insert (user_id, artwork_id), delete on public.favorites to authenticated;
grant insert (owner_id, title, body) on public.posts to authenticated;
grant insert (post_id, user_id, body) on public.post_comments to authenticated;
grant insert (post_id, user_id, value), update (value), delete on public.post_reactions to authenticated;
grant insert (comment_id, user_id, value), update (value), delete on public.comment_reactions to authenticated;
grant insert (reporter_id, artwork_id, post_id, reason) on public.reports to authenticated;

-- ============ RLS ============

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.artworks enable row level security;
alter table public.artwork_images enable row level security;
alter table public.artwork_categories enable row level security;
alter table public.follows enable row level security;
alter table public.ratings enable row level security;
alter table public.favorites enable row level security;
alter table public.posts enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_reactions enable row level security;
alter table public.comment_reactions enable row level security;
alter table public.reports enable row level security;
alter table public.medals enable row level security;
alter table public.user_medals enable row level security;
alter table private.r2_delete_queue enable row level security;

create policy read_all on public.profiles for select to anon, authenticated using (true);
create policy read_all on public.categories for select to anon, authenticated using (true);
create policy read_all on public.tags for select to anon, authenticated using (true);
create policy read_all on public.medals for select to anon, authenticated using (true);
create policy read_all on public.user_medals for select to anon, authenticated using (true);

create policy update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy read_own on public.user_settings for select to authenticated
  using (user_id = (select auth.uid()));
create policy update_own on public.user_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy artist_creates on public.tags for insert to authenticated
  with check ((select private.is_artist()));

create policy read_visible on public.artworks for select to anon, authenticated using (
  owner_id = (select auth.uid())
  or (status = 'published' and (not is_sensitive or (select private.shows_sensitive()))));
create policy artist_creates on public.artworks for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_artist()));
create policy owner_updates on public.artworks for update to authenticated
  using (owner_id = (select auth.uid()) and status <> 'removed') with check (owner_id = (select auth.uid()));
create policy owner_deletes on public.artworks for delete to authenticated
  using (owner_id = (select auth.uid()) and status <> 'removed');

-- As subconsultas abaixo já respeitam a RLS de artworks/posts de quem chama.
create policy read_visible on public.artwork_images for select to anon, authenticated
  using (exists (select 1 from public.artworks a where a.id = artwork_id));

create policy read_visible on public.artwork_categories for select to anon, authenticated
  using (exists (select 1 from public.artworks a where a.id = artwork_id));
create policy owner_adds on public.artwork_categories for insert to authenticated with check (exists (
  select 1 from public.artworks a
  where a.id = artwork_id and a.owner_id = (select auth.uid()) and a.status <> 'removed'));
create policy owner_removes on public.artwork_categories for delete to authenticated using (exists (
  select 1 from public.artworks a
  where a.id = artwork_id and a.owner_id = (select auth.uid()) and a.status <> 'removed'));

create policy read_own on public.follows for select to authenticated using (follower_id = (select auth.uid()));
create policy follow on public.follows for insert to authenticated with check (
  follower_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = followed_id and p.kind <> 'common'));
create policy unfollow on public.follows for delete to authenticated using (follower_id = (select auth.uid()));

create policy read_own on public.ratings for select to authenticated using (user_id = (select auth.uid()));
create policy rate on public.ratings for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.artworks a
    where a.id = artwork_id and a.status = 'published' and a.owner_id <> (select auth.uid())));
create policy change_own on public.ratings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy delete_own on public.ratings for delete to authenticated using (user_id = (select auth.uid()));

create policy read_own on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy favorite on public.favorites for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.artworks a where a.id = artwork_id and a.status = 'published'));
create policy delete_own on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

create policy read_active on public.posts for select to anon, authenticated
  using (expires_at > now() and not is_removed);
create policy artist_creates on public.posts for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_artist()));

create policy read_visible on public.post_comments for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy comment on public.post_comments for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));

create policy read_own on public.post_reactions for select to authenticated using (user_id = (select auth.uid()));
create policy react on public.post_reactions for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy change_own on public.post_reactions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy delete_own on public.post_reactions for delete to authenticated using (user_id = (select auth.uid()));

create policy read_own on public.comment_reactions for select to authenticated using (user_id = (select auth.uid()));
create policy react on public.comment_reactions for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.post_comments c where c.id = comment_id));
create policy change_own on public.comment_reactions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.post_comments c where c.id = comment_id));
create policy delete_own on public.comment_reactions for delete to authenticated using (user_id = (select auth.uid()));

create policy report on public.reports for insert to authenticated with check (
  reporter_id = (select auth.uid())
  and (artwork_id is null or exists (select 1 from public.artworks a where a.id = artwork_id))
  and (post_id is null or exists (select 1 from public.posts p where p.id = post_id)));

-- ============ DADOS FIXOS ============

insert into public.categories (name) values
  ('Pintura'), ('Desenho'), ('Digital'), ('Suspense'), ('Comédia'), ('Inspirador'), ('Fotografia'),
  ('Drama'), ('Aventura'), ('Tutorial'), ('Tranquilo'), ('Arte abstrata'), ('Espiritualidade'),
  ('Infantil'), ('Natureza e animais'), ('Interativo'), ('Experimental');

insert into public.medals (id, label, color_hex) values
  ('explorer_bronze', 'Explorador Bronze', '#CD7F32'),
  ('first_favorite', 'Primeiro Favorito', '#E05A97'),
  ('art_patron', 'Mecenas da Arte', '#F4C430'),
  ('verified_creator', 'Artista Verificado', '#38BDF8'),
  ('rising_star', 'Estrela em Ascensão', '#A855F7'),
  ('master_illustrator', 'Mestre Ilustrador', '#10B981'),
  ('first_login', 'Primeiro Acesso', '#467DD1');

commit;
