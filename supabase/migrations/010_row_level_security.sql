-- ═══════════════════════════════════════════════════════════════
-- Enable RLS on every table — default deny all
-- ═══════════════════════════════════════════════════════════════
alter table profiles     enable row level security;
alter table signals      enable row level security;
alter table clusters     enable row level security;
alter table areas        enable row level security;
alter table reports      enable row level security;
alter table trust_events enable row level security;


-- ═══════════════════════════════════════════════════════════════
-- PROFILES
-- ═══════════════════════════════════════════════════════════════

-- Anyone (including unauthenticated) can read public profile data
-- This enables viewing contributor profiles on the map
create policy "profiles_select_public"
  on profiles for select
  using (true);

-- Users can only update their own profile
create policy "profiles_update_own"
  on profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    -- Prevent users from elevating themselves to moderator
    and is_moderator = (select is_moderator from profiles where id = auth.uid())
    -- Prevent users from changing their own trust score
    and trust_score = (select trust_score from profiles where id = auth.uid())
    -- Prevent users from un-banning themselves
    and is_banned = (select is_banned from profiles where id = auth.uid())
  );

-- Insert is handled by the handle_new_user() trigger (security definer)
-- No direct INSERT policy needed for regular users


-- ═══════════════════════════════════════════════════════════════
-- SIGNALS
-- ═══════════════════════════════════════════════════════════════

-- Authenticated users can read active signals
-- Note: we expose the signal data but NOT the user_id directly on the public map
-- The API layer handles anonymization for public map views
create policy "signals_select_authenticated"
  on signals for select
  to authenticated
  using (status = 'active');

-- Users can also read their own signals regardless of status
create policy "signals_select_own"
  on signals for select
  to authenticated
  using (user_id = auth.uid());

-- Moderators can read all signals including removed ones
create policy "signals_select_moderator"
  on signals for select
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and is_moderator = true
    )
  );

-- Authenticated, non-banned users can insert signals
create policy "signals_insert_authenticated"
  on signals for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and not exists (
      select 1 from profiles
      where id = auth.uid() and is_banned = true
    )
  );

-- Only moderators can update signal status
create policy "signals_update_moderator"
  on signals for update
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and is_moderator = true
    )
  )
  with check (
  exists (
    select 1
    from profiles
    where id = auth.uid()
      and is_moderator = true
  )
);

-- Signals are never deleted — no DELETE policy


-- ═══════════════════════════════════════════════════════════════
-- CLUSTERS
-- ═══════════════════════════════════════════════════════════════

-- Clusters are fully public — the map is a public product
create policy "clusters_select_public"
  on clusters for select
  using (true);

-- Only the system (service role) can write clusters
-- No INSERT/UPDATE/DELETE policies for regular users or authenticated users


-- ═══════════════════════════════════════════════════════════════
-- AREAS
-- ═══════════════════════════════════════════════════════════════

-- Areas are fully public reference data
create policy "areas_select_public"
  on areas for select
  using (true);


-- ═══════════════════════════════════════════════════════════════
-- REPORTS
-- ═══════════════════════════════════════════════════════════════

-- Users can read their own reports
create policy "reports_select_own"
  on reports for select
  to authenticated
  using (reporter_id = auth.uid());

-- Moderators can read all pending reports
create policy "reports_select_moderator"
  on reports for select
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and is_moderator = true
    )
  );

-- Authenticated non-banned users can file reports
create policy "reports_insert_authenticated"
  on reports for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and not exists (
      select 1 from profiles
      where id = auth.uid() and is_banned = true
    )
  );

-- Only moderators can update report status
create policy "reports_update_moderator"
  on reports for update
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and is_moderator = true
    )
  );


-- ═══════════════════════════════════════════════════════════════
-- TRUST EVENTS
-- ═══════════════════════════════════════════════════════════════

-- Users can read their own trust history (for their profile page)
create policy "trust_events_select_own"
  on trust_events for select
  to authenticated
  using (user_id = auth.uid());

-- Moderators can read all trust events
create policy "trust_events_select_moderator"
  on trust_events for select
  to authenticated
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and is_moderator = true
    )
  );

-- Trust events are only written by system functions (security definer)
-- No INSERT/UPDATE/DELETE policies for users