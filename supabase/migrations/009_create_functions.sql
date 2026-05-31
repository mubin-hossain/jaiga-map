-- ─────────────────────────────────────────────────────────────
-- FUNCTION: apply_trust_delta
-- Updates a user's trust score and writes an audit event
-- Called by triggers and moderation actions
-- SECURITY DEFINER: runs with elevated permissions
-- ─────────────────────────────────────────────────────────────
create or replace function apply_trust_delta(
  p_user_id     uuid,
  p_event_type  trust_event_type,
  p_delta       numeric,
  p_reference   uuid default null
)
returns void as $$
declare
  v_score_before numeric(3,2);
  v_score_after  numeric(3,2);
begin
  -- Lock the row to prevent concurrent trust score races
  select trust_score into v_score_before
  from profiles
  where id = p_user_id
  for update;

  -- Clamp new score to valid range [0.00, 1.00]
  v_score_after := greatest(0.00, least(1.00, v_score_before + p_delta));

  -- Update the profile
  update profiles
  set trust_score = v_score_after
  where id = p_user_id;

  -- Write the audit event
  insert into trust_events
    (user_id, event_type, delta, score_before, score_after, reference_id)
  values
    (p_user_id, p_event_type, p_delta, v_score_before, v_score_after, p_reference);
end;
$$ language plpgsql security definer;


-- ─────────────────────────────────────────────────────────────
-- FUNCTION: recompute_cluster_score
-- Recomputes the safety score for a cluster from its active signals
-- Called after every signal insert or status change
-- ─────────────────────────────────────────────────────────────
create or replace function recompute_cluster_score(p_cluster_id uuid)
returns void as $$
declare
  v_score            numeric(4,2);
  v_level            safety_level;
  v_signal_count     integer;
  v_contributor_count integer;
  v_dominant_cat     signal_category;
  v_last_signal_at   timestamptz;
begin
  -- Aggregate all active signals in this cluster from the last 90 days
  select
    -- Weighted average intensity, with recency decay
    -- Recency decay: each day old reduces contribution by 0.5%
    -- At 90 days, a signal contributes ~64% of its original weight
    sum(
      s.intensity * s.trust_weight *
      greatest(0.01, 1.0 - (extract(epoch from (now() - s.created_at)) / 86400.0) * 0.005)
    ) / nullif(
      sum(
        s.trust_weight *
        greatest(0.01, 1.0 - (extract(epoch from (now() - s.created_at)) / 86400.0) * 0.005)
      ), 0
    ),
    count(*),
    count(distinct s.user_id),
    max(s.created_at)
  into v_score, v_signal_count, v_contributor_count, v_last_signal_at
  from signals s
  where s.cluster_id = p_cluster_id
    and s.status = 'active'
    and s.created_at > now() - interval '90 days';

  -- Find dominant category
  select s.category into v_dominant_cat
  from signals s
  where s.cluster_id = p_cluster_id
    and s.status = 'active'
    and s.created_at > now() - interval '90 days'
  group by s.category
  order by count(*) desc
  limit 1;

  -- Determine safety level
  -- Need at least 3 signals for a meaningful score
  if v_signal_count < 3 then
    v_level := 'unknown';
    v_score  := null;
  else
    -- Convert weighted intensity (1-5 scale) to safety score (0-10 scale)
    -- intensity 1 (mild) → safety_score ~8 (mostly safe)
    -- intensity 5 (severe) → safety_score ~2 (very unsafe)
    v_score := greatest(0, least(10, 10.0 - ((v_score - 1.0) * 2.0)));

    v_level := case
      when v_score >= 7.0 then 'safe'
      when v_score >= 4.0 then 'caution'
      else 'alert'
    end;
  end if;

  -- Write results back to cluster
  update clusters set
    safety_score       = v_score,
    safety_level       = v_level,
    signal_count       = coalesce(v_signal_count, 0),
    contributor_count  = coalesce(v_contributor_count, 0),
    dominant_category  = v_dominant_cat,
    last_signal_at     = v_last_signal_at,
    computed_at        = now()
  where id = p_cluster_id;
end;
$$ language plpgsql security definer;


-- ─────────────────────────────────────────────────────────────
-- FUNCTION: find_or_create_cluster_for_signal
-- Assigns a signal to an existing nearby cluster, or creates one
-- Uses 500m radius to group nearby signals
-- ─────────────────────────────────────────────────────────────
create or replace function find_or_create_cluster_for_signal(
  p_location geography(point, 4326)
)
returns uuid as $$
declare
  v_cluster_id uuid;
  v_area_id    uuid;
begin
  -- Find the nearest cluster within 500 metres
  select id into v_cluster_id
  from clusters
  where ST_DWithin(center, p_location, 500)
  order by ST_Distance(center, p_location)
  limit 1;

  -- If none found, create a new cluster
  if v_cluster_id is null then
    -- Find the area this location belongs to
    select id into v_area_id
    from areas
    where ST_Within(p_location::geometry, boundary::geometry)
    limit 1;

    insert into clusters (center, area_id)
    values (p_location, v_area_id)
    returning id into v_cluster_id;
  end if;

  return v_cluster_id;
end;
$$ language plpgsql security definer;


-- ─────────────────────────────────────────────────────────────
-- TRIGGER: on signal insert — assign cluster, snapshot trust,
-- increment counters, trigger score recompute
-- ─────────────────────────────────────────────────────────────
create or replace function handle_signal_insert()
returns trigger as $$
declare
  v_cluster_id  uuid;
  v_trust_score numeric(3,2);
begin
  -- Get contributor's current trust score
  select trust_score into v_trust_score
  from profiles
  where id = new.user_id;

  -- Snapshot trust weight at submission time
  new.trust_weight := coalesce(v_trust_score, 0.10);

  -- Assign to a cluster
  v_cluster_id := find_or_create_cluster_for_signal(new.location);
  new.cluster_id := v_cluster_id;

  -- Increment user's signal count
  update profiles
  set signal_count = signal_count + 1
  where id = new.user_id;

  return new;
end;
$$ language plpgsql security definer;

create trigger signal_before_insert
  before insert on signals
  for each row execute function handle_signal_insert();


-- After insert: recompute the cluster score
create or replace function handle_signal_after_insert()
returns trigger as $$
begin
  perform recompute_cluster_score(new.cluster_id);
  return new;
end;
$$ language plpgsql security definer;

create trigger signal_after_insert
  after insert on signals
  for each row execute function handle_signal_after_insert();


-- ─────────────────────────────────────────────────────────────
-- TRIGGER: on signal status change — recompute cluster score
-- Fires when a signal is removed or placed under review
-- ─────────────────────────────────────────────────────────────
create or replace function handle_signal_status_change()
returns trigger as $$
begin
  if old.status != new.status then
    perform recompute_cluster_score(new.cluster_id);
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger signal_status_changed
  after update of status on signals
  for each row execute function handle_signal_status_change();


-- ─────────────────────────────────────────────────────────────
-- FUNCTION: handle_new_account_trust
-- Assigns initial trust event when profile is created
-- ─────────────────────────────────────────────────────────────
create or replace function handle_new_account_trust()
returns trigger as $$
begin
  insert into trust_events
    (user_id, event_type, delta, score_before, score_after)
  values
    (new.id, 'account_created', 0.10, 0.00, 0.10);
  return new;
end;
$$ language plpgsql security definer;

create trigger profile_created_trust
  after insert on profiles
  for each row execute function handle_new_account_trust();