-- Signal categories — what kind of safety issue is being reported
create type signal_category as enum (
  'poor_lighting',
  'harassment',
  'unsafe_infrastructure',
  'theft_risk',
  'traffic_danger',
  'overcrowding',
  'other'
);

-- Signal lifecycle status — signals are never deleted, only transitioned
create type signal_status as enum (
  'active',      -- visible, included in cluster scoring
  'under_review',-- flagged, temporarily excluded from scoring
  'removed',     -- moderation decision: permanently excluded
  'expired'      -- older than retention window, excluded from scoring
);

-- Safety level derived from cluster score
create type safety_level as enum (
  'safe',       -- score 7.0–10.0
  'caution',    -- score 4.0–6.9
  'alert',      -- score 0.0–3.9
  'unknown'     -- insufficient data (fewer than 3 active signals)
);

-- Why a report was filed
create type report_reason as enum (
  'false_information',
  'targets_individual',
  'hate_speech',
  'spam',
  'off_topic',
  'other'
);

-- Moderation workflow status for reports
create type report_status as enum (
  'pending',
  'reviewed_dismissed',  -- moderator reviewed, no action taken
  'reviewed_actioned'    -- moderator reviewed, signal was removed
);

-- What caused a trust score change
create type trust_event_type as enum (
  'account_created',         -- initial score assigned
  'email_verified',          -- user verified email
  'signal_validated',        -- signal agreed with by community
  'signal_removed',          -- signal removed by moderation
  'report_filed_valid',      -- user filed a report that was actioned
  'report_filed_dismissed',  -- user filed a report that was dismissed
  'manual_adjustment'        -- moderator manually adjusted score
);