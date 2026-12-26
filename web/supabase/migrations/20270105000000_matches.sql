-- 매치: 올리기, 신청, 입금 확인, 출석, 이긴 팀, 투표, 프로필. 두 번 실행해도 괜찮다.
-- 표는 모두 잠가 두고 아래 함수로만 다룬다. admin_ 함수는 admins에 있는 사람만 쓸 수 있다.

-- 사이트에 올린 적 없는 예전 시안(20270105000000_match_week.sql)을 실행했다면 치운다.
drop function if exists public.match_week();
drop function if exists public.match_wait(text, boolean);
drop table if exists public.match_waits;
drop table if exists public.match_slots;

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- 참가비를 받을 계좌. 신청한 사람에게만 보여 준다.
create table if not exists public.match_account (
  only_row boolean primary key default true check (only_row),
  bank     text not null check (char_length(bank) between 1 and 20),
  number   text not null check (number ~ '^[0-9-]{6,25}$'),
  holder   text not null check (char_length(holder) between 1 and 20)
);

create table if not exists public.venues (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 40),
  area       text not null check (char_length(area) between 1 and 20),       -- 영등포구
  address    text not null default '' check (char_length(address) <= 100),
  photo_url  text check (photo_url ~ '^https?://' and char_length(photo_url) <= 500),
  created_at timestamptz not null default now()
);

create table if not exists public.matches (
  id         text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  venue_id   uuid references public.venues (id),                              -- 없으면 장소 미정
  area       text not null check (char_length(area) between 1 and 20),
  starts_at  timestamptz not null,
  minutes    int  not null default 120 check (minutes between 30 and 360),
  fee        int  not null check (fee between 0 and 100000),
  capacity   int  not null default 15 check (capacity between 4 and 40),
  min_paid   int  not null default 8 check (min_paid between 1 and 40),       -- 이만큼 입금하면 코트를 결제한다
  level      text not null default 'any' check (level in ('any', 'beginner', 'amateur', 'semipro')),
  gender     text not null default 'all' check (gender in ('all', 'female', 'male')),
  note       text not null default '' check (char_length(note) <= 300),
  status     text not null default 'open' check (status in ('open', 'confirmed', 'done', 'canceled')),
  done_at    timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'confirmed' or venue_id is not null)
);
create index if not exists matches_starts on public.matches (starts_at);

create table if not exists public.match_signups (
  id          uuid primary key default gen_random_uuid(),
  match_id    text not null references public.matches (id) on delete cascade,
  user_id     uuid references auth.users (id) on delete set null,             -- 관리자가 넣은 사람은 비어 있다
  name        text not null check (char_length(name) between 1 and 20),
  phone       text not null check (phone ~ '^01[0-9]{8,9}$'),
  status      text not null default 'waiting'
              check (status in ('waiting', 'sent', 'paid', 'refund', 'canceled')), -- 입금 전, 보냈대요, 입금함, 돌려줄 돈, 취소
  hold_until  timestamptz,                                                    -- 입금 전일 때 자리를 맡아 두는 시각
  canceled_at timestamptz,
  attended    boolean not null default false,
  team        smallint check (team between 0 and 3),
  token       uuid not null default gen_random_uuid(),                        -- 끝난 뒤 보내는 개인 링크
  created_at  timestamptz not null default now()
);
create unique index if not exists match_signups_user on public.match_signups (match_id, user_id) where status in ('waiting', 'sent', 'paid');
create unique index if not exists match_signups_phone on public.match_signups (match_id, phone) where status in ('waiting', 'sent', 'paid');
create unique index if not exists match_signups_token on public.match_signups (token);
create index if not exists match_signups_mine on public.match_signups (user_id);

create table if not exists public.match_games (
  match_id text not null references public.matches (id) on delete cascade,
  no       int  not null check (no between 1 and 30),
  team_a   smallint not null check (team_a between 0 and 3),
  team_b   smallint not null check (team_b between 0 and 3),
  winner   smallint,                                                          -- 비었으면 아직이거나 비김
  primary key (match_id, no),
  check (team_a <> team_b and (winner is null or winner in (team_a, team_b)))
);

create table if not exists public.match_votes (
  match_id text not null references public.matches (id) on delete cascade,
  voter    uuid not null references public.match_signups (id) on delete cascade,
  mvp      uuid references public.match_signups (id) on delete cascade,
  likes    uuid[] not null default '{}',
  primary key (match_id, voter)
);

-- 운영자가 실제 매치를 보고 맞춘 레벨. 없으면 카드에서 고른 레벨을 쓴다.
create table if not exists public.player_levels (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  level    text not null check (level in ('beginner', 'amateur', 'semipro', 'player')),
  division int  not null check (division in (1, 2))
);

alter table public.admins enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
alter table public.match_account enable row level security;
alter table public.venues enable row level security;
alter table public.matches enable row level security;
alter table public.match_signups enable row level security;
alter table public.match_games enable row level security;
alter table public.match_votes enable row level security;
alter table public.player_levels enable row level security;
revoke all on public.admins, public.match_account, public.venues, public.matches, public.match_signups,
  public.match_games, public.match_votes, public.player_levels from anon, authenticated;

-- ───────────── 안에서만 쓰는 함수 ─────────────

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;

create or replace function public.need_admin() returns void
language plpgsql stable security definer set search_path = public
as $$ begin if not public.is_admin() then raise exception 'admin_only'; end if; end; $$;

-- 차지한 자리. 입금 기한이 지난 사람은 세지 않는다.
create or replace function public.match_taken(p_match text) returns int
language sql stable security definer set search_path = public
as $$
  select count(*)::int from public.match_signups
  where match_id = p_match and (status in ('sent', 'paid') or (status = 'waiting' and hold_until > now()));
$$;

create or replace function public.match_json(m public.matches) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'id', m.id, 'starts_at', m.starts_at, 'minutes', m.minutes, 'fee', m.fee, 'capacity', m.capacity, 'min_paid', m.min_paid,
    'level', m.level, 'gender', m.gender, 'note', m.note, 'status', m.status, 'area', m.area,
    'left', greatest(0, m.capacity - public.match_taken(m.id)),
    'venue', (select jsonb_build_object('id', v.id, 'name', v.name, 'address', v.address, 'photo_url', v.photo_url)
              from public.venues v where v.id = m.venue_id));
$$;

-- 이 사람이 이 매치에서 이기고 진 수
create or replace function public.match_record(p_signup uuid, out wins int, out losses int)
language sql stable security definer set search_path = public
as $$
  select count(*) filter (where g.winner = s.team)::int, count(*) filter (where g.winner <> s.team)::int
  from public.match_signups s
  left join public.match_games g on g.match_id = s.match_id and g.winner is not null and s.team in (g.team_a, g.team_b)
  where s.id = p_signup;
$$;

-- 투표는 매치가 끝나고 24시간. 끝나야 결과가 나오고, 3표를 넘게 받은 사람이 없으면 MVP가 없다.
create or replace function public.match_mvps(p_match text) returns setof uuid
language sql stable security definer set search_path = public
as $$
  with v as (
    select mvp, count(*) as n from public.match_votes
    where match_id = p_match and mvp is not null
      and exists (select 1 from public.matches m where m.id = p_match and m.status = 'done' and m.done_at + interval '24 hours' <= now())
    group by mvp)
  select mvp from v where n >= 3 and n = (select max(n) from v);
$$;

-- ───────────── 누구나 쓰는 함수 ─────────────

create or replace function public.match_list() returns setof jsonb
language sql stable security definer set search_path = public
as $$
  select public.match_json(m) || jsonb_build_object('joined', exists (
      select 1 from public.match_signups s where s.match_id = m.id and s.user_id = auth.uid()
        and (s.status in ('sent', 'paid') or (s.status = 'waiting' and s.hold_until > now()))))
  from public.matches m
  where m.status in ('open', 'confirmed') and m.starts_at > now()
  order by m.starts_at, m.created_at limit 100;
$$;

-- 매치 하나와 내 신청. 계좌는 돈을 보내야 하는 사람에게만 준다.
create or replace function public.match_detail(p_id text) returns jsonb
language sql stable security definer set search_path = public
as $$
  select public.match_json(m) || jsonb_build_object('me', (
    select jsonb_build_object('name', s.name, 'status', s.status, 'hold_until', s.hold_until, 'attended', s.attended,
      'account', case when s.status in ('waiting', 'sent') then
        (select jsonb_build_object('bank', a.bank, 'number', a.number, 'holder', a.holder) from public.match_account a) end)
    from public.match_signups s
    where s.match_id = m.id and s.user_id = auth.uid() and s.status <> 'canceled'
      and not (s.status = 'waiting' and s.hold_until <= now())
    order by (s.status = 'refund'), s.created_at desc limit 1))
  from public.matches m where m.id = p_id;
$$;

create or replace function public.match_apply(p_id text, p_name text, p_phone text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_name  text := btrim(coalesce(p_name, ''));
  v_local timestamp := now() at time zone 'Asia/Seoul';
  m       public.matches;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if char_length(v_name) not between 1 and 20 then raise exception 'invalid_name'; end if;
  if v_phone !~ '^01[0-9]{8,9}$' then raise exception 'invalid_phone'; end if;

  select * into m from public.matches where id = p_id for update; -- 마지막 자리를 두 명이 잡지 못하게
  if not found then raise exception 'match_not_found'; end if;
  if m.status not in ('open', 'confirmed') or m.starts_at <= now() then raise exception 'match_closed'; end if;

  update public.match_signups set status = 'canceled', canceled_at = now()
  where match_id = p_id and status = 'waiting' and hold_until <= now();

  if exists (select 1 from public.match_signups where match_id = p_id and status in ('waiting', 'sent', 'paid')
             and (user_id = v_uid or phone = v_phone)) then
    raise exception 'already_joined';
  end if;
  if public.match_taken(p_id) >= m.capacity then raise exception 'match_full'; end if;
  if m.fee > 0 and not exists (select 1 from public.match_account) then raise exception 'no_account'; end if;

  -- 그날 밤 12시까지. 밤 9시가 넘어 신청하면 다음 날 낮 12시까지.
  insert into public.match_signups (match_id, user_id, name, phone, status, hold_until)
  values (p_id, v_uid, v_name, v_phone, case when m.fee = 0 then 'paid' else 'waiting' end,
    least(m.starts_at, (date_trunc('day', v_local) + case when extract(hour from v_local) < 21 then interval '24 hours'
                                                          else interval '36 hours' end) at time zone 'Asia/Seoul'));
  return public.match_detail(p_id);
end;
$$;

-- "보냈어요". 이때부터 자리는 운영자가 확인할 때까지 남는다.
create or replace function public.match_sent(p_id text) returns jsonb
language plpgsql security definer set search_path = public
as $$
begin
  update public.match_signups set status = 'sent'
  where match_id = p_id and user_id = auth.uid() and status = 'waiting' and hold_until > now();
  if not found then raise exception 'hold_expired'; end if;
  return public.match_detail(p_id);
end;
$$;

-- 신청 취소. 돈을 보냈으면 '돌려줄 돈'으로 남아서 운영자가 확인한다.
create or replace function public.match_leave(p_id text) returns jsonb
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.matches where id = p_id and status in ('open', 'confirmed') and starts_at > now()) then
    raise exception 'match_closed';
  end if;
  update public.match_signups s set canceled_at = now(),
    status = case when s.status = 'waiting' or (select fee from public.matches where id = p_id) = 0 then 'canceled' else 'refund' end
  where match_id = p_id and user_id = auth.uid() and status in ('waiting', 'sent', 'paid');
  if not found then raise exception 'not_joined'; end if;
  return public.match_detail(p_id);
end;
$$;

-- 문자로 받은 개인 링크를 연 브라우저에 그 사람의 신청 기록을 옮긴다.
create or replace function public.match_claim(p_token uuid) returns text
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); s public.match_signups;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  select * into s from public.match_signups where token = p_token and status = 'paid';
  if not found then raise exception 'link_not_found'; end if;
  if s.user_id = v_uid then return s.match_id; end if;
  -- 로그인한 계정에 붙은 기록은 링크만으로 옮기지 않는다.
  if exists (select 1 from auth.users u where u.id = s.user_id and to_jsonb(u) ->> 'is_anonymous' = 'false') then
    raise exception 'login_required';
  end if;
  if exists (select 1 from public.match_signups where match_id = s.match_id and user_id = v_uid and status in ('waiting', 'sent', 'paid')) then
    raise exception 'other_person';
  end if;
  update public.match_signups set user_id = v_uid where id = s.id;
  if s.user_id is not null then
    update public.match_signups x set user_id = v_uid
    where x.user_id = s.user_id and x.phone = s.phone
      and not exists (select 1 from public.match_signups y where y.match_id = x.match_id and y.user_id = v_uid);
    update public.player_levels set user_id = v_uid
    where user_id = s.user_id and not exists (select 1 from public.player_levels where user_id = v_uid);
  end if;
  return s.match_id;
end;
$$;

-- 끝난 뒤 화면: 같이 뛴 사람, 내 표, 내 승패. 그날 온 사람만 볼 수 있다.
create or replace function public.match_after(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches; s public.match_signups; r record; v_closed boolean;
begin
  select * into m from public.matches where id = p_id and status = 'done';
  if not found then raise exception 'not_done'; end if;
  select * into s from public.match_signups where match_id = p_id and user_id = auth.uid() and status = 'paid' and attended;
  if not found then raise exception 'not_attended'; end if;
  r := public.match_record(s.id);
  v_closed := m.done_at + interval '24 hours' <= now();
  return jsonb_build_object(
    'match', public.match_json(m), 'closed', v_closed, 'wins', r.wins, 'losses', r.losses,
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.name, p.id)
      from public.match_signups p where p.match_id = p_id and p.status = 'paid' and p.attended and p.id <> s.id), '[]'::jsonb),
    'vote', (select jsonb_build_object('mvp', v.mvp, 'likes', v.likes) from public.match_votes v where v.match_id = p_id and v.voter = s.id),
    'nth', (select count(*) from public.match_signups x join public.matches y on y.id = x.match_id
            where x.user_id = s.user_id and x.status = 'paid' and x.attended and y.status = 'done' and y.starts_at <= m.starts_at),
    'likes', case when v_closed then (select count(*) from public.match_votes v where v.match_id = p_id and s.id = any (v.likes)) end,
    'mvp', case when v_closed then (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
            from public.match_signups p where p.id in (select public.match_mvps(p_id))) end);
end;
$$;

create or replace function public.match_vote(p_id text, p_mvp uuid, p_likes uuid[]) returns void
language plpgsql security definer set search_path = public
as $$
declare v_me uuid; v_all uuid[] := coalesce(p_likes, '{}') || coalesce(array[p_mvp], '{}');
begin
  select s.id into v_me from public.match_signups s join public.matches m on m.id = s.match_id
  where m.id = p_id and m.status = 'done' and m.done_at + interval '24 hours' > now()
    and s.user_id = auth.uid() and s.status = 'paid' and s.attended;
  if v_me is null then raise exception 'vote_closed'; end if;
  if exists (select 1 from unnest(v_all) x where x is not null and (x = v_me or not exists (
      select 1 from public.match_signups p where p.id = x and p.match_id = p_id and p.status = 'paid' and p.attended))) then
    raise exception 'invalid_vote';
  end if;
  insert into public.match_votes (match_id, voter, mvp, likes)
  values (p_id, v_me, p_mvp, (select coalesce(array_agg(distinct x), '{}') from unnest(coalesce(p_likes, '{}')) x))
  on conflict (match_id, voter) do update set mvp = excluded.mvp, likes = excluded.likes;
end;
$$;

-- 내 프로필. 승률은 5번 뛴 뒤부터 준다.
create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = public
as $$
  with mine as (
    select s.id, s.name, m.id as match_id, m.starts_at, m.done_at, coalesce(v.name, m.area || ' 근처') as place, r.wins, r.losses,
      s.id in (select public.match_mvps(m.id)) as mvp
    from public.match_signups s join public.matches m on m.id = s.match_id
    left join public.venues v on v.id = m.venue_id
    cross join lateral public.match_record(s.id) r
    where s.user_id = auth.uid() and s.status = 'paid' and s.attended and m.status = 'done')
  select jsonb_build_object(
    'name', (select s.name from public.match_signups s where s.user_id = auth.uid() order by s.created_at desc limit 1),
    'level', (select jsonb_build_object('level', l.level, 'division', l.division) from public.player_levels l where l.user_id = auth.uid()),
    'played', (select count(*) from mine),
    'win_rate', (select case when count(*) >= 5 and sum(wins + losses) > 0 then round(100.0 * sum(wins) / sum(wins + losses))::int end from mine),
    'mvps', (select count(*) from mine where mvp),
    'likes', (select count(distinct p.phone) from mine join public.match_votes v on mine.id = any (v.likes)
              join public.match_signups p on p.id = v.voter where mine.done_at + interval '24 hours' <= now()),
    'upcoming', coalesce((select jsonb_agg(public.match_json(m) || jsonb_build_object('my_status', s.status) order by m.starts_at)
      from public.match_signups s join public.matches m on m.id = s.match_id
      where s.user_id = auth.uid() and m.status in ('open', 'confirmed') and m.starts_at > now()
        and (s.status in ('sent', 'paid') or (s.status = 'waiting' and s.hold_until > now()))), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(jsonb_build_object('id', match_id, 'starts_at', starts_at, 'place', place,
      'wins', wins, 'losses', losses, 'mvp', mvp) order by starts_at desc) from mine), '[]'::jsonb));
$$;

-- ───────────── 운영자만 쓰는 함수 ─────────────

create or replace function public.admin_home() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return jsonb_build_object(
    'account', (select jsonb_build_object('bank', bank, 'number', number, 'holder', holder) from public.match_account),
    'venues', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'area', area, 'address', address, 'photo_url', photo_url)
      order by name) from public.venues), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(public.match_json(m) || jsonb_build_object(
        'joined', public.match_taken(m.id),
        'paid', (select count(*) from public.match_signups s where s.match_id = m.id and s.status = 'paid'),
        'sent', (select count(*) from public.match_signups s where s.match_id = m.id and s.status = 'sent'),
        'refunds', (select count(*) from public.match_signups s where s.match_id = m.id and s.status = 'refund')) order by m.starts_at)
      from (select * from public.matches order by starts_at desc limit 200) m), '[]'::jsonb));
end;
$$;

create or replace function public.admin_match(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches;
begin
  perform public.need_admin();
  select * into m from public.matches where id = p_id;
  if not found then raise exception 'match_not_found'; end if;
  return public.match_json(m) || jsonb_build_object(
    'signups', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'phone', s.phone, 'token', s.token, 'attended', s.attended, 'team', s.team,
        'status', case when s.status = 'waiting' and s.hold_until <= now() then 'expired' else s.status end,
        'hold_until', s.hold_until,
        'late', s.status = 'refund' and m.status <> 'canceled' and s.canceled_at > m.starts_at - interval '2 days', -- 환불 기한이 지난 취소
        'played', (select count(*) from public.match_signups x join public.matches y on y.id = x.match_id
                   where s.user_id is not null and x.user_id = s.user_id and x.status = 'paid' and x.attended and y.status = 'done'),
        'level', (select jsonb_build_object('level', l.level, 'division', l.division) from public.player_levels l where l.user_id = s.user_id)
      ) order by s.created_at) from public.match_signups s where s.match_id = p_id and s.status <> 'canceled'), '[]'::jsonb),
    'games', coalesce((select jsonb_agg(jsonb_build_object('a', g.team_a, 'b', g.team_b, 'winner', g.winner) order by g.no)
      from public.match_games g where g.match_id = p_id), '[]'::jsonb));
end;
$$;

-- p_id가 비었으면 새로 올린다.
create or replace function public.admin_save_match(p_id text, p jsonb) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_id    text;
  v_venue uuid := nullif(p ->> 'venue_id', '')::uuid;
  v_area  text := coalesce((select area from public.venues where id = v_venue), btrim(p ->> 'area'));
  m       public.matches;
begin
  perform public.need_admin();
  if (p ->> 'fee')::int > 0 and not exists (select 1 from public.match_account) then raise exception 'no_account'; end if;
  if p_id is null then
    if (p ->> 'starts_at')::timestamptz <= now() then raise exception 'past_time'; end if;
    insert into public.matches (venue_id, area, starts_at, minutes, fee, capacity, min_paid, level, gender, note)
    values (v_venue, v_area, (p ->> 'starts_at')::timestamptz, (p ->> 'minutes')::int, (p ->> 'fee')::int, (p ->> 'capacity')::int,
            (p ->> 'min_paid')::int, p ->> 'level', p ->> 'gender', btrim(coalesce(p ->> 'note', '')))
    returning id into v_id;
    return v_id;
  end if;

  select * into m from public.matches where id = p_id for update;
  if not found then raise exception 'match_not_found'; end if;
  if m.status not in ('open', 'confirmed') then raise exception 'match_closed'; end if;
  if public.match_taken(p_id) > (p ->> 'capacity')::int then raise exception 'too_small'; end if;
  if m.fee <> (p ->> 'fee')::int and public.match_taken(p_id) > 0 then raise exception 'fee_locked'; end if;
  update public.matches set venue_id = v_venue, area = v_area, starts_at = (p ->> 'starts_at')::timestamptz,
    minutes = (p ->> 'minutes')::int, fee = (p ->> 'fee')::int, capacity = (p ->> 'capacity')::int, min_paid = (p ->> 'min_paid')::int,
    level = p ->> 'level', gender = p ->> 'gender', note = btrim(coalesce(p ->> 'note', ''))
  where id = p_id;
  return p_id;
end;
$$;

-- 확정, 취소, 끝내기. 취소하면 돈을 낸 사람은 모두 '돌려줄 돈'이 된다.
create or replace function public.admin_set_status(p_id text, p_status text) returns void
language plpgsql security definer set search_path = public
as $$
declare m public.matches;
begin
  perform public.need_admin();
  select * into m from public.matches where id = p_id for update;
  if not found then raise exception 'match_not_found'; end if;
  if m.status not in ('open', 'confirmed') then raise exception 'match_closed'; end if;
  if p_status = 'confirmed' then
    if m.venue_id is null then raise exception 'venue_required'; end if;
  elsif p_status = 'canceled' then
    update public.match_signups s set canceled_at = now(),
      status = case when s.status = 'waiting' or m.fee = 0 then 'canceled' else 'refund' end
    where match_id = p_id and status in ('waiting', 'sent', 'paid');
  elsif p_status = 'done' then
    if m.starts_at > now() then raise exception 'too_early'; end if;
    if not exists (select 1 from public.match_signups where match_id = p_id and status = 'paid' and attended) then
      raise exception 'nobody_attended';
    end if;
  else raise exception 'invalid_status';
  end if;
  update public.matches set status = p_status, done_at = case when p_status = 'done' then now() end where id = p_id;
end;
$$;

-- 입금 확인(paid), 확인 되돌리기(sent), 신청 빼기나 환불 끝(canceled)
create or replace function public.admin_set_signup(p_signup uuid, p_status text) returns void
language plpgsql security definer set search_path = public
as $$
declare s public.match_signups; m public.matches;
begin
  perform public.need_admin();
  select * into s from public.match_signups where id = p_signup;
  if not found then raise exception 'signup_not_found'; end if;
  select * into m from public.matches where id = s.match_id for update;
  if p_status not in ('sent', 'paid', 'canceled') then raise exception 'invalid_status'; end if;
  if p_status <> 'canceled' and m.status not in ('open', 'confirmed') then raise exception 'match_closed'; end if;
  -- 기한이 지났거나 취소한 사람을 다시 넣을 때는 자리가 남아야 한다.
  if p_status <> 'canceled' and not (s.status in ('sent', 'paid') or (s.status = 'waiting' and s.hold_until > now()))
     and public.match_taken(m.id) >= m.capacity then
    raise exception 'match_full';
  end if;
  update public.match_signups set status = p_status, attended = attended and p_status = 'paid',
    team = case when p_status = 'paid' then team end, canceled_at = case when p_status = 'canceled' then now() end
  where id = p_signup;
end;
$$;

-- 앱을 쓰지 않는 사람을 직접 넣는다 (돈은 이미 받은 것으로).
create or replace function public.admin_add_signup(p_id text, p_name text, p_phone text) returns void
language plpgsql security definer set search_path = public
as $$
declare m public.matches; v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  perform public.need_admin();
  select * into m from public.matches where id = p_id for update;
  if not found or m.status not in ('open', 'confirmed') then raise exception 'match_closed'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 20 then raise exception 'invalid_name'; end if;
  if v_phone !~ '^01[0-9]{8,9}$' then raise exception 'invalid_phone'; end if;
  if exists (select 1 from public.match_signups where match_id = p_id and phone = v_phone and status in ('waiting', 'sent', 'paid')) then
    raise exception 'already_joined';
  end if;
  if public.match_taken(p_id) >= m.capacity then raise exception 'match_full'; end if;
  insert into public.match_signups (match_id, name, phone, status) values (p_id, btrim(p_name), v_phone, 'paid');
end;
$$;

-- 출석과 팀: [{"id": 신청 번호, "attended": true, "team": 0}]
create or replace function public.admin_save_people(p_id text, p jsonb) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  update public.match_signups s set attended = x.attended, team = case when x.attended then x.team end
  from jsonb_to_recordset(p) as x(id uuid, attended boolean, team smallint)
  where s.id = x.id and s.match_id = p_id and s.status = 'paid';
end;
$$;

-- 경기 전체를 바꿔 넣는다: [{"a": 0, "b": 1, "winner": 0}]
create or replace function public.admin_save_games(p_id text, p jsonb) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  perform 1 from public.matches where id = p_id and status in ('open', 'confirmed', 'done') for update;
  if not found then raise exception 'match_closed'; end if;
  delete from public.match_games where match_id = p_id;
  insert into public.match_games (match_id, no, team_a, team_b, winner)
  select p_id, o, (g ->> 'a')::smallint, (g ->> 'b')::smallint, (g ->> 'winner')::smallint
  from jsonb_array_elements(p) with ordinality as t(g, o);
end;
$$;

create or replace function public.admin_save_venue(p_id uuid, p_name text, p_area text, p_address text, p_photo_url text) returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  perform public.need_admin();
  insert into public.venues (id, name, area, address, photo_url)
  values (coalesce(p_id, gen_random_uuid()), btrim(p_name), btrim(p_area), btrim(coalesce(p_address, '')), nullif(p_photo_url, ''))
  on conflict (id) do update set name = excluded.name, area = excluded.area, address = excluded.address, photo_url = excluded.photo_url
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.admin_save_account(p_bank text, p_number text, p_holder text) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  insert into public.match_account (bank, number, holder) values (btrim(p_bank), btrim(p_number), btrim(p_holder))
  on conflict (only_row) do update set bank = excluded.bank, number = excluded.number, holder = excluded.holder;
end;
$$;

-- 3번 뛴 사람부터 레벨을 맞춰 줄 수 있다.
create or replace function public.admin_set_level(p_signup uuid, p_level text, p_division int) returns void
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid;
begin
  perform public.need_admin();
  select user_id into v_uid from public.match_signups where id = p_signup;
  if v_uid is null then raise exception 'no_profile'; end if;
  if (select count(*) from public.match_signups s join public.matches m on m.id = s.match_id
      where s.user_id = v_uid and s.status = 'paid' and s.attended and m.status = 'done') < 3 then
    raise exception 'not_enough_matches';
  end if;
  insert into public.player_levels (user_id, level, division) values (v_uid, p_level, p_division)
  on conflict (user_id) do update set level = excluded.level, division = excluded.division;
end;
$$;

-- ───────────── 권한 ─────────────

revoke all on function
  public.is_admin(), public.need_admin(), public.match_taken(text), public.match_json(public.matches), public.match_record(uuid), public.match_mvps(text),
  public.match_list(), public.match_detail(text), public.match_apply(text, text, text), public.match_sent(text), public.match_leave(text),
  public.match_claim(uuid), public.match_after(text), public.match_vote(text, uuid, uuid[]), public.my_profile(),
  public.admin_home(), public.admin_match(text), public.admin_save_match(text, jsonb), public.admin_set_status(text, text),
  public.admin_set_signup(uuid, text), public.admin_add_signup(text, text, text), public.admin_save_people(text, jsonb),
  public.admin_save_games(text, jsonb), public.admin_save_venue(uuid, text, text, text, text),
  public.admin_save_account(text, text, text), public.admin_set_level(uuid, text, int)
from public, anon, authenticated;

grant execute on function public.match_list(), public.match_detail(text) to anon, authenticated;
grant execute on function
  public.is_admin(), public.match_apply(text, text, text), public.match_sent(text), public.match_leave(text), public.match_claim(uuid),
  public.match_after(text), public.match_vote(text, uuid, uuid[]), public.my_profile(),
  public.admin_home(), public.admin_match(text), public.admin_save_match(text, jsonb), public.admin_set_status(text, text),
  public.admin_set_signup(uuid, text), public.admin_add_signup(text, text, text), public.admin_save_people(text, jsonb),
  public.admin_save_games(text, jsonb), public.admin_save_venue(uuid, text, text, text, text),
  public.admin_save_account(text, text, text), public.admin_set_level(uuid, text, int)
to authenticated;

-- 체육관 사진 보관함. 보는 건 누구나, 올리는 건 운영자만.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('venues', 'venues', true, 3145728, array['image/jpeg'])
on conflict (id) do nothing;
drop policy if exists "venue photos: admin upload" on storage.objects;
create policy "venue photos: admin upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'venues' and public.is_admin());
