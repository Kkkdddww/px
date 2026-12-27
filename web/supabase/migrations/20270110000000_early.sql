-- 시즌 1 사전등록: 원하는 시간과 동네, 문자 받을 번호. 여러 번 실행해도 된다.
-- 20270109000000_levels.sql을 먼저 실행해야 한다. 새 화면을 올리기 전에 실행해도 지금 사이트에 영향이 없다.

create table if not exists public.early_signups (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references auth.users (id) on delete cascade,
  phone      text not null unique check (phone ~ '^01[0-9]{8,9}$'),
  times      text[] not null check (cardinality(times) between 1 and 5 and times <@ array['weeknight', 'sat_day', 'sat_night', 'sun_day', 'sun_night']),
  areas      text[] not null check (cardinality(areas) between 1 and 6 and areas <@ array['southeast', 'southwest', 'west', 'center', 'east', 'north']),
  agreed_at  timestamptz not null default now(), -- 문자 받기와 개인정보 수집에 동의한 때
  created_at timestamptz not null default now()
);
alter table public.early_signups enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
revoke all on public.early_signups from anon, authenticated;

-- 첫 화면: 내가 등록한 것과 모인 사람 수. 20명이 되기 전에는 수를 알려 주지 않는다.
create or replace function public.early_home() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'count', (select case when count(*) >= 20 then count(*) end from public.early_signups),
    'mine', (select jsonb_build_object('phone', phone, 'times', times, 'areas', areas) from public.early_signups where user_id = auth.uid()));
$$;

-- 같은 번호로 다른 기기에서 다시 등록하면 새로 고른 것만 남긴다.
create or replace function public.save_early(p_phone text, p_times text[], p_areas text[]) returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if v_phone !~ '^01[0-9]{8,9}$' then raise exception 'invalid_phone'; end if;
  delete from public.early_signups where phone = v_phone and user_id <> v_uid;
  insert into public.early_signups (user_id, phone, times, areas)
  values (v_uid, v_phone, array(select distinct unnest(p_times)), array(select distinct unnest(p_areas)))
  on conflict (user_id) do update set phone = excluded.phone, times = excluded.times, areas = excluded.areas, agreed_at = now();
end;
$$;

create or replace function public.leave_early() returns void
language sql security definer set search_path = public
as $$ delete from public.early_signups where user_id = auth.uid(); $$;

-- 운영자: 등록한 사람. 레벨은 매치 화면과 같은 순서로 고른다.
create or replace function public.admin_early() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', e.id, 'phone', e.phone, 'times', e.times, 'areas', e.areas, 'created_at', e.created_at,
        'level', case when l.user_id is not null then jsonb_build_object('level', l.level, 'division', l.division)
                      when c.user_id is not null then jsonb_build_object('level', c.level, 'division', c.division)
                      when i.level is not null then jsonb_build_object('level', i.level, 'division', i.division) end)
      order by e.created_at)
    from public.early_signups e
    left join public.player_levels l on l.user_id = e.user_id
    left join public.cards c on c.user_id = e.user_id
    left join public.intros i on i.user_id = e.user_id), '[]'::jsonb);
end;
$$;

-- 운영자: "그만"이라고 답장한 사람 빼기
create or replace function public.admin_drop_early(p_id uuid) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  delete from public.early_signups where id = p_id;
end;
$$;

-- 로그인하면 사전등록도 옮긴다 (20270107000000_kakao_login.sql의 함수에 더했다).
create or replace function public.login_finish(p_code uuid) returns boolean
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_old uuid;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if public.is_guest(v_uid) then raise exception 'login_required'; end if;
  delete from public.login_moves
  where code_hash = encode(sha256(convert_to(p_code::text, 'UTF8')), 'hex') and expires_at > now()
  returning user_id into v_old;
  if v_old is null or v_old = v_uid or not public.is_guest(v_old) then return false; end if;

  -- 매치: 같은 매치에 두 계정이 다 신청했으면 카카오 계정 것만 둔다.
  update public.match_signups x set user_id = v_uid
  where x.user_id = v_old
    and (x.status not in ('waiting', 'sent', 'paid')
      or not exists (select 1 from public.match_signups y
                     where y.match_id = x.match_id and y.user_id = v_uid and y.status in ('waiting', 'sent', 'paid')));
  update public.player_levels set user_id = v_uid
  where user_id = v_old and not exists (select 1 from public.player_levels where user_id = v_uid);

  -- 농구 카드: 한 사람에 한 장. 카카오 계정에 이미 있으면 그걸 쓰고, 이 기기의 카드는 지도에서 내린다.
  update public.cards set user_id = v_uid
  where user_id = v_old and not exists (select 1 from public.cards where user_id = v_uid);
  update public.cards set is_public = false where user_id = v_old;

  -- 사전등록: 이 기기에서 방금 한 것을 남긴다.
  if exists (select 1 from public.early_signups where user_id = v_old) then
    delete from public.early_signups where user_id = v_uid;
    update public.early_signups set user_id = v_uid where user_id = v_old;
  end if;

  -- 코트 지도
  update public.checkins set user_id = v_uid where user_id = v_old;
  update public.plans x set user_id = v_uid
  where x.user_id = v_old
    and not exists (select 1 from public.plans y where y.court_id = x.court_id and y.planned_at = x.planned_at and y.user_id = v_uid);
  update public.feedback x set user_id = v_uid
  where x.user_id = v_old and not exists (select 1 from public.feedback y where y.checkin_id = x.checkin_id and y.user_id = v_uid);
  update public.device_trust n set score = least(n.score, o.score), updated_at = now() -- 로그인으로 점수를 되돌리지 못하게
  from public.device_trust o where n.user_id = v_uid and o.user_id = v_old;
  update public.device_trust set user_id = v_uid
  where user_id = v_old and not exists (select 1 from public.device_trust where user_id = v_uid);
  return true;
end;
$$;

revoke all on function public.early_home(), public.save_early(text, text[], text[]), public.leave_early(), public.admin_early(), public.admin_drop_early(uuid)
from public, anon, authenticated;
grant execute on function public.early_home() to anon, authenticated;
grant execute on function public.save_early(text, text[], text[]), public.leave_early(), public.admin_early(), public.admin_drop_early(uuid) to authenticated;
