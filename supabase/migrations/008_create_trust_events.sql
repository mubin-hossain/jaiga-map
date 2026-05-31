create table trust_events (
  id            uuid              not null default gen_random_uuid() primary key,
  user_id       uuid              not null references profiles(id) on delete cascade,
  event_type    trust_event_type  not null,

  -- The change in trust score (positive or negative)
  delta         numeric(4,3)      not null,

  -- Score before and after — makes the audit trail human-readable
  score_before  numeric(3,2)      not null,
  score_after   numeric(3,2)      not null,

  -- What caused this event (signal_id or report_id)
  reference_id  uuid,

  created_at    timestamptz       not null default now()
);

-- Index for user trust history page
create index idx_trust_events_user_id on trust_events(user_id, created_at desc);