create table reports (
  id           uuid          not null default gen_random_uuid() primary key,

  reporter_id  uuid          references profiles(id) on delete set null,
  signal_id    uuid          not null references signals(id) on delete cascade,

  reason       report_reason not null,
  -- Optional context from the reporter
  description  text          check (char_length(description) <= 300),

  status       report_status not null default 'pending',

  -- Moderator who reviewed (null until reviewed)
  reviewed_by  uuid          references profiles(id) on delete set null,
  reviewed_at  timestamptz,

  created_at   timestamptz   not null default now(),

  -- A user can only report a specific signal once
  unique(reporter_id, signal_id)
);

create index idx_reports_status    on reports(status) where status = 'pending';
create index idx_reports_signal_id on reports(signal_id);
create index idx_reports_reporter  on reports(reporter_id);