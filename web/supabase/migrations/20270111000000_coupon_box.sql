-- 쿠폰함과, 돈 내는 화면에서 쿠폰 쓰기·빼기. 여러 번 실행해도 된다.
-- 20270110000000_early.sql을 먼저 실행해야 한다. 새 화면을 올리기 전에 실행해도 지금 사이트에 영향이 없다.

-- 내 쿠폰 모두. state: free(쓸 수 있음), used(신청에 씀), expired(기한이 지남)
create or replace function public.my_coupons() returns jsonb
language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by array_position(array['free', 'used', 'expired'], x.state), x.expires_at, x.created_at), '[]'::jsonb)
  from (
    select c.id, c.amount, c.expires_at, c.created_at,
      case when f.id is not null then 'free'
           when s.status in ('sent', 'paid') or (s.status = 'waiting' and s.hold_until > now()) then 'used'
           else 'expired' end as state,
      case when f.id is null then m.id end as match_id,
      case when f.id is null then m.starts_at end as match_at
    from public.coupons c
    left join public.free_coupons(auth.uid()) f on f.id = c.id
    left join public.match_signups s on s.id = c.signup_id
    left join public.matches m on m.id = s.match_id
    where c.user_id = auth.uid()) x;
$$;

-- 돈을 보내기 전에 쿠폰을 쓰거나 뺀다. 낼 돈은 항상 matches.fee - match_signups.discount.
create or replace function public.match_coupon(p_id text, p_use boolean) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_fee int;
  s     public.match_signups;
  c     public.coupons;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  select fee into v_fee from public.matches where id = p_id and status in ('open', 'confirmed') and starts_at > now() for update;
  if not found then raise exception 'match_closed'; end if;
  select * into s from public.match_signups
  where match_id = p_id and user_id = v_uid and status = 'waiting' and hold_until > now() for update;
  if not found then raise exception 'hold_expired'; end if;

  if p_use and s.discount = 0 then
    perform 1 from public.coupons where user_id = v_uid for update; -- 한 장을 두 번 쓰지 못하게
    select * into c from public.free_coupons(v_uid) limit 1;
    if c.id is null then raise exception 'no_coupon'; end if;
    update public.coupons set signup_id = s.id where id = c.id;
    update public.match_signups set discount = least(c.amount, v_fee), status = case when c.amount >= v_fee then 'paid' else status end where id = s.id;
  elsif not p_use and s.discount > 0 then
    update public.coupons set signup_id = null where signup_id = s.id;
    update public.match_signups set discount = 0 where id = s.id;
  end if;
  return public.match_detail(p_id);
end;
$$;

revoke all on function public.my_coupons(), public.match_coupon(text, boolean) from public, anon, authenticated;
grant execute on function public.my_coupons(), public.match_coupon(text, boolean) to authenticated;
