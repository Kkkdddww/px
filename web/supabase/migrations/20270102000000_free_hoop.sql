-- 3주차: 빈 골대 답 추가
-- 골대가 2개 이상인 코트에서 인원이 6명 이상이면 탭인할 때 "빈 골대 있어요?"를 묻는다.
-- 상태 규칙: web/src/lib/status.ts (6명 이상 + 빈 골대 없음 + 10명 넘게 → 대기)
--
-- 이미 init 마이그레이션을 실행한 프로젝트에서 SQL Editor로 이 파일 전체를 한 번 실행한다.

alter table public.checkins add column if not exists free_hoop boolean; -- null = 묻지 않음

-- 매개변수·반환 형태가 바뀌므로 지우고 다시 만든다.
drop function if exists public.tapin(uuid, public.headcount_bucket, text[], double precision, double precision, double precision, text);
drop function if exists public.court_live();

-- 탭인 함수 (init과 같고 p_free_hoop만 추가) ------------------------------------------
create function public.tapin(
  p_court_id   uuid,
  p_headcount  public.headcount_bucket,
  p_conditions text[] default '{}',
  p_lat        double precision default null,
  p_lng        double precision default null,
  p_accuracy   double precision default null,
  p_qr_key     text default null,
  p_free_hoop  boolean default null
) returns public.checkins
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid       uuid := auth.uid();
  v_court     public.courts;
  v_verified  text;
  v_band      text;
  v_base      numeric;
  v_trust     numeric;
  v_dist      double precision;
  v_acc       double precision;
  v_row       public.checkins;
  v_free_hoop boolean;
begin
  if v_uid is null then
    raise exception 'auth_required';
  end if;

  select * into v_court from public.courts where id = p_court_id;
  if not found then
    raise exception 'court_not_found';
  end if;

  -- 현장 확인
  if p_qr_key is not null
     and exists (select 1 from public.court_secrets s where s.court_id = p_court_id and s.qr_key = p_qr_key) then
    v_verified := 'qr'; v_band := null; v_base := 1.0;
  elsif p_lat is null or p_lng is null then
    raise exception 'location_required';
  else
    if p_lat not between -90 and 90 or p_lng not between -180 and 180 then
      raise exception 'invalid_location';
    end if;
    v_acc  := least(greatest(coalesce(p_accuracy, 300), 0), 300);
    v_dist := public.distance_m(p_lat, p_lng, v_court.lat, v_court.lng);
    v_verified := 'gps';
    if v_dist <= 150 and v_acc <= 100 then
      v_band := 'near'; v_base := 1.0;
    elsif v_dist <= 150 then
      v_band := 'near_low_accuracy'; v_base := 0.4;
    elsif v_dist - v_acc <= 150 then
      v_band := 'uncertain'; v_base := 0.3;
    else
      raise exception 'too_far' using detail = round(v_dist)::text;
    end if;
  end if;

  -- 골대가 하나뿐이면 빈 골대 답은 의미가 없다.
  v_free_hoop := case when v_court.hoops >= 2 then p_free_hoop end;

  select score into v_trust from public.device_trust where user_id = v_uid;
  v_trust := coalesce(v_trust, 1.0);

  -- 30분 안 같은 코트 재탭인 → 고치기
  select * into v_row
  from public.checkins
  where court_id = p_court_id and user_id = v_uid and created_at > now() - interval '30 minutes'
  order by created_at desc
  limit 1;

  if found then
    update public.checkins
    set headcount = p_headcount,
        conditions = coalesce(p_conditions, '{}'),
        free_hoop = v_free_hoop,
        verified_by = v_verified,
        distance_band = v_band,
        weight = round(v_base * v_trust, 2),
        created_at = now(),
        expires_at = now() + interval '90 minutes'
    where id = v_row.id
    returning * into v_row;
    return v_row;
  end if;

  if (select count(*) from public.checkins
      where user_id = v_uid and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited';
  end if;

  insert into public.checkins (court_id, user_id, headcount, conditions, free_hoop, verified_by, distance_band, weight)
  values (p_court_id, v_uid, p_headcount, coalesce(p_conditions, '{}'), v_free_hoop, v_verified, v_band, round(v_base * v_trust, 2))
  returning * into v_row;
  return v_row;
end;
$$;

-- 지도용 코트 현황 (init과 같고 free_hoop만 추가) ------------------------------------
create function public.court_live()
returns table (
  court_id      uuid,
  headcount     public.headcount_bucket,
  reported_at   timestamptz,
  confirmations int,
  confidence    numeric,
  conditions    text[],
  plans_by_hour jsonb,
  free_hoop     boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    coalesce(agg.headcount, last90.headcount),
    coalesce(agg.reported_at, last90.created_at),
    coalesce(agg.confirmations, case when last90.headcount is null then 0 else 1 end),
    coalesce(agg.confidence, 0),
    coalesce(cond.conditions, '{}'),
    coalesce(pl.by_hour, '{}'::jsonb),
    case when agg.headcount is not null then fh.free_hoop else last90.free_hoop end
  from public.courts c
  left join lateral (
    select
      (select x.headcount
       from (
         select k.headcount,
                sum(k.weight) over (order by k.headcount rows between unbounded preceding and current row) as cw,
                sum(k.weight) over () as tw
         from public.checkins k
         where k.court_id = c.id and k.created_at > now() - interval '30 minutes'
       ) x
       where x.cw >= x.tw / 2
       order by x.headcount
       limit 1) as headcount,
      max(k.created_at) as reported_at,
      count(distinct k.user_id)::int as confirmations,
      sum(k.weight) as confidence
    from public.checkins k
    where k.court_id = c.id and k.created_at > now() - interval '30 minutes'
    having count(*) > 0
  ) agg on true
  left join lateral (
    select k.headcount, k.created_at, k.free_hoop
    from public.checkins k
    where k.court_id = c.id and k.created_at > now() - interval '90 minutes'
    order by k.created_at desc
    limit 1
  ) last90 on true
  left join lateral (
    select array_agg(distinct x) as conditions
    from public.checkins k, unnest(k.conditions) x
    where k.court_id = c.id and k.created_at > now() - interval '3 hours'
  ) cond on true
  left join lateral (
    select jsonb_object_agg(h, n) as by_hour
    from (
      select extract(hour from p.planned_at at time zone 'Asia/Seoul')::int as h, count(*) as n
      from public.plans p
      where p.court_id = c.id
        and (p.planned_at at time zone 'Asia/Seoul')::date = (now() at time zone 'Asia/Seoul')::date
      group by 1
    ) s
  ) pl on true
  left join lateral (
    -- 빈 골대: 최근 30분 답의 가중 다수결. 동률이거나 답이 없으면 null.
    select case
             when sum(k.weight) filter (where k.free_hoop) > coalesce(sum(k.weight) filter (where not k.free_hoop), 0) then true
             when sum(k.weight) filter (where not k.free_hoop) > coalesce(sum(k.weight) filter (where k.free_hoop), 0) then false
           end as free_hoop
    from public.checkins k
    where k.court_id = c.id and k.created_at > now() - interval '30 minutes' and k.free_hoop is not null
  ) fh on true;
$$;

revoke all on function public.tapin(uuid, public.headcount_bucket, text[], double precision, double precision, double precision, text, boolean) from public, anon;
grant execute on function public.tapin(uuid, public.headcount_bucket, text[], double precision, double precision, double precision, text, boolean) to authenticated;
grant execute on function public.court_live() to anon, authenticated;
