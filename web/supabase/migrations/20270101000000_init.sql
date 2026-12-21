-- 탭인 1주차 스키마. 기준: docs/tapin-mvp-core.md 5~6장.
-- 사용자는 Supabase 익명 로그인(Anonymous Sign-Ins)으로 기기마다 auth.uid()를 받는다.
-- 개인 위치는 저장하지 않는다. checkins에는 "어느 코트에 언제 탭인했는지"만 남는다.

create type public.headcount_bucket as enum ('solo', '2-3', '4-5', '6-10', '10+');

-- 코트 ----------------------------------------------------------------------
create table public.courts (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null check (slug ~ '^[a-z0-9-]{3,40}$'), -- QR 주소: /c/{slug}
  name         text not null,
  address      text,
  lat          double precision not null,
  lng          double precision not null,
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

-- 탭인(체크인 + 현장 인원 제보) ------------------------------------------------
create table public.checkins (
  id          uuid primary key default gen_random_uuid(),
  court_id    uuid not null references public.courts (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  headcount   public.headcount_bucket not null,
  conditions  text[] not null default '{}',
  source      text not null check (source in ('qr', 'map', 'share')),
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '90 minutes',
  extended    boolean not null default false,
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

-- 보안 규칙(RLS) -------------------------------------------------------------
alter table public.courts   enable row level security;
alter table public.checkins enable row level security;
alter table public.plans    enable row level security;
alter table public.feedback enable row level security;

-- 코트 정보는 누구나 읽는다. 쓰기는 대시보드(관리자)에서만.
create policy courts_read on public.courts for select to anon, authenticated using (true);

-- 탭인은 직접 읽거나 쓰지 않는다. 쓰기는 tapin() 함수로, 읽기는 court_live()로만.
-- 내 기록 화면용으로 내 탭인만 읽을 수 있다.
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

-- 탭인 함수 ------------------------------------------------------------------
-- 같은 기기가 같은 코트에 30분 안에 다시 탭인하면 새로 만들지 않고 최근 제보를 고친다.
create or replace function public.tapin(
  p_court_id   uuid,
  p_headcount  public.headcount_bucket,
  p_conditions text[] default '{}',
  p_source     text default 'qr'
) returns public.checkins
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.checkins;
begin
  if v_uid is null then
    raise exception 'auth required';
  end if;

  select * into v_row
  from public.checkins
  where court_id = p_court_id and user_id = v_uid and created_at > now() - interval '30 minutes'
  order by created_at desc
  limit 1;

  if found then
    update public.checkins
    set headcount = p_headcount,
        conditions = coalesce(p_conditions, '{}'),
        created_at = now(),
        expires_at = now() + interval '90 minutes'
    where id = v_row.id
    returning * into v_row;
  else
    insert into public.checkins (court_id, user_id, headcount, conditions, source)
    values (p_court_id, v_uid, p_headcount, coalesce(p_conditions, '{}'), p_source)
    returning * into v_row;
  end if;

  return v_row;
end;
$$;

-- 지도용 코트 현황 ------------------------------------------------------------
-- 개인이 드러나지 않게 코트 단위로만 돌려준다.
create or replace function public.court_live()
returns table (
  court_id      uuid,
  headcount     public.headcount_bucket,
  reported_at   timestamptz,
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
    latest.headcount,
    latest.created_at,
    coalesce(cond.conditions, '{}'),
    coalesce(pl.by_hour, '{}'::jsonb)
  from public.courts c
  left join lateral (
    select k.headcount, k.created_at
    from public.checkins k
    where k.court_id = c.id and k.created_at > now() - interval '90 minutes'
    order by k.created_at desc
    limit 1
  ) latest on true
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

revoke all on function public.tapin(uuid, public.headcount_bucket, text[], text) from public, anon;
grant execute on function public.tapin(uuid, public.headcount_bucket, text[], text) to authenticated;
grant execute on function public.court_live() to anon, authenticated;
