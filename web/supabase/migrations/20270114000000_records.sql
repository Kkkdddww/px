-- 픽업 기록: 매니저 링크, 조끼 번호, 골과 굿플레이, 평점, 동그라미로 뽑는 원픽, 레벨. 여러 번 실행해도 된다.
-- 앞의 파일(20270113000000_people_map.sql까지)을 모두 실행한 다음에 실행한다. 새 화면을 올리기 전에 실행해도 지금 사이트는 그대로 돌아간다.
-- 평점과 레벨은 앱(web/src/lib/engine.ts)이 계산하고 여기에는 결과만 넣는다. 규칙은 docs/tapin-level-system.md에 있다.

alter table public.match_signups add column if not exists no smallint check (no between 1 and 99); -- 조끼 번호. 팀마다 1번부터
alter table public.match_votes add column if not exists shape jsonb;                              -- 원픽을 고를 때 손으로 그린 원 [[x, y], ...]

-- 하룻밤의 기록지. 매니저 폰에 적힌 것을 통째로 넣어 둔다. 매니저는 로그인하지 않고 링크(/manager/{token})로 연다.
create table if not exists public.match_nights (
  match_id   text primary key references public.matches (id) on delete cascade,
  token      uuid not null unique default gen_random_uuid(),
  data       jsonb,                                                        -- 아직 적기 전이면 비어 있다
  rev        int not null default 0,                                       -- 저장할 때마다 1씩 는다. 두 폰이 서로 덮어쓰지 못하게 한다
  star       uuid references public.match_signups (id) on delete set null, -- 매니저가 고른 오늘의 한 명. 원픽에서 원 둘로 친다
  updated_at timestamptz not null default now()
);

-- 온 사람마다 하루에 하나. 레벨은 0(루키 2부)부터 9(엘리트)까지의 순서로 적는다.
create table if not exists public.match_results (
  signup_id   uuid primary key references public.match_signups (id) on delete cascade,
  match_id    text not null references public.matches (id) on delete cascade,
  level       smallint not null check (level between 0 and 9),             -- 그날의 레벨. 세 번 뛰기 전에는 본인이 고른 레벨
  points      smallint not null check (points between 0 and 500),
  good        smallint not null check (good between 0 and 500),
  win         smallint not null check (win between 0 and 30),
  lose        smallint not null check (lose between 0 and 30),
  played      smallint not null check (played between 1 and 30),
  rating      numeric(3, 1) not null check (rating between 1 and 10),
  group_level numeric(3, 1) not null check (group_level between 0 and 9),  -- 같이 뛴 사람들의 평균 레벨
  peer        smallint check (peer between 0 and 9),                       -- 매니저가 나와 견준 사람의 레벨. 견주지 않은 날은 비어 있다
  ring        boolean,                                                     -- 매니저 동그라미를 받았는지. 견줬는데 비었으면 "잘 모르겠어요"
  short       boolean not null default false,                              -- 가장 많이 뛴 사람의 절반도 못 뛴 날
  hold        boolean,                                                     -- 레벨이 바뀔 차례일 때 운영진의 답. 비었으면 아직, false는 바꾼다, true는 그대로 둔다
  check (win + lose <= played and (peer is not null or ring is null))
);
create index if not exists match_results_match on public.match_results (match_id);

alter table public.match_nights enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
alter table public.match_results enable row level security;
revoke all on public.match_nights, public.match_results from anon, authenticated;

-- ───────────── 안에서만 쓰는 함수 ─────────────

-- 링크로 열 수 있는 때는 시작 3시간 전부터 30시간 뒤까지다. 운영자로 로그인한 폰에서는 늘 열린다.
create or replace function public.manager_match(p_token uuid) returns public.matches
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches;
begin
  select x.* into m from public.match_nights n join public.matches x on x.id = n.match_id where n.token = p_token;
  if not found then raise exception 'link_not_found'; end if;
  if m.status = 'canceled' then raise exception 'match_closed'; end if;
  if not public.is_admin() and not (now() between m.starts_at - interval '3 hours' and m.starts_at + interval '30 hours') then
    raise exception 'manager_closed';
  end if;
  return m;
end;
$$;

-- 앱의 Day 모양으로 바꾼다 (web/src/lib/records.ts). 기록이 없는 날은 null
create or replace function public.day_json(r public.match_results) returns jsonb
language sql stable security definer set search_path = public
as $$
  select case when r.signup_id is null then null else jsonb_build_object(
    'own', r.level, 'points', r.points, 'good', r.good, 'win', r.win, 'lose', r.lose, 'played', r.played, 'rating', r.rating,
    'group', r.group_level, 'peer', r.peer, 'ring', r.ring, 'short', r.short, 'hold', r.hold) end;
$$;

-- 원픽: 상대 팀이 그린 원은 하나, 매니저의 원은 둘로 센다. 셋 이상 받은 사람 중 가장 많은 사람이고 같으면 모두다.
-- 앱의 onePick(web/src/lib/engine.ts)과 같은 답이어야 한다. 끝나고 24시간이 지나야 나온다.
create or replace function public.match_mvps(p_match text) returns setof uuid
language sql stable security definer set search_path = public
as $$
  with circles as (
    select mvp as id, 1 as n from public.match_votes where match_id = p_match and mvp is not null
    union all
    select star, 2 from public.match_nights where match_id = p_match and star is not null),
  total as (
    select c.id, sum(c.n) as n from circles c join public.match_signups s on s.id = c.id and s.attended group by c.id)
  select id from total
  where n >= 3 and n = (select max(n) from total)
    and exists (select 1 from public.matches m where m.id = p_match and m.status = 'done' and m.done_at + interval '24 hours' <= now());
$$;

-- ───────────── 매니저가 쓰는 함수 ─────────────

-- 기록지와 입금한 사람. 전화번호는 주지 않는다. 레벨은 비슷한 두 사람을 고를 때만 쓰고 화면에는 나오지 않는다.
create or replace function public.manager_open(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches := public.manager_match(p_token);
begin
  return (select jsonb_build_object(
      'match', jsonb_build_object('id', m.id, 'starts_at', m.starts_at, 'minutes', m.minutes, 'status', m.status,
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

-- 적는 동안 저장하기. 마지막으로 받은 번호(p_rev)가 지금과 다르면 다른 폰에서 먼저 저장한 것이다. 새 번호를 돌려준다.
create or replace function public.manager_save(p_token uuid, p_rev int, p_data jsonb) returns int
language plpgsql security definer set search_path = public
as $$
declare m public.matches := public.manager_match(p_token); v_rev int;
begin
  if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text) > 200000 then raise exception 'invalid_record'; end if;
  update public.match_nights set data = p_data, rev = rev + 1, updated_at = now()
  where match_id = m.id and rev = p_rev returning rev into v_rev;
  if v_rev is null then raise exception 'changed_elsewhere'; end if;
  return v_rev;
end;
$$;

-- 픽업 끝내기: 출석, 팀, 번호, 경기, 평점을 넣고 원픽 뽑기를 연다. 고친 뒤 다시 불러도 되고, 뽑는 하루는 처음 끝낸 때부터 센다.
-- p: {"people": [{"id", "team", "no"}], "games": [{"a", "b", "winner"}], "results": [{"id", "level", "points", ...}], "star": 신청 번호}
create or replace function public.manager_finish(p_token uuid, p_rev int, p_data jsonb, p jsonb) returns int
language plpgsql security definer set search_path = public
as $$
declare m public.matches := public.manager_match(p_token); v_rev int;
begin
  if m.starts_at > now() then raise exception 'too_early'; end if;
  v_rev := public.manager_save(p_token, p_rev, p_data);

  update public.match_signups s set attended = x.id is not null, team = x.team, no = x.no
  from public.match_signups o left join jsonb_to_recordset(p -> 'people') as x(id uuid, team smallint, no smallint) on x.id = o.id
  where s.id = o.id and s.match_id = m.id and s.status = 'paid';
  if not exists (select 1 from public.match_signups where match_id = m.id and status = 'paid' and attended) then
    raise exception 'nobody_attended';
  end if;

  delete from public.match_games where match_id = m.id;
  insert into public.match_games (match_id, no, team_a, team_b, winner)
  select m.id, o, (g ->> 'a')::smallint, (g ->> 'b')::smallint, (g ->> 'winner')::smallint
  from jsonb_array_elements(p -> 'games') with ordinality as t(g, o);

  delete from public.match_results r
  where r.match_id = m.id and r.signup_id not in (select x.id from jsonb_to_recordset(p -> 'results') as x(id uuid) where x.id is not null);
  -- 고친 기록으로 바꿔 넣어도 운영진이 레벨을 확인한 답(hold)은 남긴다.
  insert into public.match_results (signup_id, match_id, level, points, good, win, lose, played, rating, group_level, peer, ring, short)
  select s.id, m.id, x.level, x.points, x.good, x.win, x.lose, x.played, x.rating, x."group", x.peer, x.ring, coalesce(x.short, false)
  from jsonb_to_recordset(p -> 'results') as x(id uuid, level smallint, points smallint, good smallint, win smallint, lose smallint,
    played smallint, rating numeric, "group" numeric, peer smallint, ring boolean, short boolean)
  join public.match_signups s on s.id = x.id and s.match_id = m.id and s.status = 'paid' and s.attended
  on conflict (signup_id) do update set level = excluded.level, points = excluded.points, good = excluded.good, win = excluded.win,
    lose = excluded.lose, played = excluded.played, rating = excluded.rating, group_level = excluded.group_level, peer = excluded.peer,
    ring = excluded.ring, short = excluded.short;

  update public.match_nights set star = (select s.id from public.match_signups s
    where s.id = (p ->> 'star')::uuid and s.match_id = m.id and s.status = 'paid' and s.attended)
  where match_id = m.id;
  update public.matches set status = 'done', done_at = coalesce(done_at, now()) where id = m.id;
  return v_rev;
end;
$$;

-- ───────────── 참가자가 쓰는 함수 ─────────────

-- 끝난 뒤 화면에 팀과 번호를 더한다.
create or replace function public.match_after(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches; s public.match_signups; r record; d public.match_results; v_closed boolean;
begin
  select * into m from public.matches where id = p_id and status = 'done';
  if not found then raise exception 'not_done'; end if;
  select * into s from public.match_signups where match_id = p_id and user_id = auth.uid() and status = 'paid' and attended;
  if not found then raise exception 'not_attended'; end if;
  r := public.match_record(s.id);
  select * into d from public.match_results where signup_id = s.id;
  v_closed := m.done_at + interval '24 hours' <= now();
  return jsonb_build_object(
    'match', public.match_json(m), 'closed', v_closed, 'wins', coalesce(d.win, r.wins), 'losses', coalesce(d.lose, r.losses),
    'played', coalesce(d.played, r.wins + r.losses),
    'team', s.team, 'no', s.no,
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'team', p.team, 'no', p.no) order by p.name, p.id)
      from public.match_signups p where p.match_id = p_id and p.status = 'paid' and p.attended and p.id <> s.id), '[]'::jsonb),
    'vote', (select jsonb_build_object('mvp', v.mvp, 'shape', v.shape, 'praises', coalesce((select jsonb_object_agg(target, kinds) from (
        select x.target, jsonb_agg(x.kind) as kinds from public.match_praises x where x.match_id = p_id and x.voter = s.id group by x.target) y), '{}'::jsonb))
      from public.match_votes v where v.match_id = p_id and v.voter = s.id),
    'nth', (select count(*) from public.match_signups x join public.matches y on y.id = x.match_id
            where x.user_id = s.user_id and x.status = 'paid' and x.attended and y.status = 'done' and y.starts_at <= m.starts_at),
    'praises', case when v_closed then public.match_praise_count(s.id) end,
    'mvp', case when v_closed then (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
            from public.match_signups p where p.id in (select public.match_mvps(p_id))) end,
    'star', v_closed and s.id in (select public.match_mvps(p_id)));
end;
$$;

-- 원픽과 한마디. 번호를 나눈 픽업에서 쓰고, 상대 팀 사람만 고를 수 있다. p_shape는 손으로 그린 원, p_praises는 match_vote와 같다.
-- 다시 보내면 통째로 바뀐다. 예전 앱이 쓰던 match_vote는 그대로 둔다. 이 파일을 먼저 실행하고 앱을 나중에 올려도 되게 하려는 것이다.
create or replace function public.match_pick(p_id text, p_target uuid, p_shape jsonb, p_praises jsonb) returns void
language plpgsql security definer set search_path = public
as $$
declare me public.match_signups;
begin
  select s.* into me from public.match_signups s join public.matches m on m.id = s.match_id
  where m.id = p_id and m.status = 'done' and m.done_at + interval '24 hours' > now()
    and s.user_id = auth.uid() and s.status = 'paid' and s.attended
  for update of s;
  if not found then raise exception 'vote_closed'; end if;
  if exists (select 1 from (select p_target as x union all select k::uuid from jsonb_object_keys(coalesce(p_praises, '{}'::jsonb)) k) t
      where x is not null and (x = me.id or not exists (
        select 1 from public.match_signups p where p.id = x and p.match_id = p_id and p.status = 'paid' and p.attended)))
    or exists (select 1 from public.match_signups p where p.id = p_target and p.team = me.team)
    or octet_length(p_shape::text) > 6000 or p_shape::text !~ '^\[\[-?[0-9.]+, -?[0-9.]+\](, \[-?[0-9.]+, -?[0-9.]+\])*\]$' then
    raise exception 'invalid_vote';
  end if;
  insert into public.match_votes (match_id, voter, mvp, shape) values (p_id, me.id, p_target, case when p_target is not null then p_shape end)
  on conflict (match_id, voter) do update set mvp = excluded.mvp, shape = excluded.shape;
  delete from public.match_praises where match_id = p_id and voter = me.id;
  insert into public.match_praises (match_id, voter, target, kind)
  select distinct p_id, me.id, e.key::uuid, k
  from jsonb_each(coalesce(p_praises, '{}'::jsonb)) e cross join lateral jsonb_array_elements_text(e.value) k;
end;
$$;

-- 내 프로필의 지난 픽업에 팀, 번호, 그날 기록(day)을 더한다. can_vote: 아직 원픽을 뽑을 수 있다. voted: 이미 보냈다.
-- circles: 내가 원픽일 때 받은 원. 팀만 주고 누가 그렸는지는 주지 않는다. 매니저의 원은 team이 없다.
create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'name', (select s.name from public.match_signups s where s.user_id = auth.uid() order by s.created_at desc limit 1),
    'level', (select jsonb_build_object('level', l.level, 'division', l.division) from public.player_levels l where l.user_id = auth.uid()),
    'intro', (select jsonb_build_object('name', i.name, 'position', i.position, 'level', i.level, 'division', i.division) from public.intros i where i.user_id = auth.uid()),
    'upcoming', coalesce((select jsonb_agg(public.match_json(m) || jsonb_build_object('my_status', s.status) order by m.starts_at)
      from public.match_signups s join public.matches m on m.id = s.match_id
      where s.user_id = auth.uid() and m.status in ('open', 'confirmed') and m.starts_at > now()
        and (s.status in ('sent', 'paid') or (s.status = 'waiting' and s.hold_until > now()))), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'starts_at', m.starts_at, 'place', coalesce(v.name, m.area || ' 근처'),
        'wins', coalesce(d.win, r.wins), 'losses', coalesce(d.lose, r.losses), 'mvp', w.mvp, 'praises', public.match_praise_count(s.id),
        'team', s.team, 'no', s.no, 'day', public.day_json(d),
        'can_vote', m.done_at + interval '24 hours' > now(),
        'voted', exists (select 1 from public.match_votes x where x.match_id = m.id and x.voter = s.id),
        'circles', case when w.mvp then coalesce((select jsonb_agg(jsonb_build_object('team', p.team, 'shape', x.shape) order by p.team, md5(p.id::text))
            from public.match_votes x join public.match_signups p on p.id = x.voter where x.match_id = m.id and x.mvp = s.id), '[]'::jsonb)
          || case when n.star = s.id then jsonb_build_array(jsonb_build_object('team', null, 'shape', n.data #> '{star,shape}')) else '[]'::jsonb end end)
        order by m.starts_at desc)
      from public.match_signups s join public.matches m on m.id = s.match_id
      left join public.venues v on v.id = m.venue_id
      left join public.match_results d on d.signup_id = s.id
      left join public.match_nights n on n.match_id = m.id
      cross join lateral public.match_record(s.id) r
      cross join lateral (select s.id in (select public.match_mvps(m.id)) as mvp) w
      where s.user_id = auth.uid() and s.status = 'paid' and s.attended and m.status = 'done'), '[]'::jsonb));
$$;

-- ───────────── 운영자만 쓰는 함수 ─────────────

-- 매니저에게 보낼 링크의 번호. 없으면 만든다. p_new면 새로 만들고, 앞에 보낸 링크는 열리지 않는다.
create or replace function public.admin_manager(p_id text, p_new boolean default false) returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_token uuid;
begin
  perform public.need_admin();
  if not exists (select 1 from public.matches where id = p_id) then raise exception 'match_not_found'; end if;
  insert into public.match_nights as n (match_id) values (p_id)
  on conflict (match_id) do update set token = case when p_new then gen_random_uuid() else n.token end
  returning n.token into v_token;
  return v_token;
end;
$$;

-- 신청자에 번호를, 픽업에 기록이 있는지(recorded)를 더한다.
create or replace function public.admin_match(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches;
begin
  perform public.need_admin();
  select * into m from public.matches where id = p_id;
  if not found then raise exception 'match_not_found'; end if;
  return public.match_json(m) || jsonb_build_object(
    'recorded', exists (select 1 from public.match_results x where x.match_id = p_id),
    'signups', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'phone', s.phone, 'token', s.token, 'attended', s.attended, 'team', s.team, 'no', s.no, 'discount', s.discount,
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

-- 이 픽업에 온 사람들의 모든 날. 앱이 이걸로 레벨을 계산해서 바뀔 차례인 사람을 알려 준다.
create or replace function public.admin_days(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name,
      'level', (select jsonb_build_object('level', l.level, 'division', l.division) from public.player_levels l where l.user_id = s.user_id),
      'days', (select jsonb_agg(public.day_json(d) || jsonb_build_object('id', x.id) order by m.starts_at, m.id)
        from public.match_signups x join public.matches m on m.id = x.match_id join public.match_results d on d.signup_id = x.id
        where x.user_id = s.user_id and x.status = 'paid' and x.attended and m.status = 'done')) order by s.name, s.id)
    from public.match_signups s join public.match_results r on r.signup_id = s.id
    where s.match_id = p_id and s.user_id is not null and s.status = 'paid' and s.attended), '[]'::jsonb);
end;
$$;

-- 레벨 저장. p: [{"id": 신청 번호, "level": "starter", "division": 1, "hold": false}]. hold는 운영진이 답한 사람에게만 넣는다.
create or replace function public.admin_save_levels(p jsonb) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  update public.match_results r set hold = x.hold
  from jsonb_to_recordset(p) as x(id uuid, hold boolean)
  where r.signup_id = x.id and x.hold is not null;
  insert into public.player_levels (user_id, level, division)
  select distinct on (s.user_id) s.user_id, x.level, x.division
  from jsonb_to_recordset(p) as x(id uuid, level text, division int) join public.match_signups s on s.id = x.id
  where s.user_id is not null and x.level is not null
  on conflict (user_id) do update set level = excluded.level, division = excluded.division;
end;
$$;

-- ───────────── 권한 ─────────────

revoke all on function public.manager_match(uuid), public.day_json(public.match_results), public.match_mvps(text),
  public.manager_open(uuid), public.manager_save(uuid, int, jsonb), public.manager_finish(uuid, int, jsonb, jsonb),
  public.match_pick(text, uuid, jsonb, jsonb), public.admin_manager(text, boolean), public.admin_days(text), public.admin_save_levels(jsonb)
from public, anon, authenticated;
grant execute on function public.manager_open(uuid), public.manager_save(uuid, int, jsonb), public.manager_finish(uuid, int, jsonb, jsonb) to anon, authenticated;
grant execute on function public.match_pick(text, uuid, jsonb, jsonb), public.admin_manager(text, boolean), public.admin_days(text), public.admin_save_levels(jsonb) to authenticated;
