-- MovieChat initial schema
-- Apply in Supabase SQL editor or via Supabase CLI migration command.

create extension if not exists "pgcrypto";

create table if not exists public.chat_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id text primary key,
  session_id text not null references public.chat_sessions(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  payload_json jsonb,
  request_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.movies (
  id text primary key,
  canonical_title text not null,
  release_year integer,
  overview text,
  poster_url text,
  backdrop_url text,
  rating numeric(3,1),
  runtime_minutes integer,
  genres_json jsonb not null default '[]'::jsonb,
  external_ids_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_movies (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  movie_id text not null references public.movies(id) on delete cascade,
  tags_json jsonb not null default '[]'::jsonb,
  saved_at timestamptz not null default now(),
  unique(user_id, movie_id)
);

create table if not exists public.provider_cache (
  id text primary key,
  cache_key text not null unique,
  source text not null,
  response_json jsonb not null,
  status text not null check (status in ('success','stale','failed')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chat_sessions_user_updated
  on public.chat_sessions(user_id, updated_at desc);

create index if not exists idx_chat_messages_session_created
  on public.chat_messages(session_id, created_at asc);

create index if not exists idx_movies_title_year
  on public.movies(canonical_title, release_year);

create index if not exists idx_saved_movies_user_saved
  on public.saved_movies(user_id, saved_at desc);

create index if not exists idx_provider_cache_expires
  on public.provider_cache(expires_at);

alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.movies enable row level security;
alter table public.saved_movies enable row level security;

-- Sessions: owner only
create policy if not exists "sessions_select_own"
  on public.chat_sessions for select
  using (auth.uid() = user_id);

create policy if not exists "sessions_insert_own"
  on public.chat_sessions for insert
  with check (auth.uid() = user_id);

create policy if not exists "sessions_update_own"
  on public.chat_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Messages: user can access messages through owned session
create policy if not exists "messages_select_own"
  on public.chat_messages for select
  using (exists (
    select 1 from public.chat_sessions s
    where s.id = chat_messages.session_id and s.user_id = auth.uid()
  ));

create policy if not exists "messages_insert_own"
  on public.chat_messages for insert
  with check (exists (
    select 1 from public.chat_sessions s
    where s.id = chat_messages.session_id and s.user_id = auth.uid()
  ));

-- Movies: readable by authenticated users
create policy if not exists "movies_select_authenticated"
  on public.movies for select
  using (auth.role() = 'authenticated');

-- Saved movies: owner only
create policy if not exists "saved_movies_select_own"
  on public.saved_movies for select
  using (auth.uid() = user_id);

create policy if not exists "saved_movies_insert_own"
  on public.saved_movies for insert
  with check (auth.uid() = user_id);

create policy if not exists "saved_movies_delete_own"
  on public.saved_movies for delete
  using (auth.uid() = user_id);

-- provider_cache is service-only; do not grant anon/auth policies.
