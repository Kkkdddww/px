-- 첫 매치를 올린 적이 있는지 첫 화면에 알려 준다(opened). 여러 번 실행해도 된다.
-- 20270110000000_early.sql을 다시 실행했다면 이 파일도 다시 실행한다.
-- 취소한 매치만 있으면 아직 안 연 것으로 본다.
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
