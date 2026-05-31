-- ─────────────────────────────────────────────────────────────
-- Rate limit check: max 3 signals per user per hour
-- Returns true if user is within limits, false if exceeded
-- ─────────────────────────────────────────────────────────────
create or replace function check_signal_rate_limit(p_user_id uuid)
returns boolean as $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from signals
  where user_id = p_user_id
    and created_at > now() - interval '1 hour';

  return v_count < 3;
end;
$$ language plpgsql security definer;


-- ─────────────────────────────────────────────────────────────
-- Rate limit check: max 5 reports per user per 24 hours
-- ─────────────────────────────────────────────────────────────
create or replace function check_report_rate_limit(p_user_id uuid)
returns boolean as $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from reports
  where reporter_id = p_user_id
    and created_at > now() - interval '24 hours';

  return v_count < 5;
end;
$$ language plpgsql security definer;


-- ─────────────────────────────────────────────────────────────
-- Add rate limit check to signal insert policy
-- Amend the existing policy to include the rate limit check
-- ─────────────────────────────────────────────────────────────
drop policy if exists "signals_insert_authenticated" on signals;

create policy "signals_insert_authenticated"
  on signals for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and not exists (
      select 1 from profiles
      where id = auth.uid() and is_banned = true
    )
    and check_signal_rate_limit(auth.uid())
  );