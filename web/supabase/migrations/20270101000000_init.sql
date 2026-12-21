-- 탭인 스키마. 기준: docs/tapin-mvp-core.md 5~6장, docs/tapin-checkin-trust.md
-- 사용자는 Supabase 익명 로그인(Anonymous Sign-Ins)으로 기기마다 auth.uid()를 받는다.
-- 개인 위치는 저장하지 않는다. tapin()이 받은 좌표로 거리만 계산하고 버린다.

create type public.headcount_bucket as enum ('solo', '2-3', '4-5', '6-10', '10+');

-- 코트 ----------------------------------------------------------------------
create table public.courts (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null check (slug ~ '^[a-z0-9-]{3,40}$'), -- 주소: /c/{slug}
  name         text not null,
  address      text,
  lat          double precision not null check (lat between -90 and 90),   -- 골대 기준 코트 중심
  lng          double precision not null check (lng between -180 and 180),
  hoops        int not null default 1 check (hoops between 1 and 12),
  full_court   boolean not null default false,
  lights       boolean not null default false,
  lights_off   time,                                   -- 소등 시각
  surface      text,                                   -- 우레탄, 아스팔트 ...
  open_hours   text,                                   -- "24시간", "평일 18시 이후" ...
  amenities    text[] not null default '{}',           -- 화장실, 주차, 편의점 ...
  vibe_tags    text[] not null default '{}',           -- 즐겜, 빡겜 ...
  is_sample    boolean not null default false,         -- 현장 조사 전 샘플 데이터 표시
  created_at   timestamptz not null default now()
);

-- QR 비밀 키 (선택). 누구도 읽을 수 없고 tapin()만 비교한다. 퍼지면 키를 바꾸고 스티커를 다시 붙인다.
create table public.court_secrets (
  court_id  uuid primary key references public.courts (id) on delete cascade,
  qr_key    text not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)
);

-- 기기(익명 계정)별 신뢰 점수. 1.0에서 시작, 0.2~1.5.
create table public.device_trust (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  score       numeric(3, 2) not null default 1.00 check (score between 0.20 and 1.50),
  updated_at  timestamptz not null default now()
);

-- 탭인(체크인 + 현장 인원 제보) ------------------------------------------------
create table public.checkins (
  id             uuid primary key default gen_random_uuid(),
  court_id       uuid not null references public.courts (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade,
  headcount      public.headcount_bucket not null,
  conditions     text[] not null default '{}',
  verified_by    text not null check (verified_by in ('gps', 'qr', 'beacon')),
  distance_band  text check (distance_band in ('near', 'near_low_accuracy', 'uncertain')), -- 좌표 대신 구간만
  weight         numeric(4, 2) not null check (weight > 0),                                 -- 확인 가중치 × 기기 신뢰
  created_at     timestamptz not null default now(),
  expires_at     timestamptz not null default now() + interval '90 minutes',
  extended       boolean not null default false,
  check (conditions <@ array['wet', 'lights_out', 'event', 'no_net']::text[])
);
create index checkins_court_recent on public.checkins (court_id, created_at desc);
create index checkins_user_recent on public.checkins (user_id, created_at desc);

-- 갈게요(예정) ---------------------------------------------------------------
create table public.plans (
  id          uuid primary key default gen_random_uuid(),
  court_id    uuid not null references public.courts (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  planned_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  unique (court_id, user_id, planned_at)
);
create index plans_court_time on public.plans (court_id, planned_at);

-- 지도 정확도 피드백 ------------------------------------------------------------
create table public.feedback (
  id          uuid primary key default gen_random_uuid(),
  checkin_id  uuid not null references public.checkins (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  accurate    boolean not null,
  created_at  timestamptz not null default now(),
  unique (checkin_id, user_id)
);

-- 접근 권한 (GRANT) ----------------------------------------------------------
-- 최근 Supabase 프로젝트는 SQL로 만든 테이블을 anon/authenticated에 자동으로 열지 않는다.
-- 테이블 단위 권한을 먼저 주고, 행 단위는 아래 RLS가 다시 거른다.
grant usage on schema public to anon, authenticated;
grant select on public.courts to anon, authenticated;
grant select on public.checkins, public.device_trust to authenticated;
grant select, insert, delete on public.plans to authenticated;
grant insert on public.feedback to authenticated;
-- court_secrets에는 아무 권한도 주지 않는다.

-- 보안 규칙(RLS) -------------------------------------------------------------
alter table public.courts        enable row level security;
alter table public.court_secrets enable row level security; -- 정책 없음 = 아무도 못 읽음
revoke all on public.court_secrets from anon, authenticated;  -- 이중 잠금 (Supabase 기본 권한 제거)
alter table public.device_trust  enable row level security;
alter table public.checkins      enable row level security;
alter table public.plans         enable row level security;
alter table public.feedback      enable row level security;

-- 코트 정보는 누구나 읽는다. 쓰기는 대시보드(관리자)에서만.
create policy courts_read on public.courts for select to anon, authenticated using (true);

create policy device_trust_read_own on public.device_trust for select to authenticated using (user_id = auth.uid());

-- 탭인은 직접 쓰지 않는다. 쓰기는 tapin()으로, 지도는 court_live()로만. 내 기록용으로 내 것만 읽는다.
create policy checkins_read_own on public.checkins for select to authenticated using (user_id = auth.uid());

-- 예정은 내 것만 만들고 지운다. 오늘~내일 사이 시각만 허용.
create policy plans_insert_own on public.plans for insert to authenticated
  with check (user_id = auth.uid() and planned_at between now() - interval '10 minutes' and now() + interval '1 day');
create policy plans_delete_own on public.plans for delete to authenticated using (user_id = auth.uid());
create policy plans_read_own   on public.plans for select to authenticated using (user_id = auth.uid());

-- 피드백은 내 탭인에만 남긴다.
create policy feedback_insert_own on public.feedback for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.checkins c where c.id = checkin_id and c.user_id = auth.uid())
  );

-- 거리 계산 (미터, 하버사인) -----------------------------------------------------
create or replace function public.distance_m(lat1 double precision, lng1 double precision,
                                             lat2 double precision, lng2 double precision)
returns double precision
language sql immutable
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

-- 탭인 함수 ------------------------------------------------------------------
-- 현장 확인: QR 키가 맞으면 통과. 아니면 좌표로 서버가 거리를 판정한다 (좌표는 저장하지 않음).
--   거리 ≤ 150m, 오차 ≤ 100m  → 가중치 1.0
--   거리 ≤ 150m, 오차 > 100m  → 0.4
--   거리 - 오차(최대 300m) ≤ 150m → 0.3 (애매)
--   그 밖                     → 'too_far' 오류 (거리 m를 DETAIL로 돌려줌)
-- 같은 기기가 같은 코트에 30분 안에 다시 탭인하면 새로 만들지 않고 최근 제보를 고친다.
-- 기기당 1시간에 새 탭인 5번까지.
create or replace function public.tapin(
  p_court_id   uuid,
  p_headcount  public.headcount_bucket,
  p_conditions text[] default '{}',
  p_lat        double precision default null,
  p_lng        double precision default null,
  p_accuracy   double precision default null,
  p_qr_key     text default null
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

  insert into public.checkins (court_id, user_id, headcount, conditions, verified_by, distance_band, weight)
  values (p_court_id, v_uid, p_headcount, coalesce(p_conditions, '{}'), v_verified, v_band, round(v_base * v_trust, 2))
  returning * into v_row;
  return v_row;
end;
$$;

-- 지도용 코트 현황 ------------------------------------------------------------
-- 최근 30분 제보의 가중 중앙값으로 인원 구간을 정한다. 30분 안 제보가 없으면 90분 안 마지막 제보.
-- confirmations: 최근 30분에 제보한 기기 수. confidence: 최근 30분 가중치 합 (0.5 미만이면 "확인 중").
-- 개인이 드러나지 않게 코트 단위로만 돌려준다.
create or replace function public.court_live()
returns table (
  court_id      uuid,
  headcount     public.headcount_bucket,
  reported_at   timestamptz,
  confirmations int,
  confidence    numeric,
  conditions    text[],
  plans_by_hour jsonb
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
    coalesce(pl.by_hour, '{}'::jsonb)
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
    select k.headcount, k.created_at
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
  ) pl on true;
$$;

revoke all on function public.tapin(uuid, public.headcount_bucket, text[], double precision, double precision, double precision, text) from public, anon;
grant execute on function public.tapin(uuid, public.headcount_bucket, text[], double precision, double precision, double precision, text) to authenticated;
grant execute on function public.court_live() to anon, authenticated;

-- 새 코트에는 QR 키를 자동으로 만든다.
create or replace function public.courts_make_secret() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.court_secrets (court_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
create trigger courts_make_secret after insert on public.courts
  for each row execute function public.courts_make_secret();
