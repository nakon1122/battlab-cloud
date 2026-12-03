-- 1) the command table refused the cloud tune / BMS commands that votol_send_command allows
alter table public.votol_commands drop constraint votol_commands_cmd_check;
alter table public.votol_commands add constraint votol_commands_cmd_check check (cmd = any (array[
  'wifi_add','wifi_remove','wifi_scan','ota_check','ota_install','restart',
  'params_get','params_read','params_write','params_restore','bms_get','bms_read','bms_write']));

-- 2) version helper: '1.9.2' -> 1009002
create or replace function public.votol_ver_num(v text) returns integer language sql immutable as $$
  select coalesce((m[1])::int*1000000 + (m[2])::int*1000 + (m[3])::int, 0)
    from (select regexp_match(coalesce(v,''), '(\d+)\.(\d+)\.(\d+)') m) x $$;

-- 3) site setting votol_auto_ota {on}
create or replace function public.admin_set_site_setting(p_key text, p_value jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare me uuid := public.admin_super_check(); v jsonb;
begin
  if p_key = 'votol_template' then
    if coalesce(p_value->>'active','') not in ('carbon','pitwall') then raise exception 'unknown template'; end if;
    v := jsonb_build_object('active', p_value->>'active', 'templates', jsonb_build_array('carbon','pitwall'));
  elsif p_key = 'votol_auto_ota' then
    if jsonb_typeof(p_value->'on') <> 'boolean' then raise exception 'bad value'; end if;
    v := jsonb_build_object('on', (p_value->>'on')::boolean);
  else
    raise exception 'unknown setting';
  end if;
  insert into public.site_settings(key, value, updated_at, updated_by) values (p_key, v, now(), me)
  on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = me;
  perform public.admin_note('site_setting', p_key, v);
  return v;
end $function$;

-- 4) fleet view for the back office
create or replace function public.admin_votol_fleet()
 returns jsonb language plpgsql stable security definer set search_path to 'public', 'auth' as $function$
begin
  perform public.admin_check();
  return jsonb_build_object(
    'latest', (select value || jsonb_build_object('at', updated_at) from public.site_settings where key = 'votol_fw_latest'),
    'auto', (select value || jsonb_build_object('at', updated_at, 'by', (select email from auth.users where id = s.updated_by)) from public.site_settings s where key = 'votol_auto_ota'),
    'devices', (select coalesce(jsonb_agg(x order by (x->>'last') desc nulls last), '[]'::jsonb) from (
      select jsonb_build_object('id', d.id, 'name', coalesce(d.display_name, d.label), 'email', u.email,
        'last', t.received_at, 'online', t.received_at > now() - interval '90 seconds',
        'fw', t.payload->>'firmware', 'board', t.payload->>'board', 'rpm', t.rpm, 'speed', t.payload->'speed_kmh',
        'uptime', t.payload->'uptime_s', 'ota_state', t.payload->'ota_state', 'ota_msg', t.payload->>'ota_msg',
        'ota_progress', t.payload->'ota_progress',
        'cmd', (select jsonb_build_object('status', c.status, 'result', c.result, 'at', c.created_at, 'auto', c.args ? 'auto')
                  from public.votol_commands c where c.device_id = d.id and c.cmd = 'ota_install' order by c.created_at desc limit 1)) x
        from public.votol_devices d
        left join auth.users u on u.id = d.owner_id
        left join lateral (select received_at, rpm, payload from public.votol_telemetry v
                            where v.device_id = d.id order by received_at desc limit 1) t on true) s));
end $function$;

-- 5) bulk install (super admin)
create or replace function public.admin_votol_bulk_ota(p_ids uuid[])
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare me uuid := public.admin_super_check(); d uuid; out jsonb := '[]'::jsonb; cid uuid;
begin
  if p_ids is null or cardinality(p_ids) = 0 or cardinality(p_ids) > 200 then raise exception 'pick 1-200 modules'; end if;
  foreach d in array p_ids loop
    if not exists (select 1 from public.votol_devices where id = d) then
      out := out || jsonb_build_object('id', d, 'ok', false, 'error', 'module not found'); continue;
    end if;
    update public.votol_commands set status = 'expired' where device_id = d and status = 'queued' and cmd = 'ota_install';
    insert into public.votol_commands (device_id, cmd, args, created_by) values (d, 'ota_install', '{"by":"admin"}', me) returning id into cid;
    out := out || jsonb_build_object('id', d, 'ok', true, 'cmd', cid);
  end loop;
  perform public.admin_note('votol_bulk_ota', null, jsonb_build_object('ids', to_jsonb(p_ids)));
  return out;
end $function$;

-- 6) automatic updates: every 5 minutes (pg_cron)
--    * reads version.json of the update server (pg_net, answer picked up on the next run)
--    * when votol_auto_ota.on: online module, parked 5 min (0 rpm, 0 km/h), running 3+ min
--      (clock set, so the board can reach GitHub), its board type is in version.json, older
--      firmware, firmware 1.7.0+ (takes cloud commands), no update tried in the last 6 hours
create or replace function public.votol_auto_ota_tick()
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare s jsonb; r record; j jsonb; ver text; keys jsonb; a jsonb; admin_id uuid; n integer := 0; d record;
begin
  select value into s from public.site_settings where key = 'votol_fw_latest';
  s := coalesce(s, '{}'::jsonb);
  if s ? 'req' then
    select status_code, content into r from net._http_response where id = (s->>'req')::bigint;
    if found then
      if r.status_code = 200 then
        begin
          j := r.content::jsonb; ver := j->>'version';
          select coalesce(jsonb_agg(k), '[]'::jsonb) into keys from jsonb_object_keys(j) k where jsonb_typeof(j->k) = 'object' and (j->k) ? 'file';
          if public.votol_ver_num(ver) > 0 then
            s := jsonb_build_object('version', ver, 'boards', keys, 'notes', left(coalesce(j->>'notes',''), 160), 'fetched', now());
          end if;
        exception when others then s := s - 'req';
        end;
      end if;
      s := s - 'req' - 'req_at';
    elsif (s->>'req_at')::timestamptz < now() - interval '10 minutes' then
      s := s - 'req' - 'req_at';
    end if;
  end if;
  if not (s ? 'req') and coalesce((s->>'fetched')::timestamptz, 'epoch') < now() - interval '30 minutes' then
    s := s || jsonb_build_object('req', net.http_get('https://raw.githubusercontent.com/nakon1122/votol-monitor/firmware-build/firmware/version.json'), 'req_at', now());
  end if;
  insert into public.site_settings(key, value, updated_at) values ('votol_fw_latest', s, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();

  select value, updated_by into a, admin_id from public.site_settings where key = 'votol_auto_ota';
  if a is null or not coalesce((a->>'on')::boolean, false) or public.votol_ver_num(s->>'version') = 0 then return 0; end if;
  for d in
    select v.id, t.payload->>'board' board, t.payload->>'firmware' fw
      from public.votol_devices v
      join lateral (select received_at, rpm, payload from public.votol_telemetry x
                     where x.device_id = v.id order by received_at desc limit 1) t on true
     where v.owner_id is not null and v.conflict is null
       and t.received_at > now() - interval '60 seconds'
       and coalesce((t.payload->>'uptime_s')::numeric, 0) >= 180
       and public.votol_ver_num(t.payload->>'firmware') >= 1007000
       and public.votol_ver_num(t.payload->>'firmware') < public.votol_ver_num(s->>'version')
       and (s->'boards') ? (t.payload->>'board')
       and not ((t.payload->>'board') = 'cyd35' and public.votol_ver_num(t.payload->>'firmware') = 1009000)  -- 1.9.0 CYD: one app slot, USB only
       and coalesce((t.payload->>'ota_state')::int, 0) not in (1, 2, 3)
       and (select count(*) from public.votol_telemetry x where x.device_id = v.id and x.received_at > now() - interval '5 minutes') >= 20
       and not exists (select 1 from public.votol_telemetry x where x.device_id = v.id and x.received_at > now() - interval '5 minutes'
                        and (coalesce(x.rpm, 0) <> 0 or coalesce((x.payload->>'speed_kmh')::numeric, 0) > 0.5))
       and not exists (select 1 from public.votol_commands c where c.device_id = v.id and c.cmd = 'ota_install'
                        and c.created_at > now() - interval '6 hours')
  loop
    insert into public.votol_commands (device_id, cmd, args, created_by)
    values (d.id, 'ota_install', jsonb_build_object('auto', true, 'to', s->>'version'), admin_id);
    n := n + 1;
  end loop;
  return n;
end $function$;
revoke execute on function public.votol_auto_ota_tick() from public, anon, authenticated;
revoke execute on function public.admin_votol_bulk_ota(uuid[]) from anon;
revoke execute on function public.admin_votol_fleet() from anon;

select cron.schedule('votol-auto-ota', '*/5 * * * *', 'select public.votol_auto_ota_tick()');
