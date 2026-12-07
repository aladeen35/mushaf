-- HafM.list — security hardening (Dec 2026)
-- 1) PIN guessing: after 5 wrong PINs the lock grows 1 min → 2 → 4 … up to 24 h, and the count only resets on a correct PIN.
--    (Before: a 60-second lock every 5 tries, so a 4-digit PIN could be guessed in about a day.)
create or replace function public.hafm_login(p_email text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare e text := hafm_check_email(p_email); u hafm_users; f int;
begin
  select * into u from hafm_users where email = e for update;
  if not found or u.pin_hash is null then raise exception 'hafm:not_registered' using errcode = 'P0001'; end if;
  if u.lock_until is not null and u.lock_until > now() then
    raise exception 'hafm:locked:%', ceil(extract(epoch from u.lock_until - now()))::int using errcode = 'P0001';
  end if;
  if crypt(coalesce(p_pin, ''), u.pin_hash) <> u.pin_hash then
    f := coalesce(u.fails, 0) + 1;
    update hafm_users set fails = f,
      lock_until = case when f >= 5 then now() + make_interval(secs => least(60 * power(2, f - 5), 86400)) else lock_until end
    where email = e;
    return jsonb_build_object('error', 'wrong_pin');
  end if;
  return hafm_new_session(e);
end $$;

-- 2) size limits: an entry ≤ 400 KB of statuses (findings text; photos are separate), a list ≤ 200 KB
create or replace function public.hafm_save_entry(p_token uuid, p_checklist_id bigint, p_week_start date, p_branch_no integer, p_statuses jsonb, p_remarks text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token); n text; old hafm_entries; r hafm_entries;
begin
  if extract(dow from p_week_start) <> 6 then raise exception 'hafm:week_start' using errcode = 'P0001'; end if;
  if p_week_start < date '2025-01-01' or p_week_start > current_date + 7 then raise exception 'hafm:week_start' using errcode = 'P0001'; end if;
  if length(coalesce(p_statuses, '{}'::jsonb)::text) > 400000 then raise exception 'hafm:too_big' using errcode = 'P0001'; end if;
  if not exists (select 1 from hafm_checklists where id = p_checklist_id) then raise exception 'hafm:no_list' using errcode = 'P0001'; end if;
  select name into n from hafm_users where email = e;
  select * into old from hafm_entries where checklist_id = p_checklist_id and week_start = p_week_start and branch_no = p_branch_no;
  insert into hafm_entries(checklist_id, week_start, branch_no, statuses, remarks, auditor_name, auditor_email, history, updated_at)
  values (p_checklist_id, p_week_start, p_branch_no, coalesce(p_statuses, '{}'::jsonb), left(coalesce(p_remarks, ''), 2000), n, e, '[]'::jsonb, now())
  on conflict (checklist_id, week_start, branch_no) do update set statuses = excluded.statuses, remarks = excluded.remarks,
    auditor_name = excluded.auditor_name, auditor_email = excluded.auditor_email, updated_at = now(),
    history = (case when old.auditor_name is not null then (hafm_entries.history || jsonb_build_array(jsonb_build_object('auditor', old.auditor_name, 'at', old.updated_at))) else hafm_entries.history end)
  returning * into r;
  return jsonb_build_object('t', r.updated_at, 'a', r.auditor_name);
end $$;

create or replace function public.hafm_save_checklist(p_token uuid, p_list jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token); r text := hafm_role_of(e); v_id bigint; v_data jsonb; old jsonb;
begin
  if r not in ('editor', 'admin') then raise exception 'hafm:forbidden' using errcode = 'P0001'; end if;
  if length(coalesce(p_list, '{}'::jsonb)::text) > 200000 then raise exception 'hafm:too_big' using errcode = 'P0001'; end if;
  v_id := nullif(p_list->>'id', '')::bigint;
  if v_id in (1, 2, 3, 4) and r <> 'admin' then raise exception 'hafm:locked_list' using errcode = 'P0001'; end if;
  if v_id is null or (v_id not in (1, 2, 3, 4) and not exists (select 1 from hafm_checklists where id = v_id)) then v_id := nextval('hafm_checklist_id_seq'); end if;
  v_data := (p_list - 'archived') || jsonb_build_object('id', v_id);
  select data into old from hafm_checklists where id = v_id;
  if v_id = 1 and old is not null then v_data := v_data || jsonb_build_object('items', old->'items', 'slug', 'beverage', 'kind', 'fixed'); end if;
  if v_id = 3 then v_data := v_data || jsonb_build_object('kind', 'audit', 'scope', 'warehouse', 'slug', 'warehouse', 'items', '[]'::jsonb); end if;
  if v_id = 4 then v_data := v_data || jsonb_build_object('kind', 'audit', 'scope', 'branches', 'slug', 'branch-inspection', 'items', '[]'::jsonb); end if;
  insert into hafm_checklists(id, data, archived, updated_by, updated_at) values (v_id, v_data, coalesce((p_list->>'archived')::boolean, false), e, now())
  on conflict (id) do update set data = excluded.data, archived = excluded.archived, updated_by = e, updated_at = now();
  return v_data || jsonb_build_object('archived', coalesce((p_list->>'archived')::boolean, false));
end $$;

-- 3) photos: at most 400 per person per day (stops a stolen session from filling the database)
create or replace function public.hafm_put_photo(p_token uuid, p_id uuid, p_data text, p_w int, p_h int) returns boolean
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token);
begin
  if p_data is null or length(p_data) > 1500000 or p_data not like 'data:image/jpeg;base64,%' then raise exception 'hafm:bad_photo' using errcode = 'P0001'; end if;
  if (select count(*) from hafm_photos where created_by = e and created_at > now() - interval '1 day') >= 400 then
    raise exception 'hafm:too_many' using errcode = 'P0001'; end if;
  insert into hafm_photos(id, data, w, h, created_by) values (p_id, p_data, p_w, p_h, e) on conflict (id) do nothing;
  return true;
end $$;
create index if not exists hafm_photos_by_user_idx on public.hafm_photos(created_by, created_at);

-- 4) the two input checkers are only used inside other functions
revoke execute on function public.hafm_check_email(text), public.hafm_check_pin(text) from public, anon, authenticated;

grant execute on function public.hafm_login(text, text), public.hafm_save_entry(uuid, bigint, date, int, jsonb, text),
  public.hafm_save_checklist(uuid, jsonb), public.hafm_put_photo(uuid, uuid, text, int, int) to anon, authenticated;
