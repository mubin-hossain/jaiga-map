-- Enable PostGIS for geographic data types and spatial queries
create extension if not exists postgis;

-- Enable pgcrypto for gen_random_uuid() — used on all primary keys
create extension if not exists pgcrypto;

-- Enable pg_trgm for fast text search on signal descriptions and area names
create extension if not exists pg_trgm;