create table clusters (
  id                 uuid         not null default gen_random_uuid() primary key,
  area_id            uuid         references areas(id) on delete set null,

  -- Geographic center of this cluster (derived from signals)
  center             geography(point, 4326) not null,

  -- Polygon boundary of this cluster's influence zone
  boundary           geography(polygon, 4326),

  -- The computed safety score — null means not enough data yet
  safety_score       numeric(4,2) check (safety_score >= 0 and safety_score <= 10),
  safety_level       safety_level not null default 'unknown',

  -- Aggregate counters (denormalized for fast map reads)
  signal_count       integer      not null default 0,
  contributor_count  integer      not null default 0,

  -- Most common signal category in this cluster
  dominant_category  signal_category,

  -- When the most recent signal in this cluster was submitted
  last_signal_at     timestamptz,

  -- When the safety score was last recomputed
  computed_at        timestamptz  not null default now(),

  created_at         timestamptz  not null default now()
);

-- Spatial indexes for map bounding box queries
create index idx_clusters_center   on clusters using gist(center);
create index idx_clusters_boundary on clusters using gist(boundary);

-- Partial index — only index clusters with real data for scoring queries
create index idx_clusters_active on clusters(safety_level)
  where signal_count >= 3;