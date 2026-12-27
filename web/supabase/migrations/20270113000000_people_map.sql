-- 농구인 지도: 공개한 카드는 5명이 안 모인 동네에서도 보여 준다. 여러 번 실행해도 된다.
-- 새 화면을 올리기 전에 실행해도, 뒤에 실행해도 사이트는 멈추지 않는다.

-- 동네별 인원. total은 모두, positions는 공개한 카드만 센다. 공개하지 않은 사람의 포지션은 어디에도 내보내지 않는다.
create or replace function public.people_map()
returns table (sido text, sigungu text, total int, positions jsonb)
language sql stable security definer set search_path = public
as $$
  select c.sido, c.sigungu, count(*)::int, jsonb_build_object(
    'PG', count(*) filter (where c.is_public and c.position = 'PG'), 'SG', count(*) filter (where c.is_public and c.position = 'SG'),
    'SF', count(*) filter (where c.is_public and c.position = 'SF'), 'PF', count(*) filter (where c.is_public and c.position = 'PF'),
    'C',  count(*) filter (where c.is_public and c.position = 'C'))
  from public.cards c where not c.hidden
  group by c.sido, c.sigungu;
$$;

-- 한 동네에서 공개한 카드. 새로 온 사람부터
create or replace function public.region_cards(p_sido text, p_sigungu text) returns setof jsonb
language sql stable security definer set search_path = public
as $$
  select public.card_json(c) from public.cards c
  where c.sido = p_sido and c.sigungu = p_sigungu and c.is_public and not c.hidden
  order by c.serial desc limit 300;
$$;

-- 내가 우리 동네에서 몇 번째 포지션인지. 공개한 카드끼리만 세고, 내 카드가 비공개면 rank는 null이다.
create or replace function public.my_spot() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'total', (select count(*) from public.cards c where c.sido = m.sido and c.sigungu = m.sigungu and not c.hidden),
    'rank', case when m.is_public then
      (select count(*) from public.cards c where c.sido = m.sido and c.sigungu = m.sigungu and c.position = m.position
        and c.is_public and not c.hidden and c.serial <= m.serial) end)
  from public.cards m where m.user_id = auth.uid() and not m.hidden;
$$;

revoke all on function public.people_map(), public.region_cards(text, text), public.my_spot() from public, anon, authenticated;
grant execute on function public.people_map(), public.region_cards(text, text) to anon, authenticated;
grant execute on function public.my_spot() to authenticated;
