-- 탭인 레벨 10단계: 루키 2·1부, 후퍼 4~1부, 스타터 3~1부, 에이스. 여러 번 실행해도 된다.
-- 기획: docs/tapin-level-system.md
-- 20270108000000_intro.sql을 먼저 실행해야 한다. 이미 저장된 레벨은 아래 표대로 옮긴다.

create or replace function public.valid_level(p_level text, p_division int) returns boolean
language sql immutable
as $$
  select p_division between 1 and case p_level when 'rookie' then 2 when 'hooper' then 4 when 'starter' then 3 when 'ace' then 1 else 0 end;
$$;

do $$
declare t text;
begin
  foreach t in array array['cards', 'player_levels', 'intros'] loop
    execute format('alter table public.%I drop constraint if exists %I, drop constraint if exists %I, drop constraint if exists %I',
      t, t || '_level_check', t || '_division_check', t || '_valid_level');
    execute format($q$
      update public.%I x set level = n.level, division = n.division
      from (values
        ('beginner', 2, 'rookie', 2), ('beginner', 1, 'rookie', 1),
        ('amateur', 2, 'hooper', 4), ('amateur', 1, 'hooper', 2),
        ('semipro', 2, 'starter', 3), ('semipro', 1, 'starter', 2),
        ('player', 2, 'starter', 1), ('player', 1, 'ace', 1)
      ) as n (old_level, old_division, level, division)
      where x.level = n.old_level and x.division = n.old_division $q$, t);
    execute format('alter table public.%I add constraint %I check (public.valid_level(level, division))', t, t || '_valid_level');
  end loop;
end;
$$;

alter table public.matches drop constraint if exists matches_level_check;
update public.matches set level = case level when 'beginner' then 'rookie' when 'amateur' then 'hooper' else 'starter' end
where level in ('beginner', 'amateur', 'semipro');
alter table public.matches add constraint matches_level_check check (level in ('any', 'rookie', 'hooper', 'starter'));
