-- HafM.list — photo inspections: the warehouse task (3) and the branch photo inspection (4).
-- Findings live in hafm_entries.statuses ({hdr, f: [...]}); photos (JPEG data URLs ≤ 1280 px) live here and are read
-- only through the two functions below, with a valid session token (same model as every other hafm_ table).
create table if not exists public.hafm_photos (
  id uuid primary key,
  data text not null check (length(data) <= 1500000 and data like 'data:image/jpeg;base64,%'),
  w int, h int,
  created_by text not null,
  created_at timestamptz not null default now()
);
alter table public.hafm_photos enable row level security;
revoke all on public.hafm_photos from anon, authenticated;

create or replace function public.hafm_put_photo(p_token uuid, p_id uuid, p_data text, p_w int, p_h int) returns boolean
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token);
begin
  if p_data is null or length(p_data) > 1500000 or p_data not like 'data:image/jpeg;base64,%' then raise exception 'hafm:bad_photo' using errcode = 'P0001'; end if;
  insert into hafm_photos(id, data, w, h, created_by) values (p_id, p_data, p_w, p_h, e) on conflict (id) do nothing;
  return true;
end $$;

create or replace function public.hafm_get_photos(p_token uuid, p_ids uuid[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token);
begin
  if coalesce(array_length(p_ids, 1), 0) > 60 then raise exception 'hafm:too_many' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'data', data, 'w', w, 'h', h)) from hafm_photos where id = any(p_ids)), '[]'::jsonb);
end $$;

-- built-in lists 1–4 (admins edit / restore them under the same id); the two inspection tasks keep their type
create or replace function public.hafm_save_checklist(p_token uuid, p_list jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := hafm_session_email(p_token); r text := hafm_role_of(e); v_id bigint; v_data jsonb; old jsonb;
begin
  if r not in ('editor', 'admin') then raise exception 'hafm:forbidden' using errcode = 'P0001'; end if;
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

insert into public.hafm_checklists(id, data, updated_by) values
(3, '{"id":3,"name":"Warehouse Inspection","nameAr":"فحص المستودعات","kind":"audit","scope":"warehouse","slug":"warehouse","icon":"box","tone":"havan","locked":true,"items":[],"sites":[{"no":901,"name":"Riyadh Warehouse","nameAr":"مستودع الرياض","cityEn":"Riyadh","cityAr":"الرياض"}]}', 'setup'),
(4, '{"id":4,"name":"Branch Quality Inspection","nameAr":"الفحص الشامل للفروع بالصور","kind":"audit","scope":"branches","slug":"branch-inspection","icon":"shield","tone":"teal","locked":true,"items":[]}', 'setup')
on conflict (id) do nothing;

grant execute on function public.hafm_put_photo(uuid, uuid, text, int, int), public.hafm_get_photos(uuid, uuid[]),
  public.hafm_save_checklist(uuid, jsonb) to anon, authenticated;
