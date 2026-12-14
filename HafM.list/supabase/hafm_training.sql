-- HafM.list — Training Efficiency audit (built-in list 5).
-- Entries use the usual hafm_entries row; statuses = {hdr, d: [departments], emp: {dept: {id, name}}, a: {'dept.area': {kg, ng, c, ph}}}.
-- Departments and areas live in the app (training-data.js, from Training_Efficiency_Audit_May_2026.xlsx); the list keeps its type.
create or replace function public.hafm_save_checklist(p_token uuid, p_list jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token); r text := hafm_role_of(e); v_id bigint; v_data jsonb; old jsonb;
begin
  if r not in ('editor', 'admin') then raise exception 'hafm:forbidden' using errcode = 'P0001'; end if;
  if length(coalesce(p_list, '{}'::jsonb)::text) > 200000 then raise exception 'hafm:too_big' using errcode = 'P0001'; end if;
  v_id := nullif(p_list->>'id', '')::bigint;
  if v_id in (1, 2, 3, 4, 5) and r <> 'admin' then raise exception 'hafm:locked_list' using errcode = 'P0001'; end if;
  if v_id is null or (v_id not in (1, 2, 3, 4, 5) and not exists (select 1 from hafm_checklists where id = v_id)) then v_id := nextval('hafm_checklist_id_seq'); end if;
  v_data := (p_list - 'archived') || jsonb_build_object('id', v_id);
  select data into old from hafm_checklists where id = v_id;
  if v_id = 1 and old is not null then v_data := v_data || jsonb_build_object('items', old->'items', 'slug', 'beverage', 'kind', 'fixed'); end if;
  if v_id = 3 then v_data := v_data || jsonb_build_object('kind', 'audit', 'scope', 'warehouse', 'slug', 'warehouse', 'items', '[]'::jsonb); end if;
  if v_id = 4 then v_data := v_data || jsonb_build_object('kind', 'audit', 'scope', 'branches', 'slug', 'branch-inspection', 'items', '[]'::jsonb); end if;
  if v_id = 5 then v_data := v_data || jsonb_build_object('kind', 'training', 'slug', 'training', 'items', '[]'::jsonb); end if;
  insert into hafm_checklists(id, data, archived, updated_by, updated_at) values (v_id, v_data, coalesce((p_list->>'archived')::boolean, false), e, now())
  on conflict (id) do update set data = excluded.data, archived = excluded.archived, updated_by = e, updated_at = now();
  return v_data || jsonb_build_object('archived', coalesce((p_list->>'archived')::boolean, false));
end $$;

insert into public.hafm_checklists(id, data, updated_by) values
(5, '{"id":5,"name":"Training Efficiency","nameAr":"كفاءة التدريب","kind":"training","slug":"training","icon":"users","tone":"havan","locked":true,"items":[]}', 'setup')
on conflict (id) do nothing;

grant execute on function public.hafm_save_checklist(uuid, jsonb) to anon, authenticated;
