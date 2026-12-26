-- 칭찬이 쌓이는 프로필, 신청한 사람 레벨, 체육관 정보. 20270105000000_matches.sql 다음에 실행한다. 두 번 실행해도 괜찮다.

alter table public.venues add column if not exists size text not null default '' check (char_length(size) <= 30);          -- 28m × 15m
alter table public.venues add column if not exists facilities text[] not null default '{}'
  check (facilities <@ array['parking_free', 'parking_paid', 'no_parking', 'shower', 'toilet', 'changing', 'locker', 'water', 'drinks', 'shoes', 'ball', 'cooling']::text[]);
alter table public.venues add column if not exists guide text not null default '' check (char_length(guide) <= 600);        -- 가는 길, 주차

-- 같이 뛴 사람이 고른 칭찬 하나하나. 앞의 다섯은 능력치(슛, 드리블, 패스, 수비, 체력)로 쌓인다.
create table if not exists public.match_praises (
  match_id text not null references public.matches (id) on delete cascade,
  voter    uuid not null references public.match_signups (id) on delete cascade,
  target   uuid not null references public.match_signups (id) on delete cascade,
  kind     text not null check (kind in ('shot', 'dribble', 'pass', 'defense', 'stamina', 'again', 'manner', 'mood', 'unselfish', 'care')),
  primary key (match_id, voter, target, kind),
  check (voter <> target)
);
create index if not exists match_praises_target on public.match_praises (target);
alter table public.match_praises enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
revoke all on public.match_praises from anon, authenticated;

-- 예전 투표에서 고른 '또 뛰고 싶은 사람'을 옮긴다.
insert into public.match_praises (match_id, voter, target, kind)
select v.match_id, v.voter, t, 'again' from public.match_votes v cross join lateral unnest(v.likes) t
where t <> v.voter and exists (select 1 from public.match_signups s where s.id = t)
on conflict do nothing;
update public.match_votes set likes = '{}' where likes <> '{}';

-- 투표가 끝난 뒤, 이 사람이 이 매치에서 받은 칭찬 수: {"shot": 2, "again": 5}
create or replace function public.match_praise_count(p_signup uuid) returns jsonb
language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) from (
    select p.kind, count(*) as n from public.match_praises p join public.matches m on m.id = p.match_id
    where p.target = p_signup and m.status = 'done' and m.done_at + interval '24 hours' <= now()
    group by p.kind) x;
$$;

create or replace function public.match_json(m public.matches) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'id', m.id, 'starts_at', m.starts_at, 'minutes', m.minutes, 'fee', m.fee, 'capacity', m.capacity, 'min_paid', m.min_paid,
    'level', m.level, 'gender', m.gender, 'note', m.note, 'status', m.status, 'area', m.area,
    'left', greatest(0, m.capacity - public.match_taken(m.id)),
    'venue', (select jsonb_build_object('id', v.id, 'name', v.name, 'area', v.area, 'address', v.address, 'photo_url', v.photo_url,
                'size', v.size, 'facilities', v.facilities, 'guide', v.guide)
              from public.venues v where v.id = m.venue_id));
$$;

-- 매치 하나, 내 신청, 신청한 사람들의 레벨 수(이름 없이). 입금 전인 사람은 레벨에 넣지 않는다.
create or replace function public.match_detail(p_id text) returns jsonb
language sql stable security definer set search_path = public
as $$
  select public.match_json(m) || jsonb_build_object(
    'levels', coalesce((select jsonb_agg(jsonb_build_object('level', level, 'division', division, 'count', n)) from (
        select coalesce(l.level, c.level) as level, coalesce(l.division, c.division) as division, count(*) as n
        from public.match_signups s
        left join public.player_levels l on l.user_id = s.user_id
        left join public.cards c on c.user_id = s.user_id
        where s.match_id = m.id and s.status in ('sent', 'paid') and coalesce(l.level, c.level) is not null
        group by 1, 2) x), '[]'::jsonb),
    'me', (
      select jsonb_build_object('name', s.name, 'status', s.status, 'hold_until', s.hold_until, 'attended', s.attended,
        'account', case when s.status in ('waiting', 'sent') then
          (select jsonb_build_object('bank', a.bank, 'number', a.number, 'holder', a.holder) from public.match_account a) end)
      from public.match_signups s
      where s.match_id = m.id and s.user_id = auth.uid() and s.status <> 'canceled'
        and not (s.status = 'waiting' and s.hold_until <= now())
      order by (s.status = 'refund'), s.created_at desc limit 1))
  from public.matches m where m.id = p_id;
$$;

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
    'vote', (select jsonb_build_object('mvp', v.mvp, 'praises', coalesce((select jsonb_object_agg(target, kinds) from (
        select x.target, jsonb_agg(x.kind) as kinds from public.match_praises x where x.match_id = p_id and x.voter = s.id group by x.target) y), '{}'::jsonb))
      from public.match_votes v where v.match_id = p_id and v.voter = s.id),
    'nth', (select count(*) from public.match_signups x join public.matches y on y.id = x.match_id
            where x.user_id = s.user_id and x.status = 'paid' and x.attended and y.status = 'done' and y.starts_at <= m.starts_at),
    'praises', case when v_closed then public.match_praise_count(s.id) end,
    'mvp', case when v_closed then (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
            from public.match_signups p where p.id in (select public.match_mvps(p_id))) end);
end;
$$;

-- p_praises: {"신청 번호": ["shot", "again"]}. 다시 보내면 통째로 바뀐다.
drop function if exists public.match_vote(text, uuid, uuid[]);
create or replace function public.match_vote(p_id text, p_mvp uuid, p_praises jsonb) returns void
language plpgsql security definer set search_path = public
as $$
declare v_me uuid;
begin
  select s.id into v_me from public.match_signups s join public.matches m on m.id = s.match_id
  where m.id = p_id and m.status = 'done' and m.done_at + interval '24 hours' > now()
    and s.user_id = auth.uid() and s.status = 'paid' and s.attended
  for update of s;
  if v_me is null then raise exception 'vote_closed'; end if;
  if exists (select 1 from (select p_mvp as x union all select k::uuid from jsonb_object_keys(coalesce(p_praises, '{}'::jsonb)) k) t
      where x is not null and (x = v_me or not exists (
        select 1 from public.match_signups p where p.id = x and p.match_id = p_id and p.status = 'paid' and p.attended))) then
    raise exception 'invalid_vote';
  end if;
  insert into public.match_votes (match_id, voter, mvp) values (p_id, v_me, p_mvp)
  on conflict (match_id, voter) do update set mvp = excluded.mvp;
  delete from public.match_praises where match_id = p_id and voter = v_me;
  insert into public.match_praises (match_id, voter, target, kind)
  select distinct p_id, v_me, e.key::uuid, k
  from jsonb_each(coalesce(p_praises, '{}'::jsonb)) e cross join lateral jsonb_array_elements_text(e.value) k;
end;
$$;

-- 내 프로필. 지난 매치마다 승패와 받은 칭찬을 주고, 시즌별 합계는 화면에서 낸다.
create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'name', (select s.name from public.match_signups s where s.user_id = auth.uid() order by s.created_at desc limit 1),
    'level', (select jsonb_build_object('level', l.level, 'division', l.division) from public.player_levels l where l.user_id = auth.uid()),
    'upcoming', coalesce((select jsonb_agg(public.match_json(m) || jsonb_build_object('my_status', s.status) order by m.starts_at)
      from public.match_signups s join public.matches m on m.id = s.match_id
      where s.user_id = auth.uid() and m.status in ('open', 'confirmed') and m.starts_at > now()
        and (s.status in ('sent', 'paid') or (s.status = 'waiting' and s.hold_until > now()))), '[]'::jsonb),
    'past', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'starts_at', m.starts_at, 'place', coalesce(v.name, m.area || ' 근처'),
        'wins', r.wins, 'losses', r.losses, 'mvp', s.id in (select public.match_mvps(m.id)), 'praises', public.match_praise_count(s.id))
        order by m.starts_at desc)
      from public.match_signups s join public.matches m on m.id = s.match_id
      left join public.venues v on v.id = m.venue_id
      cross join lateral public.match_record(s.id) r
      where s.user_id = auth.uid() and s.status = 'paid' and s.attended and m.status = 'done'), '[]'::jsonb));
$$;

create or replace function public.admin_home() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return jsonb_build_object(
    'account', (select jsonb_build_object('bank', bank, 'number', number, 'holder', holder) from public.match_account),
    'venues', coalesce((select jsonb_agg(to_jsonb(v) - 'created_at' order by v.name) from public.venues v), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(public.match_json(m) || jsonb_build_object(
        'joined', public.match_taken(m.id),
        'paid', (select count(*) from public.match_signups s where s.match_id = m.id and s.status = 'paid'),
        'sent', (select count(*) from public.match_signups s where s.match_id = m.id and s.status = 'sent'),
        'refunds', (select count(*) from public.match_signups s where s.match_id = m.id and s.status = 'refund')) order by m.starts_at)
      from (select * from public.matches order by starts_at desc limit 200) m), '[]'::jsonb));
end;
$$;

drop function if exists public.admin_save_venue(uuid, text, text, text, text);
create or replace function public.admin_save_venue(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  perform public.need_admin();
  insert into public.venues (id, name, area, address, photo_url, size, facilities, guide)
  values (coalesce(p_id, gen_random_uuid()), btrim(p ->> 'name'), btrim(p ->> 'area'), btrim(coalesce(p ->> 'address', '')),
    nullif(p ->> 'photo_url', ''), btrim(coalesce(p ->> 'size', '')),
    array(select jsonb_array_elements_text(coalesce(p -> 'facilities', '[]'::jsonb))), btrim(coalesce(p ->> 'guide', '')))
  on conflict (id) do update set name = excluded.name, area = excluded.area, address = excluded.address, photo_url = excluded.photo_url,
    size = excluded.size, facilities = excluded.facilities, guide = excluded.guide
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.match_praise_count(uuid), public.match_vote(text, uuid, jsonb), public.admin_save_venue(uuid, jsonb)
from public, anon, authenticated;
grant execute on function public.match_vote(text, uuid, jsonb), public.admin_save_venue(uuid, jsonb) to authenticated;
