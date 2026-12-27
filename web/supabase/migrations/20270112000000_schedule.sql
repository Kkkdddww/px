-- 1월 사전등록, 2월 테스트 매치, 3월 정식 오픈 일정에 맞춘다. 여러 번 실행해도 된다.
-- 새 화면을 올리기 전에 실행한다. 지금 사이트에는 영향이 없다.
-- 20270110000000_early.sql을 다시 실행했다면 이 파일도 다시 실행한다.

-- 평일 낮(weekday)을 고를 수 있게 한다.
alter table public.early_signups drop constraint if exists early_signups_times_check;
alter table public.early_signups add constraint early_signups_times_check check (cardinality(times) between 1 and 6 and times <@
  array['weekday', 'weeknight', 'sat_day', 'sat_night', 'sun_day', 'sun_night']);

-- 친구 초대 이벤트는 사전등록 기간(1월 31일)까지 연다.
create or replace function public.invite_open() returns boolean
language sql stable set search_path = public
as $$ select now() < '2027-02-01 00:00+09'::timestamptz; $$;

-- 첫 매치를 올린 적이 있는지(opened) 첫 화면에 알려 준다. 취소한 매치만 있으면 아직 안 연 것으로 본다.
create or replace function public.early_home() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'count', (select case when count(*) >= 20 then count(*) end from public.early_signups),
    'mine', (select jsonb_build_object('phone', phone, 'times', times, 'areas', areas) from public.early_signups where user_id = auth.uid()),
    'event', public.invite_open(),
    'code', (select code from public.invites where user_id = auth.uid() order by created_at, code limit 1),
    'friends', (select count(*) from public.coupons where user_id = auth.uid()),
    'coupons', (select count(*) from public.free_coupons(auth.uid())),
    'opened', exists (select 1 from public.matches where status <> 'canceled'));
$$;
