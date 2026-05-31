create table areas (
  id          uuid        not null default gen_random_uuid() primary key,
  name        text        not null,
  -- URL-safe identifier: 'dhanmondi', 'gulshan-2', 'mirpur-10'
  slug        text        not null unique,
  city        text        not null,
  country     char(2)     not null default 'BD',

  -- Geographic data stored as GEOGRAPHY type (uses metres, not degrees)
  boundary    geography(polygon, 4326),
  center      geography(point, 4326),

  created_at  timestamptz not null default now()
);

-- Spatial index — enables fast "is this point inside this area" queries
create index idx_areas_boundary on areas using gist(boundary);
create index idx_areas_center   on areas using gist(center);
create index idx_areas_city     on areas(city);