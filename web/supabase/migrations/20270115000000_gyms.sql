-- 코트 관리: 빌릴 수 있는 체육관 목록, 연락 기록, 약속한 조건. 3대3 픽업에서 매니저 기록지가 모집 인원을 알게 한다. 여러 번 실행해도 된다.
-- 앞의 파일(20270114000000_records.sql까지)을 모두 실행한 다음에 실행한다. 새 화면을 올리기 전에 실행해도 지금 사이트는 그대로 돌아간다.
-- 이 저장소는 공개라서 코트 이름과 전화번호, 값은 여기에 적지 않는다. 목록은 따로 받은 파일로 넣는다.

do $$
begin
  if to_regclass('public.match_nights') is null then
    raise exception '먼저 20270114000000_records.sql을 실행해 주세요';
  end if;
end;
$$;

create table if not exists public.gyms (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique default gen_random_uuid()::text check (char_length(code) <= 40), -- 목록 파일을 다시 실행해도 두 번 들어가지 않게 하는 이름
  name        text not null check (char_length(name) between 1 and 60),
  region      text not null check (char_length(region) between 1 and 10),        -- 서울
  area        text not null check (char_length(area) between 1 and 20),          -- 영등포구
  address     text not null default '' check (char_length(address) <= 200),
  owner       text not null default 'private' check (owner in ('private', 'public', 'school')),
  five        boolean,                                                           -- 5대5를 할 수 있는지. 비었으면 모른다
  three       boolean,                                                           -- 3대3을 할 수 있는지
  shape       text not null default '' check (char_length(shape) <= 400),        -- 크기와 시설
  price       int check (price between 0 and 5000000),                           -- 저녁이나 주말에 두 시간 빌리는 값
  price_text  text not null default '' check (char_length(price_text) <= 600),
  free_days   smallint check (free_days between 0 and 60),                       -- 며칠 전까지 취소하면 모두 돌려받는지
  refund_text text not null default '' check (char_length(refund_text) <= 400),
  book_text   text not null default '' check (char_length(book_text) <= 600),
  paid        text not null default 'ask' check (paid in ('ask', 'yes', 'no')),  -- 참가비를 받는 모임이 되는지
  paid_text   text not null default '' check (char_length(paid_text) <= 400),    -- 규칙에 적힌 말
  times       text not null default '' check (char_length(times) <= 200),        -- 비는 요일과 시간
  person      text not null default '' check (char_length(person) <= 40),        -- 통화한 사람
  phone       text not null default '' check (char_length(phone) <= 120),
  url         text not null default '' check (char_length(url) <= 300),
  checked_on  date,                                                              -- 값과 규칙을 조사한 날
  -- 직접 물어보고 확인한 것
  sure        text[] not null default '{}' check (sure <@ array['paid', 'price', 'free', 'times']),
  -- 연락 전, 이야기 중, 가 볼 곳, 쓰는 곳, 안 되는 곳
  stage       text not null default 'new' check (stage in ('new', 'talk', 'visit', 'use', 'no')),
  next_on     date,                                                              -- 다음에 연락할 날
  venue_id    uuid references public.venues (id) on delete set null,             -- 픽업을 올릴 때 고르는 체육관
  updated_at  timestamptz not null default now()
);

create table if not exists public.gym_logs (
  id         uuid primary key default gen_random_uuid(),
  gym_id   uuid not null references public.gyms (id) on delete cascade,
  how        text not null check (how in ('call', 'text', 'mail', 'visit')),
  said       text not null default '' check (char_length(said) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists gym_logs_gym on public.gym_logs (gym_id, created_at desc);

-- 본전을 셈하는 값. 운영자 화면에서 고친다.
create table if not exists public.gym_costs (
  only_row boolean primary key default true check (only_row),
  fee      int not null check (fee between 0 and 100000),     -- 참가비
  manager  int not null check (manager between 0 and 1000000) -- 매니저에게 주는 돈
);

alter table public.gyms enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
alter table public.gym_logs enable row level security;
alter table public.gym_costs enable row level security;
revoke all on public.gyms, public.gym_logs, public.gym_costs from anon, authenticated;

-- ───────────── 운영자만 쓰는 함수 ─────────────

create or replace function public.seoul_today() returns date
language sql stable set search_path = public
as $$ select (now() at time zone 'Asia/Seoul')::date; $$;

create or replace function public.gym_json(c public.gyms) returns jsonb
language sql stable security definer set search_path = public
as $$
  select to_jsonb(c) - 'code' - 'updated_at' || jsonb_build_object(
    'last', (select jsonb_build_object('how', l.how, 'said', l.said, 'at', l.created_at)
             from public.gym_logs l where l.gym_id = c.id order by l.created_at desc, l.id limit 1));
$$;

-- 이 코트를 쓰는 다가오는 픽업. 입금한 사람을 보고 무료로 취소할 수 있는 마지막 날에 정한다.
create or replace function public.gym_bookings() returns table (match_id text, gym_id uuid, starts_at timestamptz, capacity int, paid int, last_day date)
language sql stable security definer set search_path = public
as $$
  select m.id, c.id, m.starts_at, m.capacity,
    (select count(*)::int from public.match_signups s where s.match_id = m.id and s.status = 'paid'),
    (m.starts_at at time zone 'Asia/Seoul')::date - c.free_days
  from public.matches m join public.gyms c on c.venue_id = m.venue_id
  where m.status in ('open', 'confirmed') and m.starts_at > now();
$$;

create or replace function public.admin_gyms() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return jsonb_build_object(
    'costs', (select jsonb_build_object('fee', x.fee, 'manager', x.manager) from public.gym_costs x),
    'courts', coalesce((select jsonb_agg(public.gym_json(c) order by c.name, c.id) from public.gyms c), '[]'::jsonb),
    'bookings', coalesce((select jsonb_agg(to_jsonb(b) order by b.starts_at) from public.gym_bookings() b), '[]'::jsonb));
end;
$$;

create or replace function public.admin_gym(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare c public.gyms;
begin
  perform public.need_admin();
  select * into c from public.gyms where id = p_id;
  if not found then raise exception 'gym_not_found'; end if;
  return jsonb_build_object(
    'costs', (select jsonb_build_object('fee', x.fee, 'manager', x.manager) from public.gym_costs x),
    'court', public.gym_json(c),
    'bookings', coalesce((select jsonb_agg(to_jsonb(b) order by b.starts_at) from public.gym_bookings() b where b.gym_id = p_id), '[]'::jsonb),
    'logs', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'how', l.how, 'said', l.said, 'at', l.created_at) order by l.created_at desc, l.id)
      from public.gym_logs l where l.gym_id = p_id), '[]'::jsonb));
end;
$$;

-- 오늘 할 일의 수: 연락하기로 한 날이 된 코트와, 무료 취소가 사흘 안에 끝나는 픽업.
create or replace function public.admin_gym_due() returns int
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return (select count(*) from public.gyms where next_on <= public.seoul_today() and stage <> 'no')
       + (select count(*) from public.gym_bookings() b where b.last_day between public.seoul_today() and public.seoul_today() + 2);
end;
$$;

-- 코트의 이름과 연락처, 크기를 넣거나 고친다. p_id가 없으면 새로 넣는다.
create or replace function public.admin_save_gym(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  perform public.need_admin();
  if p_id is null then
    insert into public.gyms (name, region, area) values (btrim(p ->> 'name'), btrim(p ->> 'region'), btrim(p ->> 'area')) returning id into v_id;
  end if;
  update public.gyms set name = btrim(p ->> 'name'), region = btrim(p ->> 'region'), area = btrim(p ->> 'area'),
    address = btrim(coalesce(p ->> 'address', '')), five = (p ->> 'five')::boolean, three = (p ->> 'three')::boolean,
    shape = btrim(coalesce(p ->> 'shape', '')), phone = btrim(coalesce(p ->> 'phone', '')), url = btrim(coalesce(p ->> 'url', '')), updated_at = now()
  where id = coalesce(p_id, v_id) returning id into v_id;
  if v_id is null then raise exception 'gym_not_found'; end if;
  return v_id;
end;
$$;

-- 연락 한 번을 적는다. p에 들어 있는 조건만 고치고 '확인한 것'으로 표시한다.
-- p: {"how", "said", "stage", "next_on", "person", "paid", "price", "free_days", "times"}
create or replace function public.admin_log_gym(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  update public.gyms c set stage = p ->> 'stage', next_on = (p ->> 'next_on')::date,
    person = btrim(coalesce(p ->> 'person', c.person)),
    paid = coalesce(p ->> 'paid', c.paid), price = coalesce((p ->> 'price')::int, c.price),
    free_days = coalesce((p ->> 'free_days')::smallint, c.free_days), times = coalesce(nullif(btrim(p ->> 'times'), ''), c.times),
    sure = array(select k from unnest(array['paid', 'price', 'free', 'times']) k
      where k = any (c.sure) or p ->> (case k when 'free' then 'free_days' else k end) <> ''),
    updated_at = now()
  where c.id = p_id;
  if not found then raise exception 'gym_not_found'; end if;
  insert into public.gym_logs (gym_id, how, said) values (p_id, p ->> 'how', btrim(coalesce(p ->> 'said', '')));
end;
$$;

-- 약속한 코트를 픽업을 올릴 때 고르는 체육관으로 만든다. 이미 만들었으면 그 체육관을 돌려준다.
create or replace function public.admin_gym_venue(p_id uuid) returns uuid
language plpgsql security definer set search_path = public
as $$
declare c public.gyms; v_id uuid;
begin
  perform public.need_admin();
  select * into c from public.gyms where id = p_id for update;
  if not found then raise exception 'gym_not_found'; end if;
  v_id := c.venue_id;
  if v_id is null then
    insert into public.venues (name, area, address) values (left(c.name, 40), c.area, left(c.address, 100)) returning id into v_id;
  end if;
  update public.gyms set venue_id = v_id, stage = 'use', next_on = null, updated_at = now() where id = p_id;
  return v_id;
end;
$$;

create or replace function public.admin_save_costs(p_fee int, p_manager int) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  insert into public.gym_costs (fee, manager) values (p_fee, p_manager)
  on conflict (only_row) do update set fee = excluded.fee, manager = excluded.manager;
end;
$$;

-- ───────────── 매니저 기록지 ─────────────

-- 20270114000000_records.sql의 함수에 모집 인원(capacity)만 더했다. 12명까지 모으는 픽업은 3대3으로 진행한다.
create or replace function public.manager_open(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches := public.manager_match(p_token);
begin
  return (select jsonb_build_object(
      'match', jsonb_build_object('id', m.id, 'starts_at', m.starts_at, 'minutes', m.minutes, 'status', m.status, 'capacity', m.capacity,
        'place', coalesce((select v.name from public.venues v where v.id = m.venue_id), m.area || ' 근처')),
      'rev', n.rev, 'data', n.data,
      'people', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name,
          'level', case when l.user_id is not null then jsonb_build_object('level', l.level, 'division', l.division)
                        when c.user_id is not null then jsonb_build_object('level', c.level, 'division', c.division)
                        when i.level is not null then jsonb_build_object('level', i.level, 'division', i.division) end)
        order by s.name, s.id)
        from public.match_signups s
        left join public.player_levels l on l.user_id = s.user_id
        left join public.cards c on c.user_id = s.user_id
        left join public.intros i on i.user_id = s.user_id
        where s.match_id = m.id and s.status = 'paid'), '[]'::jsonb))
    from public.match_nights n where n.match_id = m.id);
end;
$$;

-- ───────────── 권한 ─────────────

revoke all on function public.gym_json(public.gyms), public.gym_bookings(), public.admin_gyms(), public.admin_gym(uuid),
  public.admin_gym_due(), public.admin_save_gym(uuid, jsonb), public.admin_log_gym(uuid, jsonb), public.admin_gym_venue(uuid),
  public.admin_save_costs(int, int), public.manager_open(uuid)
from public, anon, authenticated;
grant execute on function public.manager_open(uuid) to anon, authenticated;
grant execute on function public.admin_gyms(), public.admin_gym(uuid), public.admin_gym_due(), public.admin_save_gym(uuid, jsonb),
  public.admin_log_gym(uuid, jsonb), public.admin_gym_venue(uuid), public.admin_save_costs(int, int) to authenticated;
