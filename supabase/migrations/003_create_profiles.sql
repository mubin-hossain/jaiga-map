create table profiles (
  -- Links to Supabase Auth — same UUID, cascades on user deletion
  id             uuid        references auth.users(id) on delete cascade primary key,
  username       text        unique not null,
  display_name   text,
  avatar_url     text,
  bio            text,

  -- Trust system
  trust_score    numeric(3,2) not null default 0.10
                   check (trust_score >= 0.00 and trust_score <= 1.00),
  is_verified    boolean     not null default false,
  is_moderator   boolean     not null default false,
  is_banned      boolean     not null default false,

  -- Denormalized counter — updated by trigger, avoids expensive COUNT queries
  signal_count   integer     not null default 0,

  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Index for username lookups (login, profile pages)
create index idx_profiles_username on profiles(username);

-- Index for moderator queries
create index idx_profiles_is_moderator on profiles(is_moderator) where is_moderator = true;

-- Automatically update updated_at on every row change
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at();

-- Automatically create a profile when a new auth user signs up
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    -- Generate a username from email prefix + random suffix
    lower(split_part(new.email, '@', 1)) || '_' || substr(md5(random()::text), 1, 4),
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();