-- 처음 로그인한 사람에게 묻는 이름, 포지션, 수준. 여러 번 실행해도 된다.
-- 20270107000000_kakao_login.sql을 먼저 실행해야 한다.

create table if not exists public.intros (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  name       text check (char_length(name) between 1 and 8 and name = btrim(name)), -- 건너뛴 것은 null
  position   text check (position in ('guard', 'forward', 'center')),
  level      text check (level in ('beginner', 'amateur', 'semipro', 'player')),
  division   int check (division in (1, 2)),
  updated_at timestamptz not null default now(),
  check ((level is null) = (division is null))
);
alter table public.intros enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
revoke all on public.intros from anon, authenticated;

-- 로그인했고, 아직 답하지 않았고, 농구 카드도 없는 사람에게만 묻는다.
create or replace function public.intro_needed() returns boolean
language sql stable security definer set search_path = public
as $$
  select auth.uid() is not null and not public.is_guest(auth.uid())
    and not exists (select 1 from public.intros where user_id = auth.uid())
    and not exists (select 1 from public.cards where user_id = auth.uid());
$$;

create or replace function public.save_intro(p_name text, p_position text, p_level text, p_division int) returns void
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or public.is_guest(v_uid) then raise exception 'login_required'; end if;
  insert into public.intros (user_id, name, position, level, division)
  values (v_uid, nullif(btrim(p_name), ''), p_position, p_level, p_division)
  on conflict (user_id) do update set name = excluded.name, position = excluded.position,
    level = excluded.level, division = excluded.division, updated_at = now();
end;
$$;

-- 수준은 운영자가 맞춘 것, 농구 카드, 처음 답한 것 순서로 쓴다.
create or replace function public.match_detail(p_id text) returns jsonb
language sql stable security definer set search_path = public
as $$
  select public.match_json(m) || jsonb_build_object(
    'levels', coalesce((select jsonb_agg(jsonb_build_object('level', level, 'division', division, 'count', n)) from (
        select coalesce(l.level, c.level, i.level) as level, coalesce(l.division, c.division, i.division) as division, count(*) as n
        from public.match_signups s
        left join public.player_levels l on l.user_id = s.user_id
        left join public.cards c on c.user_id = s.user_id
        left join public.intros i on i.user_id = s.user_id
        where s.match_id = m.id and s.status in ('sent', 'paid') and coalesce(l.level, c.level, i.level) is not null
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

-- 내 프로필에 처음 답한 것(intro)을 더한다.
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
        'wins', r.wins, 'losses', r.losses, 'mvp', s.id in (select public.match_mvps(m.id)), 'praises', public.match_praise_count(s.id))
        order by m.starts_at desc)
      from public.match_signups s join public.matches m on m.id = s.match_id
      left join public.venues v on v.id = m.venue_id
      cross join lateral public.match_record(s.id) r
      where s.user_id = auth.uid() and s.status = 'paid' and s.attended and m.status = 'done'), '[]'::jsonb));
$$;

revoke all on function public.intro_needed(), public.save_intro(text, text, text, int) from public, anon, authenticated;
grant execute on function public.intro_needed(), public.save_intro(text, text, text, int) to authenticated;
