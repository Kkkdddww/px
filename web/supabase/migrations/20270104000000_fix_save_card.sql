-- 카드 저장 고치기. Supabase는 앱에서 온 요청이 where 없이 update하면 막는다
-- ("UPDATE requires a WHERE clause"). 번호를 올리는 줄에 where를 붙였다. 나머지는 그대로다.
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

  update public.card_counter set last = last + 1 where only_row returning last into v_no;
  insert into public.cards (user_id, slug, serial, name, jersey, position, height, weight, sido, sigungu, years,
                            level, division, shooting, dribble, passing, defense, stamina)
  values (v_uid, substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), v_no, btrim(p_name), p_jersey, p_position,
          p_height, p_weight, p_sido, p_sigungu, p_years, p_level, p_division,
          p_stats[1], p_stats[2], p_stats[3], p_stats[4], p_stats[5])
  returning * into v_row;
  return public.card_json(v_row);
end;
$$;
