-- applied 2026-12-25 as migration votol_2_0_0_limits_and_90_day_cleanup
alter table public.votol_telemetry drop constraint votol_telemetry_payload_check;
alter table public.votol_telemetry add constraint votol_telemetry_payload_check
  check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 16384);
-- + function votol_telemetry_cleanup(), cron job 'votol-telemetry-90d' (20:23 UTC): live data older than 90 days
-- + execute on admin_votol_bulk_ota / admin_votol_fleet only for signed-in users
