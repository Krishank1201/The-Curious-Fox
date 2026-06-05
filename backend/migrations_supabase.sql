-- Supabase SQL migration for The Curious Fox

-- 1) profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  primary key (id)
);

-- 2) chats
create table if not exists public.chats (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  mode text not null default 'dr_fox',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 3) messages
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  chat_id uuid references public.chats(id) on delete cascade,
  role text not null,
  content text,
  sources jsonb,
  created_at timestamp with time zone default now()
);

-- 4) uploaded_sources
create table if not exists public.uploaded_sources (
  id uuid default gen_random_uuid() primary key,
  chat_id uuid references public.chats(id) on delete cascade,
  source_type text,
  source_name text,
  source_url text,
  created_at timestamp with time zone default now()
);

-- Indexes
create index if not exists idx_chats_user_updated on public.chats (user_id, updated_at desc);
create index if not exists idx_messages_chat_created on public.messages (chat_id, created_at asc);
