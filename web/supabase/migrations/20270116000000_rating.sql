-- 새 평점과 원픽: 한 경기에 만든 점수로 매기는 평점, 매니저가 혼자 정하는 원픽, 함께 뛴 모두에게 남기는 칭찬, 승급전. 여러 번 실행해도 된다.
-- 앞의 파일(20270115000000_gyms.sql까지)을 모두 실행한 다음에 실행한다. 새 화면을 올리기 전에 먼저 실행한다.
-- 평점과 레벨은 앱(web/src/lib/engine.ts)이 계산하고 여기에는 결과와 재료만 넣는다. 규칙은 docs/tapin-level-system.md에 있다.

do $$
begin
  if to_regclass('public.gyms') is null or to_regclass('public.match_results') is null then
    raise exception '먼저 20270114000000_records.sql과 20270115000000_gyms.sql을 실행해 주세요';
  end if;
  -- 예전에는 "나와 견준 사람의 레벨"이었다. 이제 매니저에게 "이 레벨에서 뛸 만한가요?"라고 물어본 레벨을 적는다
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'match_results' and column_name = 'peer') then
    alter table public.match_results rename column peer to asked;
  end if;
end;
$$;

-- 평점이 나온 재료. 예전 식으로 매긴 날에는 비어 있고, 그런 날은 평점이 없는 날로 본다.
alter table public.match_results add column if not exists diff smallint check (diff between -900 and 900); -- 뛴 경기의 팀 점수 차를 모두 더한 것
alter table public.match_results add column if not exists side smallint check (side between 1 and 5);      -- 한 팀에서 함께 뛰는 사람 수
alter table public.match_results add column if not exists one numeric(4, 1) check (one > 0);               -- 평점 1점이 되는 점수
alter table public.match_results add column if not exists mean numeric(5, 1);                              -- 그날 모두가 한 경기에 만든 점수의 평균

-- ───────────── 안에서만 쓰는 함수 ─────────────

-- 앱의 DayRow 모양으로 바꾼다 (web/src/lib/records.ts). 기록이 없거나 예전 식으로 매긴 날은 null
create or replace function public.day_json(r public.match_results) returns jsonb
language sql stable security definer set search_path = public
as $$
  select case when r.mean is null then null else jsonb_build_object(
    'own', r.level, 'points', r.points, 'good', r.good, 'win', r.win, 'lose', r.lose, 'played', r.played, 'rating', r.rating,
    'diff', r.diff, 'on', r.side, 'one', r.one, 'mean', r.mean,
    'group', r.group_level, 'asked', r.asked, 'ring', r.ring, 'short', r.short, 'hold', r.hold) end;
$$;

-- 원픽: 매니저가 고른 한 명. 기록을 보내면 바로 나온다.
create or replace function public.match_mvps(p_match text) returns setof uuid
language sql stable security definer set search_path = public
as $$
  select s.id from public.match_nights n
  join public.matches m on m.id = n.match_id and m.status = 'done'
  join public.match_signups s on s.id = n.star and s.attended
  where n.match_id = p_match;
$$;

-- ───────────── 매니저가 쓰는 함수 ─────────────

-- 신청한 사람마다 이 픽업 전까지 뛴 날들. 오늘 누구의 레벨을 물을지 앱이 정할 때만 쓰고, 득점처럼 쓰지 않는 것은 주지 않는다.
-- manager_open에 넣지 않고 따로 둔다. 앞의 파일이나 코트 목록 파일을 나중에 실행해도 이 값이 사라지지 않는다.
-- {"신청 번호": [{"own", "rating", ...}]}. 처음인 사람은 빈 목록이다.
create or replace function public.manager_days(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches := public.manager_match(p_token);
begin
  return (select coalesce(jsonb_object_agg(s.id, coalesce((
      select jsonb_agg(jsonb_build_object('own', d.level, 'rating', d.rating, 'played', d.played, 'group', d.group_level,
          'asked', d.asked, 'ring', d.ring, 'short', d.short, 'hold', d.hold) order by y.starts_at, y.id)
      from public.match_signups x join public.matches y on y.id = x.match_id join public.match_results d on d.signup_id = x.id
      where x.user_id = s.user_id and x.status = 'paid' and x.attended and y.status = 'done' and y.starts_at < m.starts_at
        and d.mean is not null), '[]'::jsonb)), '{}'::jsonb)
    from public.match_signups s where s.match_id = m.id and s.status = 'paid');
end;
$$;

-- 픽업 끝내기: 출석, 팀, 번호, 경기, 평점, 원픽을 넣는다. 고친 뒤 다시 불러도 되고, 칭찬하는 하루는 처음 끝낸 때부터 센다.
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
  -- 고친 기록으로 바꿔 넣어도 운영진이 레벨을 확인한 답(hold)은 남긴다. 매니저의 답이 바뀌었으면 다시 확인한다.
  insert into public.match_results as r (signup_id, match_id, level, points, good, win, lose, played, rating, diff, side, one, mean, group_level, asked, ring, short)
  select s.id, m.id, x.level, x.points, x.good, x.win, x.lose, x.played, x.rating, x.diff, x."on", x.one, x.mean, x."group",
    x.asked, case when x.asked is not null then x.ring end, coalesce(x.short, false)
  from jsonb_to_recordset(p -> 'results') as x(id uuid, level smallint, points smallint, good smallint, win smallint, lose smallint,
    played smallint, rating numeric, diff smallint, "on" smallint, one numeric, mean numeric, "group" numeric, asked smallint, ring boolean, short boolean)
  join public.match_signups s on s.id = x.id and s.match_id = m.id and s.status = 'paid' and s.attended
  on conflict (signup_id) do update set level = excluded.level, points = excluded.points, good = excluded.good, win = excluded.win,
    lose = excluded.lose, played = excluded.played, rating = excluded.rating, diff = excluded.diff, side = excluded.side, one = excluded.one,
    mean = excluded.mean, group_level = excluded.group_level, asked = excluded.asked, ring = excluded.ring, short = excluded.short,
    hold = case when (r.asked, r.ring) is not distinct from (excluded.asked, excluded.ring) then r.hold end;

  update public.match_nights set star = (select s.id from public.match_signups s
    where s.id = (p ->> 'star')::uuid and s.match_id = m.id and s.status = 'paid' and s.attended)
  where match_id = m.id;
  update public.matches set status = 'done', done_at = coalesce(done_at, now()) where id = m.id;
  return v_rev;
end;
$$;

-- ───────────── 참가자가 쓰는 함수 ─────────────

-- 끝난 뒤 화면. 원픽은 바로 주고, 받은 칭찬은 하루가 지나야 준다.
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
    'vote', (select jsonb_build_object('praises', coalesce((select jsonb_object_agg(target, kinds) from (
        select x.target, jsonb_agg(x.kind) as kinds from public.match_praises x where x.match_id = p_id and x.voter = s.id group by x.target) y), '{}'::jsonb))
      from public.match_votes v where v.match_id = p_id and v.voter = s.id),
    'nth', (select count(*) from public.match_signups x join public.matches y on y.id = x.match_id
            where x.user_id = s.user_id and x.status = 'paid' and x.attended and y.status = 'done' and y.starts_at <= m.starts_at),
    'praises', case when v_closed then public.match_praise_count(s.id) end,
    'mvp', (select coalesce(jsonb_agg(p.name), '[]'::jsonb) from public.match_signups p where p.id in (select public.match_mvps(p_id))),
    'star', s.id in (select public.match_mvps(p_id)));
end;
$$;

-- 칭찬 보내기. 함께 뛴 모두 가운데 세 명부터 다섯 명까지, 한 명에게 말 하나씩, 말은 서로 다르게. 보내면 그날 기록이 열린다.
-- p_praises: {"신청 번호": ["pass"]}. 다시 보내면 통째로 바뀐다. 원픽은 매니저가 정하므로 p_target과 p_shape는 쓰지 않는다(예전 화면이 보내던 자리).
create or replace function public.match_pick(p_id text, p_target uuid, p_shape jsonb, p_praises jsonb) returns void
language plpgsql security definer set search_path = public
as $$
declare me public.match_signups; v_all jsonb := coalesce(p_praises, '{}'::jsonb); v_n int; v_need int;
begin
  select s.* into me from public.match_signups s join public.matches m on m.id = s.match_id
  where m.id = p_id and m.status = 'done' and m.done_at + interval '24 hours' > now()
    and s.user_id = auth.uid() and s.status = 'paid' and s.attended
  for update of s;
  if not found then raise exception 'vote_closed'; end if;

  if jsonb_typeof(v_all) <> 'object' or exists (select 1 from jsonb_each(v_all) e where jsonb_typeof(e.value) <> 'array') then
    raise exception 'invalid_vote';
  end if;
  select count(*) into v_n from jsonb_object_keys(v_all);
  select least(3, count(*)) into v_need from public.match_signups p
  where p.match_id = p_id and p.status = 'paid' and p.attended and p.id <> me.id and p.no is not null;
  if v_n not between v_need and 5
    or exists (select 1 from jsonb_each(v_all) e where jsonb_array_length(e.value) <> 1)
    or (select count(distinct e.value) from jsonb_each(v_all) e) <> v_n
    or exists (select 1 from jsonb_object_keys(v_all) k where k = me.id::text or not exists (
      select 1 from public.match_signups p where p.id::text = k and p.match_id = p_id and p.status = 'paid' and p.attended)) then
    raise exception 'invalid_vote';
  end if;

  insert into public.match_votes (match_id, voter) values (p_id, me.id) on conflict (match_id, voter) do nothing;
  delete from public.match_praises where match_id = p_id and voter = me.id;
  insert into public.match_praises (match_id, voter, target, kind)
  select p_id, me.id, e.key::uuid, e.value ->> 0 from jsonb_each(v_all) e;
end;
$$;
-- 예전 투표. 위의 규칙을 거치지 않고 칭찬을 넣을 수 있어서 없앤다. 20270114000000_records.sql 뒤로는 앱이 쓰지 않는다.
drop function if exists public.match_vote(text, uuid, jsonb);

-- 내 프로필. 원픽은 바로 나오고, 받은 칭찬과 매니저의 답(ring)은 하루가 지나야 나온다.
-- circles: 내가 원픽일 때 받은 원. 매니저의 원은 team이 없고, 하루가 지나면 나를 칭찬한 사람마다 팀만 하나씩 더한다. 누가 칭찬했는지는 주지 않는다.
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
        'team', s.team, 'no', s.no,
        'day', public.day_json(d) || case when w.hot then '{"ring": null}'::jsonb else '{}'::jsonb end,
        'can_vote', w.hot,
        'voted', exists (select 1 from public.match_votes x where x.match_id = m.id and x.voter = s.id),
        'circles', case when w.mvp then jsonb_build_array(jsonb_build_object('team', null, 'shape', n.data #> '{star,shape}'))
          || coalesce((select jsonb_agg(jsonb_build_object('team', p.team, 'shape', null) order by p.team)
            from public.match_signups p where not w.hot and p.team is not null
              and p.id in (select x.voter from public.match_praises x where x.match_id = m.id and x.target = s.id)), '[]'::jsonb) end)
        order by m.starts_at desc)
      from public.match_signups s join public.matches m on m.id = s.match_id
      left join public.venues v on v.id = m.venue_id
      left join public.match_results d on d.signup_id = s.id
      left join public.match_nights n on n.match_id = m.id
      cross join lateral public.match_record(s.id) r
      cross join lateral (select s.id in (select public.match_mvps(m.id)) as mvp, m.done_at + interval '24 hours' > now() as hot) w
      where s.user_id = auth.uid() and s.status = 'paid' and s.attended and m.status = 'done'), '[]'::jsonb));
$$;

-- ───────────── 운영자만 쓰는 함수 ─────────────

-- rule: 이 파일을 실행했는지 운영자 화면이 알아보는 값
create or replace function public.admin_match(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare m public.matches;
begin
  perform public.need_admin();
  select * into m from public.matches where id = p_id;
  if not found then raise exception 'match_not_found'; end if;
  return public.match_json(m) || jsonb_build_object(
    'rule', 2,
    'recorded', exists (select 1 from public.match_results x where x.match_id = p_id and x.mean is not null),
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
        where x.user_id = s.user_id and x.status = 'paid' and x.attended and m.status = 'done' and d.mean is not null)) order by s.name, s.id)
    from public.match_signups s join public.match_results r on r.signup_id = s.id and r.mean is not null
    where s.match_id = p_id and s.user_id is not null and s.status = 'paid' and s.attended), '[]'::jsonb);
end;
$$;

-- ───────────── 권한 ─────────────

revoke all on function public.day_json(public.match_results), public.match_mvps(text), public.manager_days(uuid),
  public.manager_finish(uuid, int, jsonb, jsonb), public.match_after(text), public.match_pick(text, uuid, jsonb, jsonb), public.my_profile(),
  public.admin_match(text), public.admin_days(text)
from public, anon, authenticated;
grant execute on function public.manager_days(uuid), public.manager_finish(uuid, int, jsonb, jsonb) to anon, authenticated;
grant execute on function public.match_after(text), public.match_pick(text, uuid, jsonb, jsonb), public.my_profile(), public.admin_match(text), public.admin_days(text) to authenticated;
