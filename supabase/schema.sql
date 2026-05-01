-- ============================================
-- My Street - Supabase Database Schema
-- Run this in: Supabase Dashboard > SQL Editor
-- ============================================

-- Enable UUID extension (usually already enabled)
create extension if not exists "uuid-ossp";

-- ============================================
-- PROFILES
-- ============================================
create table profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  name text,
  address text,
  bio text,
  email text,
  helps_given integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at();

-- ============================================
-- SKILLS
-- ============================================
create table skills (
  id uuid default uuid_generate_v4() primary key,
  profile_id uuid references profiles(id) on delete cascade not null,
  skill_name text not null,
  created_at timestamptz default now() not null
);

-- ============================================
-- AVAILABILITY
-- ============================================
create table availability (
  id uuid default uuid_generate_v4() primary key,
  profile_id uuid references profiles(id) on delete cascade not null,
  day_label text not null,   -- e.g. 'Mon', 'Sat'
  slot_label text not null,  -- e.g. 'Morning (8-12)'
  created_at timestamptz default now() not null
);

-- ============================================
-- REQUESTS
-- ============================================
create table requests (
  id uuid default uuid_generate_v4() primary key,
  posted_by uuid references profiles(id) on delete cascade not null,
  title text not null,
  description text not null,
  skill_needed text,
  status text default 'open' not null check (status in ('open', 'matched', 'completed')),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create trigger requests_updated_at
  before update on requests
  for each row execute function update_updated_at();

-- ============================================
-- OFFERS
-- ============================================
create table offers (
  id uuid default uuid_generate_v4() primary key,
  request_id uuid references requests(id) on delete cascade not null,
  volunteer_id uuid references profiles(id) on delete cascade not null,
  message text,
  status text default 'pending' not null check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz default now() not null,
  unique(request_id, volunteer_id)
);

-- ============================================
-- HELPER FUNCTION: increment helps_given
-- ============================================
create or replace function increment_helps_given(user_id uuid)
returns void as $$
begin
  update profiles set helps_given = helps_given + 1 where id = user_id;
end;
$$ language plpgsql security definer;

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Profiles: anyone in the app can read, only you can write yours
alter table profiles enable row level security;
create policy "Public profiles are viewable by authenticated users"
  on profiles for select to authenticated using (true);
create policy "Users can insert their own profile"
  on profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users can update their own profile"
  on profiles for update to authenticated using (auth.uid() = id);

-- Skills: anyone can read, only owner can write
alter table skills enable row level security;
create policy "Skills viewable by authenticated users"
  on skills for select to authenticated using (true);
create policy "Users can manage their own skills"
  on skills for all to authenticated using (auth.uid() = profile_id);

-- Availability: anyone can read, only owner can write
alter table availability enable row level security;
create policy "Availability viewable by authenticated users"
  on availability for select to authenticated using (true);
create policy "Users can manage their own availability"
  on availability for all to authenticated using (auth.uid() = profile_id);

-- Requests: anyone can read, owner can write
alter table requests enable row level security;
create policy "Requests viewable by authenticated users"
  on requests for select to authenticated using (true);
create policy "Users can insert their own requests"
  on requests for insert to authenticated with check (auth.uid() = posted_by);
create policy "Request owners can update their requests"
  on requests for update to authenticated using (auth.uid() = posted_by);

-- Offers: anyone can read, volunteer can insert/delete their own
alter table offers enable row level security;
create policy "Offers viewable by authenticated users"
  on offers for select to authenticated using (true);
create policy "Volunteers can insert their own offers"
  on offers for insert to authenticated with check (auth.uid() = volunteer_id);
create policy "Volunteers can update their own offers"
  on offers for update to authenticated using (auth.uid() = volunteer_id);
create policy "Volunteers can delete their own offers"
  on offers for delete to authenticated using (auth.uid() = volunteer_id);
-- Request owners can also update offer status (to accept/decline)
create policy "Request owners can update offer status"
  on offers for update to authenticated
  using (
    exists (
      select 1 from requests
      where requests.id = offers.request_id
      and requests.posted_by = auth.uid()
    )
  );
