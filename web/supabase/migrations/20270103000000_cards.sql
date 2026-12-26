-- 농구 카드. 기획: docs/tapin-platform-roadmap.md 1단계
-- 기기(익명 계정)마다 카드 한 장. 테이블은 직접 열지 않고 아래 함수로만 읽고 쓴다.
-- 카드는 링크를 아는 사람만 본다. is_public이면 지도와 첫 화면에도 나온다.

create table public.cards (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users (id) on delete cascade,
  slug        text not null unique,                    -- 주소: /p/{slug}
  serial      int not null unique,                     -- 만든 순서. 1000번까지 1기
  name        text not null check (char_length(name) between 1 and 8 and name = btrim(name)),
  jersey      int  not null check (jersey between 0 and 99),
  position    text not null check (position in ('PG', 'SG', 'SF', 'PF', 'C')),
  height      int  not null check (height between 130 and 230),
  weight      int  check (weight between 30 and 180),  -- 안 적으면 null
  sido        text not null check (char_length(sido) between 2 and 4),
  sigungu     text not null check (char_length(sigungu) between 2 and 8),
  years       text not null check (years in ('0', '1-3', '4-6', '7-10', '10+')),
  level       text not null check (level in ('beginner', 'amateur', 'semipro', 'player')),
  division    int  not null check (division in (1, 2)),
  shooting    int  not null check (shooting between 1 and 5),
  dribble     int  not null check (dribble between 1 and 5),
  passing     int  not null check (passing between 1 and 5),
  defense     int  not null check (defense between 1 and 5),
  stamina     int  not null check (stamina between 1 and 5),
  white       boolean not null default false,          -- 1기 전용 흰색 카드
  is_public   boolean not null default false,
  hidden      boolean not null default false,          -- 관리자용: 문제 있는 카드 숨기기
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (shooting + dribble + passing + defense + stamina = 15),
  check (not white or serial <= 1000)
);
create index cards_region on public.cards (sido, sigungu) where not hidden;

-- 번호는 카드가 실제로 만들어질 때만 하나씩 오른다. 지운 번호는 다시 쓰지 않는다.
create table public.card_counter (
  only_row  boolean primary key default true check (only_row),
  last      int not null default 0
);
insert into public.card_counter default values;

alter table public.cards        enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
alter table public.card_counter enable row level security;
revoke all on public.cards, public.card_counter from anon, authenticated;

-- 화면에 내보내는 모양 (user_id, id는 내보내지 않는다)
create or replace function public.card_json(c public.cards) returns jsonb
language sql immutable set search_path = public
as $$
  select jsonb_build_object(
    'slug', c.slug, 'serial', c.serial, 'name', c.name, 'jersey', c.jersey, 'position', c.position,
    'height', c.height, 'weight', c.weight, 'sido', c.sido, 'sigungu', c.sigungu, 'years', c.years,
    'level', c.level, 'division', c.division,
    'stats', jsonb_build_array(c.shooting, c.dribble, c.passing, c.defense, c.stamina),
    'white', c.white, 'is_public', c.is_public
  );
$$;

-- 만들기·고치기 ---------------------------------------------------------------
create or replace function public.save_card(
  p_name text, p_jersey int, p_position text, p_height int, p_weight int,
  p_sido text, p_sigungu text, p_years text, p_level text, p_division int, p_stats int[]
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_row  public.cards;
  v_no   int;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if array_length(p_stats, 1) is distinct from 5 then raise exception 'invalid_stats'; end if;

  -- 같은 기기에서 두 번 눌러도 한 장만 만들어지게 한다.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  update public.cards set
    name = btrim(p_name), jersey = p_jersey, position = p_position, height = p_height, weight = p_weight,
    sido = p_sido, sigungu = p_sigungu, years = p_years, level = p_level, division = p_division,
    shooting = p_stats[1], dribble = p_stats[2], passing = p_stats[3], defense = p_stats[4], stamina = p_stats[5],
    updated_at = now()
  where user_id = v_uid
  returning * into v_row;
  if found then return public.card_json(v_row); end if;

  update public.card_counter set last = last + 1 returning last into v_no;
  insert into public.cards (user_id, slug, serial, name, jersey, position, height, weight, sido, sigungu, years,
                            level, division, shooting, dribble, passing, defense, stamina)
  values (v_uid, substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), v_no, btrim(p_name), p_jersey, p_position,
          p_height, p_weight, p_sido, p_sigungu, p_years, p_level, p_division,
          p_stats[1], p_stats[2], p_stats[3], p_stats[4], p_stats[5])
  returning * into v_row;
  return public.card_json(v_row);
end;
$$;

-- 공개 여부, 1기 흰색 카드
create or replace function public.set_card_options(p_public boolean, p_white boolean) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare v_row public.cards;
begin
  update public.cards
  set is_public = p_public, white = p_white and serial <= 1000, updated_at = now()
  where user_id = auth.uid()
  returning * into v_row;
  if not found then raise exception 'card_not_found'; end if;
  return public.card_json(v_row);
end;
$$;

create or replace function public.delete_card() returns void
language sql security definer set search_path = public
as $$ delete from public.cards where user_id = auth.uid(); $$;

-- 읽기 ----------------------------------------------------------------------
create or replace function public.my_card() returns jsonb
language sql stable security definer set search_path = public
as $$ select public.card_json(c) from public.cards c where c.user_id = auth.uid(); $$;

create or replace function public.card_by_slug(p_slug text) returns jsonb
language sql stable security definer set search_path = public
as $$ select public.card_json(c) from public.cards c where c.slug = p_slug and not c.hidden; $$;

-- 첫 화면: 최근에 공개한 카드
create or replace function public.recent_cards() returns setof jsonb
language sql stable security definer set search_path = public
as $$
  select public.card_json(c) from public.cards c
  where c.is_public and not c.hidden order by c.serial desc limit 8;
$$;

-- 지도: 구별 인원. 5명이 안 되는 곳은 누군지 알 수 있으므로 포지션별 인원을 내보내지 않는다.
create or replace function public.people_map()
returns table (sido text, sigungu text, total int, positions jsonb)
language sql stable security definer set search_path = public
as $$
  select c.sido, c.sigungu, count(*)::int,
    case when count(*) >= 5 then jsonb_build_object(
      'PG', count(*) filter (where c.position = 'PG'), 'SG', count(*) filter (where c.position = 'SG'),
      'SF', count(*) filter (where c.position = 'SF'), 'PF', count(*) filter (where c.position = 'PF'),
      'C',  count(*) filter (where c.position = 'C')) end
  from public.cards c where not c.hidden
  group by c.sido, c.sigungu;
$$;

-- 지도에서 동네를 눌렀을 때: 공개한 카드. 역시 5명 이상인 곳만.
create or replace function public.region_cards(p_sido text, p_sigungu text) returns setof jsonb
language sql stable security definer set search_path = public
as $$
  select public.card_json(c) from public.cards c
  where c.sido = p_sido and c.sigungu = p_sigungu and c.is_public and not c.hidden
    and (select count(*) from public.cards k where k.sido = p_sido and k.sigungu = p_sigungu and not k.hidden) >= 5
  order by c.serial desc limit 30;
$$;

revoke all on function
  public.card_json(public.cards),
  public.save_card(text, int, text, int, int, text, text, text, text, int, int[]),
  public.set_card_options(boolean, boolean), public.delete_card(), public.my_card(),
  public.card_by_slug(text), public.recent_cards(), public.people_map(), public.region_cards(text, text)
from public, anon, authenticated;
grant execute on function
  public.save_card(text, int, text, int, int, text, text, text, text, int, int[]),
  public.set_card_options(boolean, boolean), public.delete_card(), public.my_card()
to authenticated;
grant execute on function
  public.card_by_slug(text), public.recent_cards(), public.people_map(), public.region_cards(text, text)
to anon, authenticated;
