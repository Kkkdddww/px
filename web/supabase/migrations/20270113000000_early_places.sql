-- 사전등록에서 지도로 고른 구와 시를 저장한다. 여러 번 실행해도 된다.
-- 20270112000000_schedule.sql까지 먼저 실행해야 한다. 새 화면을 올리기 전에 실행해도 지금 사이트에 영향이 없다.
-- 새 화면은 이 파일이 있어야 사전등록을 저장한다. 꼭 이 파일을 먼저 실행하고 화면을 올린다.
-- 앞의 두 파일(20270110, 20270112)을 다시 실행했다면 이 파일도 다시 실행한다.

-- '서울 노원구', '경기 용인시 수지구'처럼 적는다 (web/src/lib/places.data.ts의 id). 지도로 고르기 전에 등록한 사람은 비어 있다.
alter table public.early_signups add column if not exists places text[] not null default '{}';
alter table public.early_signups drop constraint if exists early_signups_places_check;
alter table public.early_signups add constraint early_signups_places_check
  check (cardinality(places) <= 250 and array_position(places, null) is null and char_length(array_to_string(places, ',')) <= 4000
    and array_to_string(places, ',') ~ '^[가-힣 ,]*$');

create or replace function public.early_home() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'count', (select case when count(*) >= 20 then count(*) end from public.early_signups),
    'mine', (select jsonb_build_object('phone', phone, 'times', times, 'areas', areas, 'places', places) from public.early_signups where user_id = auth.uid()),
    'event', public.invite_open(),
    'code', (select code from public.invites where user_id = auth.uid() order by created_at, code limit 1),
    'friends', (select count(*) from public.coupons where user_id = auth.uid()),
    'coupons', (select count(*) from public.free_coupons(auth.uid())),
    'opened', exists (select 1 from public.matches where status <> 'canceled'));
$$;

drop function if exists public.save_early(text, text[], text[], text);
create or replace function public.save_early(p_phone text, p_times text[], p_areas text[], p_code text default null,
  p_places text[] default null) returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_phone  text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_new    boolean;
  v_old    uuid;
  v_id     uuid;
  v_friend uuid;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if v_phone !~ '^01[0-9]{8,9}$' then raise exception 'invalid_phone'; end if;
  v_new := not exists (select 1 from public.early_signups where user_id = v_uid or phone = v_phone);

  -- 같은 번호로 다른 기기에서 다시 등록하면 새로 고른 것만 남긴다. 로그인한 사람의 쿠폰은 번호만으로 옮기지 않는다.
  select user_id into v_old from public.early_signups where phone = v_phone and user_id <> v_uid;
  if v_old is not null then
    if public.is_guest(v_old) then perform public.move_coupons(v_old, v_uid); end if;
    delete from public.early_signups where user_id = v_old;
  end if;

  insert into public.early_signups (user_id, phone, times, areas, places)
  values (v_uid, v_phone, array(select distinct unnest(p_times)), array(select distinct unnest(p_areas)),
    -- 고른 차례를 지킨다. 예전 화면은 보내지 않는다.
    array(select p from unnest(p_places) with ordinality x(p, n) group by p order by min(n)))
  on conflict (user_id) do update set phone = excluded.phone, times = excluded.times, areas = excluded.areas, places = excluded.places, agreed_at = now()
  returning id into v_id;
  insert into public.invites (user_id) select v_uid where not exists (select 1 from public.invites where user_id = v_uid);

  if v_new and p_code is not null and public.invite_open() then
    -- 부른 사람을 잠가서 동시에 등록해도 5장을 넘지 않게 한다.
    select e.user_id into v_friend from public.early_signups e
    where e.user_id = (select user_id from public.invites where code = p_code) and e.user_id <> v_uid for update;
    if v_friend is not null and (select count(*) from public.coupons where user_id = v_friend) < 5 then
      insert into public.coupons (user_id, friend_id, friend_hash)
      values (v_friend, v_id, encode(sha256(convert_to(v_phone, 'UTF8')), 'hex'))
      on conflict (user_id, friend_hash) do nothing;
    end if;
  end if;
end;
$$;

create or replace function public.admin_early() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', e.id, 'phone', e.phone, 'times', e.times, 'areas', e.areas, 'places', e.places, 'created_at', e.created_at,
        'level', case when l.user_id is not null then jsonb_build_object('level', l.level, 'division', l.division)
                      when c.user_id is not null then jsonb_build_object('level', c.level, 'division', c.division)
                      when i.level is not null then jsonb_build_object('level', i.level, 'division', i.division) end,
        'friends', (select count(*) from public.coupons k where k.user_id = e.user_id),
        'by', (select b.phone from public.coupons k join public.early_signups b on b.user_id = k.user_id where k.friend_id = e.id limit 1))
      order by e.created_at)
    from public.early_signups e
    left join public.player_levels l on l.user_id = e.user_id
    left join public.cards c on c.user_id = e.user_id
    left join public.intros i on i.user_id = e.user_id), '[]'::jsonb);
end;
$$;

revoke all on function public.save_early(text, text[], text[], text, text[]) from public, anon, authenticated;
grant execute on function public.save_early(text, text[], text[], text, text[]) to authenticated;
