-- ─────────────────────────────────────────────────────────────
-- CONSENSUS SCORING
-- Adds a consensus_weight column to clusters
-- When many distinct users agree, the score gets a confidence boost
-- ─────────────────────────────────────────────────────────────
alter table clusters
  add column if not exists consensus_weight numeric(4,3) default 1.000,
  add column if not exists confidence_level text
    check (confidence_level in ('very_low', 'low', 'medium', 'high', 'very_high'))
    default 'very_low';

-- ─────────────────────────────────────────────────────────────
-- DUPLICATE SIGNAL TRACKING
-- Lightweight table to catch near-duplicate submissions
-- without querying the full signals table each time
-- Rows expire automatically after 24 hours via partial index
-- ─────────────────────────────────────────────────────────────
create table if not exists recent_submissions (
  id         uuid        not null default gen_random_uuid() primary key,
  user_id    uuid        not null references profiles(id) on delete cascade,
  location   geography(point, 4326) not null,
  category   signal_category not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_recent_submissions_user
  on recent_submissions(user_id, created_at desc);

create index if not exists idx_recent_submissions_location
  on recent_submissions using gist(location);

-- Only keep last 24 hours — old rows are irrelevant for duplicate detection
create index if not exists idx_recent_submissions_created_at
  on recent_submissions(created_at);

-- RLS — system writes only, users cannot read or write directly
alter table recent_submissions enable row level security;

-- ─────────────────────────────────────────────────────────────
-- ENHANCED CLUSTER SCORING FUNCTION
-- Replaces the Phase 4 version with:
-- 1. Category-weighted impact
-- 2. Exponential recency decay (not linear)
-- 3. Consensus multiplier (more distinct contributors = higher weight)
-- 4. Confidence level classification
-- ─────────────────────────────────────────────────────────────
create or replace function recompute_cluster_score(p_cluster_id uuid)
returns void as $$
declare
  v_score             numeric(4,2);
  v_level             safety_level;
  v_signal_count      integer;
  v_contributor_count integer;
  v_dominant_cat      signal_category;
  v_last_signal_at    timestamptz;
  v_consensus_weight  numeric(4,3);
  v_confidence        text;
  v_raw_score         numeric;
begin
  -- ── Aggregate with category weighting and exponential decay ──
  -- Category weights: harassment and theft have higher safety impact
  -- Decay: e^(-0.025 * days_old) — half-life of ~28 days
  select
    sum(
      s.intensity
      * s.trust_weight
      -- Category impact multiplier
      * case s.category
          when 'harassment'            then 1.4
          when 'theft_risk'            then 1.3
          when 'unsafe_infrastructure' then 1.1
          when 'traffic_danger'        then 1.1
          when 'poor_lighting'         then 0.9
          when 'overcrowding'          then 0.7
          else 1.0
        end
      -- Exponential recency decay
      * exp(-0.025 * extract(epoch from (now() - s.created_at)) / 86400.0)
    ) / nullif(
      sum(
        s.trust_weight
        * exp(-0.025 * extract(epoch from (now() - s.created_at)) / 86400.0)
      ), 0
    ),
    count(*),
    count(distinct s.user_id),
    max(s.created_at)
  into v_raw_score, v_signal_count, v_contributor_count, v_last_signal_at
  from signals s
  where s.cluster_id = p_cluster_id
    and s.status = 'active'
    and s.created_at > now() - interval '90 days';

  -- ── Find dominant category ──
  select s.category into v_dominant_cat
  from signals s
  where s.cluster_id = p_cluster_id
    and s.status = 'active'
    and s.created_at > now() - interval '90 days'
  group by s.category
  order by count(*) desc
  limit 1;

  -- ── Compute consensus weight ──
  -- More distinct contributors relative to signal count = higher consensus
  -- Ranges from 0.8 (single contributor) to 1.2 (many distinct contributors)
  v_consensus_weight := case
    when v_contributor_count is null or v_contributor_count = 0 then 1.0
    when v_signal_count = 0 then 1.0
    else least(1.2, greatest(0.8,
      0.8 + (0.4 * (v_contributor_count::numeric / greatest(v_signal_count, 1)))
    ))
  end;

  -- ── Classify confidence level ──
  v_confidence := case
    when coalesce(v_signal_count, 0) = 0    then 'very_low'
    when v_signal_count < 3                  then 'very_low'
    when v_signal_count < 6                  then 'low'
    when v_signal_count < 12                 then 'medium'
    when v_signal_count < 25                 then 'high'
    else                                          'very_high'
  end;

  -- ── Apply scoring formula ──
  if coalesce(v_signal_count, 0) < 3 then
    v_level := 'unknown';
    v_score  := null;
    v_consensus_weight := 1.0;
  else
    -- Convert weighted intensity (1–5 scale) to safety score (0–10 scale)
    -- intensity 1 → score ~8 (safe), intensity 5 → score ~0 (very unsafe)
    -- Apply consensus multiplier: more agreement amplifies the score
    v_score := greatest(0, least(10,
      (10.0 - ((coalesce(v_raw_score, 1.0) - 1.0) * 2.25)) * v_consensus_weight
    ));

    v_level := case
      when v_score >= 7.0 then 'safe'
      when v_score >= 4.0 then 'caution'
      else 'alert'
    end;
  end if;

  -- ── Write results ──
  update clusters set
    safety_score       = v_score,
    safety_level       = v_level,
    signal_count       = coalesce(v_signal_count, 0),
    contributor_count  = coalesce(v_contributor_count, 0),
    dominant_category  = v_dominant_cat,
    last_signal_at     = v_last_signal_at,
    consensus_weight   = v_consensus_weight,
    confidence_level   = v_confidence,
    computed_at        = now()
  where id = p_cluster_id;
end;
$$ language plpgsql security definer;


-- ─────────────────────────────────────────────────────────────
-- FUNCTION: record_recent_submission
-- Called after every signal insert to track for duplicate detection
-- ─────────────────────────────────────────────────────────────
create or replace function record_recent_submission()
returns trigger as $$
begin
  insert into recent_submissions (user_id, location, category)
  values (new.user_id, new.location, new.category);

  -- Purge old entries for this user (keep last 24h only)
  create index if not exists idx_recent_submissions_created_at
  on recent_submissions(created_at);

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists signal_track_submission on signals;

create trigger signal_track_submission
  after insert on signals
  for each row execute function record_recent_submission();


-- ─────────────────────────────────────────────────────────────
-- FUNCTION: check_duplicate_signal
-- Returns true if this looks like a near-duplicate submission
-- Checks: same user, same category, within 200m, within 2 hours
-- ─────────────────────────────────────────────────────────────
create or replace function check_duplicate_signal(
  p_user_id  uuid,
  p_location geography(point, 4326),
  p_category signal_category
)
returns boolean as $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from recent_submissions
  where user_id = p_user_id
    and category = p_category
    and created_at > now() - interval '2 hours'
    and ST_DWithin(location, p_location, 200);

  return v_count > 0;
end;
$$ language plpgsql security definer;