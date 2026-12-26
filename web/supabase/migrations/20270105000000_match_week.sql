-- 이번 주 매치: 요일별 후보 시간에 "열리면 갈래요"로 줄을 선다. 두 번 실행해도 괜찮다.
-- 후보는 Supabase Table Editor의 match_slots에서 고친다 (README 참고).

create table if not exists public.match_slots (
  id          text primary key check (id ~ '^[a-z0-9-]{1,20}$'),
  weekday     int  not null check (weekday between 1 and 7),      -- 1 월요일 ~ 7 일요일
  starts      time not null,
  ends        time not null,
  area        text not null default '서울' check (char_length(area) between 1 and 20),
  status      text not null default 'maybe' check (status in ('maybe', 'open', 'off')), -- 후보, 열림, 숨김
  capacity    int  not null default 15 check (capacity between 5 and 30),
  -- 아래는 매치를 열 때 채운다
  match_date  date,
  venue       text check (char_length(venue) between 1 and 40),
  fee         int  check (fee between 0 and 100000),
  apply_url   text check (apply_url like 'https://%'),            -- 신청 폼이나 오픈채팅 주소
  check (status <> 'open' or (match_date is not null and venue is not null and fee is not null and apply_url is not null)),
  check (match_date is null or extract(isodow from match_date) = weekday)
);

create table if not exists public.match_waits (
  slot_id     text not null references public.match_slots (id) on delete cascade,
  card_id     uuid not null references public.cards (id) on delete cascade, -- 카드를 지우면 줄에서도 빠진다
  created_at  timestamptz not null default now(),
  primary key (slot_id, card_id)
);
create index if not exists match_waits_card on public.match_waits (card_id);

alter table public.match_slots enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
alter table public.match_waits enable row level security;
revoke all on public.match_slots, public.match_waits from anon, authenticated;

insert into public.match_slots (id, weekday, starts, ends) values
  ('mon', 1, '21:00', '23:00'), ('tue', 2, '21:00', '23:00'), ('wed', 3, '21:00', '23:00'),
  ('thu', 4, '21:00', '23:00'), ('fri', 5, '21:00', '23:00'), ('sat', 6, '18:00', '20:00'),
  ('sun', 7, '18:00', '20:00')
on conflict (id) do nothing;

-- 요일별 후보와 줄 선 사람. 공개한 카드만 내보내고, 비공개 카드는 인원수에만 센다.
-- 날짜가 지난 매치는 저절로 후보로 돌아간다.
create or replace function public.match_week() returns setof jsonb
language sql stable security definer set search_path = public
as $$
  with s as (
    select m.*, m.status = 'open' and m.match_date >= (now() at time zone 'Asia/Seoul')::date as is_open
    from public.match_slots m where m.status <> 'off'
  )
  select jsonb_build_object(
    'id', s.id, 'weekday', s.weekday, 'starts', to_char(s.starts, 'HH24:MI'), 'ends', to_char(s.ends, 'HH24:MI'),
    'area', s.area, 'capacity', s.capacity,
    'open', case when s.is_open then jsonb_build_object(
      'date', s.match_date, 'venue', s.venue, 'fee', s.fee, 'url', s.apply_url) end,
    'waiting', (select count(*) from public.match_waits w join public.cards c on c.id = w.card_id
                where w.slot_id = s.id and not c.hidden),
    'joined', exists (select 1 from public.match_waits w join public.cards c on c.id = w.card_id
                      where w.slot_id = s.id and c.user_id = auth.uid()),
    'cards', coalesce((
      select jsonb_agg(public.card_json(p) order by p.serial)
      from (select c.* from public.match_waits w join public.cards c on c.id = w.card_id
            where w.slot_id = s.id and c.is_public and not c.hidden and c.user_id is distinct from auth.uid()
            order by w.created_at limit 30) p), '[]'::jsonb)
  )
  from s order by s.weekday, s.starts;
$$;

-- 줄 서기(true), 빠지기(false). 카드가 있어야 한다.
create or replace function public.match_wait(p_slot text, p_on boolean) returns void
language plpgsql security definer set search_path = public
as $$
declare v_card uuid;
begin
  select id into v_card from public.cards where user_id = auth.uid();
  if v_card is null then raise exception 'card_not_found'; end if;
  if p_on then
    if not exists (select 1 from public.match_slots where id = p_slot and status <> 'off') then
      raise exception 'slot_not_found';
    end if;
    insert into public.match_waits (slot_id, card_id) values (p_slot, v_card) on conflict do nothing;
  else
    delete from public.match_waits where slot_id = p_slot and card_id = v_card;
  end if;
end;
$$;

revoke all on function public.match_week(), public.match_wait(text, boolean) from public, anon, authenticated;
grant execute on function public.match_week() to anon, authenticated;
grant execute on function public.match_wait(text, boolean) to authenticated;
