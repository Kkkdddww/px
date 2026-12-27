-- 공지사항: 운영자가 쓰고 누구나 읽는다. 첫 화면에는 하나만 띄운다. 여러 번 실행해도 된다.
-- 새 화면을 올리기 전에 실행해도, 뒤에 실행해도 지금 사이트에 영향이 없다.

create table if not exists public.news (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 40),
  body       text not null default '' check (char_length(body) <= 1000),
  top        boolean not null default false, -- 첫 화면에 보이기
  created_at timestamptz not null default now()
);
create unique index if not exists news_top on public.news (top) where top; -- 첫 화면에는 하나만
alter table public.news enable row level security; -- 정책 없음 = 직접 못 읽고 못 씀
revoke all on public.news from anon, authenticated;

-- 새 글부터
create or replace function public.news_list() returns jsonb
language sql stable security definer set search_path = public
as $$ select coalesce(jsonb_agg(to_jsonb(n) order by n.created_at desc), '[]'::jsonb) from public.news n; $$;

-- 운영자: 올리기(p_id가 null)와 고치기. 첫 화면에 띄우면 앞에 띄운 글은 내린다.
create or replace function public.save_news(p_id uuid, p_title text, p_body text, p_top boolean) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  if p_top then update public.news set top = false where top and id is distinct from p_id; end if;
  if p_id is null then
    insert into public.news (title, body, top) values (btrim(p_title), btrim(p_body), p_top);
  else
    update public.news set title = btrim(p_title), body = btrim(p_body), top = p_top where id = p_id;
    if not found then raise exception 'not_found'; end if;
  end if;
end;
$$;

create or replace function public.drop_news(p_id uuid) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.need_admin();
  delete from public.news where id = p_id;
end;
$$;

revoke all on function public.news_list(), public.save_news(uuid, text, text, boolean), public.drop_news(uuid) from public, anon, authenticated;
grant execute on function public.news_list() to anon, authenticated;
grant execute on function public.save_news(uuid, text, text, boolean), public.drop_news(uuid) to authenticated;
