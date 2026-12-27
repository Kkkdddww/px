-- 시즌 1 사전등록: 원하는 시간과 동네, 문자 받을 번호. 친구 초대 쿠폰도 있다. 여러 번 실행해도 된다.
-- 쿠폰: 내 링크로 처음 등록한 친구 한 명에 2,000원 한 장, 한 사람이 5장까지. 매치 하나에 한 장.
-- 20270109000000_levels.sql을 먼저 실행해야 한다. 새 화면을 올리기 전에 실행해도 지금 사이트에 영향이 없다.

create table if not exists public.early_signups (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references auth.users (id) on delete cascade,
  phone      text not null unique check (phone ~ '^01[0-9]{8,9}$'),
  times      text[] not null check (cardinality(times) between 1 and 5 and times <@ array['weeknight', 'sat_day', 'sat_night', 'sun_day', 'sun_night']),
  areas      text[] not null, -- 고를 수 있는 값은 아래에서 정한다
  agreed_at  timestamptz not null default now(), -- 문자 받기와 개인정보 수집에 동의한 때
  created_at timestamptz not null default now()
);
-- 동네: 서울 5권역, 경기 4권역, 인천, 그 외. 예전 두 권역(east, north)은 서울 동북권으로 옮긴다.
alter table public.early_signups drop constraint if exists early_signups_areas_check;
update public.early_signups set areas = array(select distinct case when a in ('east', 'north') then 'northeast' else a end from unnest(areas) a)
where areas && array['east', 'north'];
alter table public.early_signups add constraint early_signups_areas_check check (cardinality(areas) between 1 and 11 and areas <@
  array['center', 'northeast', 'west', 'southwest', 'southeast', 'gg_north', 'gg_west', 'gg_east', 'gg_south', 'incheon', 'other']);
alter table public.early_signups enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
revoke all on public.early_signups from anon, authenticated;

create table if not exists public.invites (
  code       text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists invites_user on public.invites (user_id);

create table if not exists public.coupons (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  amount      int not null default 2000 check (amount > 0),
  friend_id   uuid references public.early_signups (id) on delete set null,
  friend_hash text not null, -- 같은 친구로 두 번 받지 못하게. 번호 그대로는 두지 않는다.
  expires_at  timestamptz not null default '2027-04-01 00:00+09',
  signup_id   uuid references public.match_signups (id) on delete set null, -- 쓴 신청
  created_at  timestamptz not null default now()
);
create unique index if not exists coupons_friend on public.coupons (user_id, friend_hash);
create index if not exists coupons_signup on public.coupons (signup_id);
alter table public.invites enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
alter table public.coupons enable row level security;
revoke all on public.invites, public.coupons from anon, authenticated;

alter table public.match_signups add column if not exists discount int not null default 0 check (discount >= 0);

-- 이벤트가 열려 있는 때. 끝나는 날을 바꾸려면 여기만 고친다.
create or replace function public.invite_open() returns boolean
language sql stable set search_path = public
as $$ select now() < '2027-01-21 00:00+09'::timestamptz; $$;

-- 지금 쓸 수 있는 쿠폰. 취소했거나 입금 기한이 지난 신청에 쓴 쿠폰은 다시 쓸 수 있다.
create or replace function public.free_coupons(p_user uuid) returns setof public.coupons
language sql stable security definer set search_path = public
as $$
  select c.* from public.coupons c
  left join public.match_signups s on s.id = c.signup_id
  where c.user_id = p_user and c.expires_at > now()
    and (s.id is null or s.status in ('canceled', 'refund') or (s.status = 'waiting' and s.hold_until <= now()))
  order by c.expires_at, c.created_at;
$$;

create or replace function public.leave_early() returns void
language sql security definer set search_path = public
as $$ delete from public.early_signups where user_id = auth.uid(); $$;

-- 이미 등록한 사람에게도 초대 코드를 준다.
insert into public.invites (user_id)
select e.user_id from public.early_signups e where not exists (select 1 from public.invites i where i.user_id = e.user_id);

-- 첫 화면: 내가 등록한 것과 모인 사람 수, 내 쿠폰. 20명이 되기 전에는 수를 알려 주지 않는다.
create or replace function public.early_home() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'count', (select case when count(*) >= 20 then count(*) end from public.early_signups),
    'mine', (select jsonb_build_object('phone', phone, 'times', times, 'areas', areas) from public.early_signups where user_id = auth.uid()),
    'event', public.invite_open(),
    'code', (select code from public.invites where user_id = auth.uid() order by created_at, code limit 1),
    'friends', (select count(*) from public.coupons where user_id = auth.uid()),
    'coupons', (select count(*) from public.free_coupons(auth.uid())));
$$;

-- 초대 코드(p_code)가 없던 때의 함수가 남아 있으면 지운다.
drop function if exists public.save_early(text, text[], text[]);
create or replace function public.save_early(p_phone text, p_times text[], p_areas text[], p_code text default null) returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_phone  text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_new    boolean;
  v_old    uuid;
  v_id     uuid;
  v_friend uuid;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if v_phone !~ '^01[0-9]{8,9}$' then raise exception 'invalid_phone'; end if;
  v_new := not exists (select 1 from public.early_signups where user_id = v_uid or phone = v_phone);

  -- 같은 번호로 다른 기기에서 다시 등록하면 새로 고른 것만 남긴다. 로그인한 사람의 쿠폰은 번호만으로 옮기지 않는다.
  select user_id into v_old from public.early_signups where phone = v_phone and user_id <> v_uid;
  if v_old is not null then
    if public.is_guest(v_old) then perform public.move_coupons(v_old, v_uid); end if;
    delete from public.early_signups where user_id = v_old;
  end if;

  insert into public.early_signups (user_id, phone, times, areas)
  values (v_uid, v_phone, array(select distinct unnest(p_times)), array(select distinct unnest(p_areas)))
  on conflict (user_id) do update set phone = excluded.phone, times = excluded.times, areas = excluded.areas, agreed_at = now()
  returning id into v_id;
  insert into public.invites (user_id) select v_uid where not exists (select 1 from public.invites where user_id = v_uid);

  if v_new and p_code is not null and public.invite_open() then
    -- 부른 사람을 잠가서 동시에 등록해도 5장을 넘지 않게 한다.
    select e.user_id into v_friend from public.early_signups e
    where e.user_id = (select user_id from public.invites where code = p_code) and e.user_id <> v_uid for update;
    if v_friend is not null and (select count(*) from public.coupons where user_id = v_friend) < 5 then
      insert into public.coupons (user_id, friend_id, friend_hash)
      values (v_friend, v_id, encode(sha256(convert_to(v_phone, 'UTF8')), 'hex'))
      on conflict (user_id, friend_hash) do nothing;
    end if;
  end if;
end;
$$;

-- 계정을 옮길 때 쿠폰과 초대 코드도 옮긴다. 같은 친구로 받은 것은 한 장만 남긴다.
create or replace function public.move_coupons(p_from uuid, p_to uuid) returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.invites set user_id = p_to where user_id = p_from;
  update public.coupons x set user_id = p_to
  where x.user_id = p_from and not exists (select 1 from public.coupons y where y.user_id = p_to and y.friend_hash = x.friend_hash);
end;
$$;

-- 운영자: 등록한 사람. friends: 부른 친구 수, by: 부른 사람의 번호. 레벨은 매치 화면과 같은 순서로 고른다.
create or replace function public.admin_early() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.need_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', e.id, 'phone', e.phone, 'times', e.times, 'areas', e.areas, 'created_at', e.created_at,
        'level', case when l.user_id is not null then jsonb_build_object('level', l.level, 'division', l.division)
                      when c.user_id is not null then jsonb_build_object('level', c.level, 'division', c.division)
                      when i.level is not null then jsonb_build_object('level', i.level, 'division', i.division) end,
        'friends', (select count(*) from public.coupons k where k.user_id = e.user_id),
        'by', (select b.phone from public.coupons k join public.early_signups b on b.user_id = k.user_id where k.friend_id = e.id limit 1))
      order by e.created_at)
    from public.early_signups e
    left join public.player_levels l on l.user_id = e.user_id
    left join public.cards c on c.user_id = e.user_id
    left join public.intros i on i.user_id = e.user_id), '[]'::jsonb);
end;
$$;

-- 운영자: 빼기. 가짜 번호였으면(p_fake) 그 번호로 받은 쿠폰도 거둔다. 이미 쓴 쿠폰은 두고, 신청 금액도 바꾸지 않는다.
drop function if exists public.admin_drop_early(uuid);
create or replace function public.admin_drop_early(p_id uuid, p_fake boolean default false) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  if p_fake then
    delete from public.coupons c where c.friend_id = p_id and c.id in (select f.id from public.free_coupons(c.user_id) f);
  end if;
  delete from public.early_signups where id = p_id;
end;
$$;

-- ───────────── 매치에 쓰기 ─────────────

-- coupon: 지금 신청하면 깎이는 돈. me.discount: 신청에 이미 쓴 돈
create or replace function public.match_detail(p_id text) returns jsonb
language sql stable security definer set search_path = public
as $$
  select public.match_json(m) || jsonb_build_object(
    'coupon', case when m.fee > 0 then coalesce((select least(amount, m.fee) from public.free_coupons(auth.uid()) limit 1), 0) else 0 end,
    'levels', coalesce((select jsonb_agg(jsonb_build_object('level', level, 'division', division, 'count', n)) from (
        select coalesce(l.level, c.level, i.level) as level, coalesce(l.division, c.division, i.division) as division, count(*) as n
        from public.match_signups s
        left join public.player_levels l on l.user_id = s.user_id
        left join public.cards c on c.user_id = s.user_id
        left join public.intros i on i.user_id = s.user_id
        where s.match_id = m.id and s.status in ('sent', 'paid') and coalesce(l.level, c.level, i.level) is not null
        group by 1, 2) x), '[]'::jsonb),
    'me', (
      select jsonb_build_object('name', s.name, 'status', s.status, 'hold_until', s.hold_until, 'attended', s.attended, 'discount', s.discount,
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
  c       public.coupons;
  v_off   int := 0;
  v_id    uuid;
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

  -- 쿠폰이 있으면 한 장 쓴다. 두 매치에 동시에 신청해도 한 장을 두 번 쓰지 못하게 잠그고 다시 본다.
  if m.fee > 0 then
    perform 1 from public.coupons where user_id = v_uid for update;
    select * into c from public.free_coupons(v_uid) limit 1;
    if c.id is not null then v_off := least(c.amount, m.fee); end if;
  end if;

  -- 그날 밤 12시까지. 밤 9시가 넘어 신청하면 다음 날 낮 12시까지.
  insert into public.match_signups (match_id, user_id, name, phone, discount, status, hold_until)
  values (p_id, v_uid, v_name, v_phone, v_off, case when m.fee = v_off then 'paid' else 'waiting' end,
    least(m.starts_at, (date_trunc('day', v_local) + case when extract(hour from v_local) < 21 then interval '24 hours'
                                                          else interval '36 hours' end) at time zone 'Asia/Seoul'))
  returning id into v_id;
  if v_off > 0 then update public.coupons set signup_id = v_id where id = c.id; end if;
  return public.match_detail(p_id);
end;
$$;

-- 쿠폰으로 다 냈으면 돌려줄 돈이 없다.
create or replace function public.match_leave(p_id text) returns jsonb
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.matches where id = p_id and status in ('open', 'confirmed') and starts_at > now()) then
    raise exception 'match_closed';
  end if;
  update public.match_signups s set canceled_at = now(),
    status = case when s.status = 'waiting' or (select fee from public.matches where id = p_id) <= s.discount then 'canceled' else 'refund' end
  where match_id = p_id and user_id = auth.uid() and status in ('waiting', 'sent', 'paid');
  if not found then raise exception 'not_joined'; end if;
  return public.match_detail(p_id);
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
        'id', s.id, 'name', s.name, 'phone', s.phone, 'token', s.token, 'attended', s.attended, 'team', s.team, 'discount', s.discount,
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
      status = case when s.status = 'waiting' or m.fee <= s.discount then 'canceled' else 'refund' end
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

-- 로그인하면 사전등록과 쿠폰도 옮긴다 (20270107000000_kakao_login.sql의 함수에 더했다).
create or replace function public.login_finish(p_code uuid) returns boolean
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_old uuid;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if public.is_guest(v_uid) then raise exception 'login_required'; end if;
  delete from public.login_moves
  where code_hash = encode(sha256(convert_to(p_code::text, 'UTF8')), 'hex') and expires_at > now()
  returning user_id into v_old;
  if v_old is null or v_old = v_uid or not public.is_guest(v_old) then return false; end if;

  -- 매치: 같은 매치에 두 계정이 다 신청했으면 카카오 계정 것만 둔다.
  update public.match_signups x set user_id = v_uid
  where x.user_id = v_old
    and (x.status not in ('waiting', 'sent', 'paid')
      or not exists (select 1 from public.match_signups y
                     where y.match_id = x.match_id and y.user_id = v_uid and y.status in ('waiting', 'sent', 'paid')));
  update public.player_levels set user_id = v_uid
  where user_id = v_old and not exists (select 1 from public.player_levels where user_id = v_uid);

  -- 농구 카드: 한 사람에 한 장. 카카오 계정에 이미 있으면 그걸 쓰고, 이 기기의 카드는 지도에서 내린다.
  update public.cards set user_id = v_uid
  where user_id = v_old and not exists (select 1 from public.cards where user_id = v_uid);
  update public.cards set is_public = false where user_id = v_old;

  -- 사전등록: 이 기기에서 방금 한 것을 남긴다.
  if exists (select 1 from public.early_signups where user_id = v_old) then
    delete from public.early_signups where user_id = v_uid;
    update public.early_signups set user_id = v_uid where user_id = v_old;
  end if;

  perform public.move_coupons(v_old, v_uid);

  -- 코트 지도
  update public.checkins set user_id = v_uid where user_id = v_old;
  update public.plans x set user_id = v_uid
  where x.user_id = v_old
    and not exists (select 1 from public.plans y where y.court_id = x.court_id and y.planned_at = x.planned_at and y.user_id = v_uid);
  update public.feedback x set user_id = v_uid
  where x.user_id = v_old and not exists (select 1 from public.feedback y where y.checkin_id = x.checkin_id and y.user_id = v_uid);
  update public.device_trust n set score = least(n.score, o.score), updated_at = now() -- 로그인으로 점수를 되돌리지 못하게
  from public.device_trust o where n.user_id = v_uid and o.user_id = v_old;
  update public.device_trust set user_id = v_uid
  where user_id = v_old and not exists (select 1 from public.device_trust where user_id = v_uid);
  return true;
end;
$$;

revoke all on function public.early_home(), public.leave_early(), public.admin_early(), public.invite_open(), public.free_coupons(uuid), public.move_coupons(uuid, uuid),
  public.save_early(text, text[], text[], text), public.admin_drop_early(uuid, boolean)
from public, anon, authenticated;
grant execute on function public.early_home() to anon, authenticated;
grant execute on function public.leave_early(), public.admin_early(), public.save_early(text, text[], text[], text), public.admin_drop_early(uuid, boolean) to authenticated;
