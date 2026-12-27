-- 카카오 로그인. 여러 번 실행해도 된다.
-- 로그인하기 전 이 기기(익명 계정)에 쌓인 기록을 카카오 계정으로 옮긴다.
-- 순서: 익명일 때 login_start()로 한 번만 쓰는 번호를 받는다 → 카카오로 로그인한다 → login_finish(번호)로 옮긴다.

create table if not exists public.login_moves (
  user_id    uuid primary key references auth.users (id) on delete cascade, -- 옮길 익명 계정
  code_hash  text not null unique,                                          -- 번호 그대로는 저장하지 않는다
  expires_at timestamptz not null
);
alter table public.login_moves enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
revoke all on public.login_moves from anon, authenticated;

create or replace function public.is_guest(p_user uuid) returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from auth.users u where u.id = p_user and to_jsonb(u) ->> 'is_anonymous' = 'true'); $$;

create or replace function public.login_start() returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_code uuid := gen_random_uuid();
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if not public.is_guest(v_uid) then raise exception 'already_login'; end if;
  insert into public.login_moves (user_id, code_hash, expires_at)
  values (v_uid, encode(sha256(convert_to(v_code::text, 'UTF8')), 'hex'), now() + interval '1 day')
  on conflict (user_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at;
  return v_code;
end;
$$;

-- 옮겼으면 true, 이미 썼거나 기한이 지난 번호면 false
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

-- 탈퇴. 농구 카드와 코트 기록은 지우고, 매치 신청 기록은 계정과의 연결만 끊는다.
create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or public.is_guest(v_uid) then raise exception 'login_required'; end if;
  if exists (select 1 from public.admins where user_id = v_uid) then raise exception 'admin_account'; end if;
  if exists (select 1 from public.match_signups s join public.matches m on m.id = s.match_id
             where s.user_id = v_uid
               and (s.status = 'refund' or (m.status in ('open', 'confirmed')
                 and (s.status in ('sent', 'paid') or (s.status = 'waiting' and s.hold_until > now()))))) then
    raise exception 'has_match';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.is_guest(uuid), public.login_start(), public.login_finish(uuid), public.delete_account() from public, anon, authenticated;
grant execute on function public.login_start(), public.login_finish(uuid), public.delete_account() to authenticated;
