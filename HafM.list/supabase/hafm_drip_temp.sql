-- HafM.list — Drip Coffee Temp Test (built-in list 7, kind 'temp'), from Drip_coffee_temp_test.xlsx.
-- Entry statuses: {hdr: {date, time}, serial, t (°C), loc, ph: [{id,w,h}]}; Pass when t >= data.holdMin (default 85).
-- Also: the Karak Tea Checkup list (102) is hidden (archived) — its entries stay.
create or replace function public.hafm_save_checklist(p_token uuid, p_list jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token); r text := hafm_role_of(e); v_id bigint; v_data jsonb; old jsonb;
begin
  if r not in ('editor', 'admin') then raise exception 'hafm:forbidden' using errcode = 'P0001'; end if;
  if length(coalesce(p_list, '{}'::jsonb)::text) > 200000 then raise exception 'hafm:too_big' using errcode = 'P0001'; end if;
  v_id := nullif(p_list->>'id', '')::bigint;
  if v_id in (1, 2, 3, 4, 5, 7) and r <> 'admin' then raise exception 'hafm:locked_list' using errcode = 'P0001'; end if;
  if v_id is null or (v_id not in (1, 2, 3, 4, 5, 6, 7) and not exists (select 1 from hafm_checklists where id = v_id)) then v_id := nextval('hafm_checklist_id_seq'); end if;
  v_data := (p_list - 'archived') || jsonb_build_object('id', v_id);
  select data into old from hafm_checklists where id = v_id;
  if v_id = 1 and old is not null then v_data := v_data || jsonb_build_object('items', old->'items', 'slug', 'beverage', 'kind', 'fixed'); end if;
  if v_id = 3 then v_data := v_data || jsonb_build_object('kind', 'audit', 'scope', 'warehouse', 'slug', 'warehouse', 'items', '[]'::jsonb); end if;
  if v_id = 4 then v_data := v_data || jsonb_build_object('kind', 'audit', 'scope', 'branches', 'slug', 'branch-inspection', 'items', '[]'::jsonb); end if;
  if v_id = 5 then v_data := v_data || jsonb_build_object('kind', 'training', 'slug', 'training', 'items', '[]'::jsonb); end if;
  if v_id = 6 then
    v_data := v_data || jsonb_build_object('kind', 'knowledge', 'slug', 'knowledge', 'items', '[]'::jsonb, 'locked', true);
    if r <> 'admin' and old is not null then v_data := old || jsonb_build_object('weeks', coalesce(p_list->'weeks', '{}'::jsonb)); end if;
  end if;
  if v_id = 7 then v_data := v_data || jsonb_build_object('kind', 'temp', 'slug', 'drip-temp', 'items', '[]'::jsonb, 'locked', true); end if;
  insert into hafm_checklists(id, data, archived, updated_by, updated_at) values (v_id, v_data, coalesce((p_list->>'archived')::boolean, false), e, now())
  on conflict (id) do update set data = excluded.data, archived = case when v_id = 6 and r <> 'admin' then hafm_checklists.archived else excluded.archived end, updated_by = e, updated_at = now();
  return v_data || jsonb_build_object('archived', coalesce((select archived from hafm_checklists where id = v_id), false));
end $$;

create or replace function public.hafm_delete_checklist(p_token uuid, p_id bigint) returns integer
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token); r text := hafm_role_of(e); n int; c hafm_checklists;
begin
  if r not in ('editor', 'admin') then raise exception 'hafm:forbidden' using errcode = 'P0001'; end if;
  select * into c from hafm_checklists where id = p_id;
  if not found then return 0; end if;
  select count(*) into n from hafm_entries where checklist_id = p_id;
  if r <> 'admin' and (p_id in (1, 2, 3, 4, 5, 6, 7) or n > 0) then raise exception 'hafm:has_entries' using errcode = 'P0001'; end if;
  insert into hafm_trash(checklist, entries, deleted_by)
  values (c.data || jsonb_build_object('archived', c.archived),
          coalesce((select jsonb_agg(to_jsonb(x)) from hafm_entries x where x.checklist_id = p_id), '[]'::jsonb), e);
  delete from hafm_checklists where id = p_id;
  return n;
end $$;

insert into public.hafm_checklists(id, data, updated_by) values
(7, '{"id":7,"name":"Drip Coffee Temp Test","nameAr":"فحص حرارة القهوة المقطرة","kind":"temp","slug":"drip-temp","icon":"thermo","tone":"havan","locked":true,"items":[],"holdMin":85}', 'setup')
on conflict (id) do nothing;

update public.hafm_checklists set archived = true, updated_by = 'setup', updated_at = now() where id = 102;
update public.hafm_checklists set data = data || '{"name":"Products of the week","nameAr":"منتجات الأسبوع"}'::jsonb where id = 6;

grant execute on function public.hafm_save_checklist(uuid, jsonb), public.hafm_delete_checklist(uuid, bigint) to anon, authenticated;
