-- 사전등록에 주로 뛰는 동네(시군구)와 테스트 경기 참가 여부를 더한다. 여러 번 실행해도 된다.
-- 20270111000000_coupon_box.sql까지 먼저 실행해야 한다. 새 화면을 올리기 전에 실행해도 지금 사이트에 영향이 없다.
-- 새 화면은 이 파일이 있어야 사전등록을 저장한다. 꼭 이 파일을 먼저 실행하고 화면을 올린다.

alter table public.early_signups add column if not exists sido text check (char_length(sido) between 2 and 4);
alter table public.early_signups add column if not exists sigungu text check (char_length(sigungu) between 2 and 8);
alter table public.early_signups add column if not exists test boolean not null default false; -- 테스트 경기를 열면 먼저 연락받기
alter table public.early_signups drop constraint if exists early_signups_region_check;
alter table public.early_signups add constraint early_signups_region_check check ((sido is null) = (sigungu is null)); -- 예전에 등록한 사람은 둘 다 null

-- 친구 초대 이벤트는 사전등록을 받는 1월 말까지 연다. 쿠폰 기한은 그대로다.
create or replace function public.invite_open() returns boolean
language sql stable set search_path = public
as $$ select now() < '2027-02-01 00:00+09'::timestamptz; $$;

-- player: 선수 등록(농구 카드)을 했는지, near: 내 동네에 등록한 선수 수
create or replace function public.early_home() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'count', (select case when count(*) >= 20 then count(*) end from public.early_signups),
    'mine', (select jsonb_build_object('phone', phone, 'times', times, 'areas', areas, 'sido', sido, 'sigungu', sigungu, 'test', test)
             from public.early_signups where user_id = auth.uid()),
    'player', exists (select 1 from public.cards where user_id = auth.uid()),
    'near', (select count(*) from public.cards c join public.early_signups e on e.sido = c.sido and e.sigungu = c.sigungu
             where e.user_id = auth.uid() and not c.hidden),
    'event', public.invite_open(),
    'code', (select code from public.invites where user_id = auth.uid() order by created_at, code limit 1),
    'friends', (select count(*) from public.coupons where user_id = auth.uid()),
    'coupons', (select count(*) from public.free_coupons(auth.uid())));
$$;

-- 동네와 테스트 경기를 받는다. 예전 화면은 이 값을 보내지 않으므로, 없으면 저장된 것을 그대로 둔다.
drop function if exists public.save_early(text, text[], text[], text);
create or replace function public.save_early(p_phone text, p_times text[], p_areas text[], p_code text default null,
  p_sido text default null, p_sigungu text default null, p_test boolean default null) returns void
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

  insert into public.early_signups as e (user_id, phone, times, areas, sido, sigungu, test)
  values (v_uid, v_phone, array(select distinct unnest(p_times)), array(select distinct unnest(p_areas)), p_sido, p_sigungu, coalesce(p_test, false))
  on conflict (user_id) do update set phone = excluded.phone, times = excluded.times, areas = excluded.areas, agreed_at = now(),
    sido = coalesce(p_sido, e.sido), sigungu = coalesce(p_sigungu, e.sigungu), test = coalesce(p_test, e.test)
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

-- 운영자: 등록한 사람. 동네, 테스트 경기 참가 여부를 더했다.
create or replace function public.admin_early() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', e.id, 'phone', e.phone, 'times', e.times, 'areas', e.areas, 'created_at', e.created_at,
        'sido', e.sido, 'sigungu', e.sigungu, 'test', e.test,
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

-- 운영자: 체육관을 먼저 알아볼 동네. people은 사전등록과 선수 등록을 둘 다 한 사람을 한 번만 센 수.
create or replace function public.admin_regions() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object('sido', r.sido, 'sigungu', r.sigungu, 'people', r.people, 'early', r.early, 'players', r.players)
      order by r.people desc, r.early desc, r.sido, r.sigungu)
    from (
      select x.sido, x.sigungu, count(distinct x.user_id) as people,
        count(*) filter (where x.early) as early, count(*) filter (where not x.early) as players
      from (
        select user_id, sido, sigungu, true as early from public.early_signups where sigungu is not null
        union all
        select user_id, sido, sigungu, false from public.cards where not hidden) x
      group by x.sido, x.sigungu) r), '[]'::jsonb);
end;
$$;

revoke all on function public.early_home(), public.invite_open(), public.admin_early(), public.admin_regions(),
  public.save_early(text, text[], text[], text, text, text, boolean)
from public, anon, authenticated;
grant execute on function public.early_home() to anon, authenticated;
grant execute on function public.admin_early(), public.admin_regions(),
  public.save_early(text, text[], text[], text, text, text, boolean) to authenticated;
