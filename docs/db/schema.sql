-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create profiles table
create table if not exists profiles (
  id uuid references auth.users on delete cascade not null primary key,
  username text unique,
  avatar_url text,
  status text default 'Hey there! I am using WhatsApp.',
  last_seen timestamp with time zone default timezone('utc'::text, now()),
  is_online boolean default false,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Create rooms table
create table if not exists rooms (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  name text, -- Null for one-on-one chats
  description text,
  type text check (type in ('private', 'group')) not null,
  image_url text,
  last_message text,
  last_message_at timestamp with time zone default timezone('utc'::text, now()),
  pinned_message_id uuid
);

-- Create room_participants table
create table if not exists room_participants (
  room_id uuid references rooms on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()),
  is_admin boolean default false,
  is_archived boolean default false,
  is_pinned boolean default false,
  is_muted boolean default false,
  primary key (room_id, user_id)
);

-- Create messages table
create table if not exists messages (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  room_id uuid references rooms on delete cascade not null,
  sender_id uuid references profiles(id) on delete cascade not null,
  content text,
  type text check (type in ('text', 'image', 'video', 'audio', 'document', 'poll')) default 'text',
  media_url text,
  file_name text,
  file_size integer,
  duration_seconds integer,
  reply_to_id uuid references messages(id) on delete set null,
  reactions jsonb default '{}'::jsonb,
  starred_by uuid[] default array[]::uuid[],
  is_pinned boolean default false,
  edited_at timestamp with time zone,
  deleted_for_everyone boolean default false,
  deleted_for uuid[] default array[]::uuid[],
  forwarded boolean default false,
  status text check (status in ('sent', 'delivered', 'read')) default 'sent'
);

-- Create status_updates table (24-hour WhatsApp Status)
create table if not exists status_updates (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  type text check (type in ('text', 'image')) default 'text',
  content text not null,
  background_color text default '#075e54',
  caption text,
  viewed_by uuid[] default array[]::uuid[],
  created_at timestamp with time zone default timezone('utc'::text, now()),
  expires_at timestamp with time zone default timezone('utc'::text, now() + interval '24 hours')
);

-- Helper function to break RLS recursion on room_participants
create or replace function public.get_my_room_ids()
returns setof uuid
language sql
security definer
stable
as $$
  select room_id from public.room_participants where user_id = auth.uid();
$$;

-- Enable Row Level Security
alter table profiles enable row level security;
alter table rooms enable row level security;
alter table room_participants enable row level security;
alter table messages enable row level security;
alter table status_updates enable row level security;

-- Profiles Policies
create policy "Public profiles are viewable by everyone"
  on profiles for select using ( true );

create policy "Users can insert own profile"
  on profiles for insert with check ( auth.uid() = id );

create policy "Users can update own profile"
  on profiles for update using ( auth.uid() = id );

-- Rooms Policies
create policy "Users can view rooms they belong to"
  on rooms for select using ( id in ( select public.get_my_room_ids() ) );

create policy "Authenticated users can create rooms"
  on rooms for insert with check ( auth.role() = 'authenticated' );

create policy "Participants can update their rooms"
  on rooms for update using ( id in ( select public.get_my_room_ids() ) );

-- Room Participants Policies
create policy "Users can view participants of rooms they belong to"
  on room_participants for select using ( room_id in ( select public.get_my_room_ids() ) );

create policy "Authenticated users can add participants"
  on room_participants for insert with check ( auth.role() = 'authenticated' );

create policy "Users can update own participant settings"
  on room_participants for update using ( auth.uid() = user_id );

create policy "Users can leave rooms or admins can remove"
  on room_participants for delete using (
    auth.uid() = user_id or exists (
      select 1 from room_participants rp
      where rp.room_id = room_participants.room_id
      and rp.user_id = auth.uid()
      and rp.is_admin = true
    )
  );

-- Messages Policies
create policy "Users can view messages in their rooms"
  on messages for select using ( room_id in ( select public.get_my_room_ids() ) );

create policy "Users can insert messages in their rooms"
  on messages for insert with check (
    auth.uid() = sender_id and room_id in ( select public.get_my_room_ids() )
  );

create policy "Participants can update messages in their rooms"
  on messages for update using ( room_id in ( select public.get_my_room_ids() ) );

create policy "Senders can delete their own messages"
  on messages for delete using ( auth.uid() = sender_id );

-- Status Updates Policies
create policy "Status updates are viewable by authenticated users"
  on status_updates for select using ( auth.role() = 'authenticated' );

create policy "Users can create own status updates"
  on status_updates for insert with check ( auth.uid() = user_id );

create policy "Users can update status views"
  on status_updates for update using ( auth.role() = 'authenticated' );

create policy "Users can delete own status updates"
  on status_updates for delete using ( auth.uid() = user_id );

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable Realtime on messages, rooms, and profiles
-- Run in Supabase SQL editor:
-- alter publication supabase_realtime add table messages;
-- alter publication supabase_realtime add table rooms;
-- alter publication supabase_realtime add table profiles;

-- Storage Bucket Setup:
-- Create a public bucket named 'media' in Supabase Storage.
-- Policy: Give read access to everyone, write access to authenticated users.
