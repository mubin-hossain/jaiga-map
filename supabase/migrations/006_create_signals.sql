create table signals (
  id              uuid             not null default gen_random_uuid() primary key,

  -- The contributor — set null on deletion (preserves cluster data)
  user_id         uuid             references profiles(id) on delete set null,

  -- Which cluster this signal belongs to (assigned on write by trigger)
  cluster_id      uuid             references clusters(id) on delete set null,

  -- Signal content
  category        signal_category  not null,
  intensity       integer          not null check (intensity between 1 and 5),
  description     text             check (char_length(description) <= 500),

  -- Location stored as geography point
  location        geography(point, 4326) not null,
  -- Human-readable address (reverse geocoded on write)
  location_label  text,

  -- Lifecycle
  status          signal_status    not null default 'active',

  -- Trust weight snapshot — captured at submission time
  -- This freezes the contributor's trust score at the moment of contribution
  -- Prevents retroactive trust manipulation
  trust_weight    numeric(3,2)     not null check (trust_weight >= 0 and trust_weight <= 1),

  -- No updated_at — signals are append-only
  created_at      timestamptz      not null default now()
);

-- Spatial index — the most critical index in the entire database
-- Powers: "find all signals within this bounding box"
create index idx_signals_location on signals using gist(location);

-- Status index — most queries filter on status = 'active'
create index idx_signals_status on signals(status);

-- User index — for profile pages ("show my signals")
create index idx_signals_user_id on signals(user_id);

-- Cluster index — for cluster score recomputation
create index idx_signals_cluster_id on signals(cluster_id);

-- Time-based index — recency decay queries
create index idx_signals_created_at on signals(created_at desc);

-- Compound index for the most common query pattern
create index idx_signals_active_recent
  on signals(cluster_id, created_at desc)
  where status = 'active';