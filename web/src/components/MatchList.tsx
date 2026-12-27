"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { areasText, COUPON, COUPON_RULE, loadEarly, PHASE_TEXT, phaseOf, SCHEDULE, timesText, type EarlyHome } from "@/lib/early";
import type { Card } from "@/lib/card";
import { loadMyCard } from "@/lib/cards";
import { loadNews, type News } from "@/lib/news";
import { preloadKakao } from "@/lib/kakaoShare";
import { clock, dayKey, feeText, loadMatches, longDay, MATCH_LEVELS, nextDays, placeText, topMatch, weekdayOf, whenText, type Match, type MatchLevel } from "@/lib/match";
import gym from "../../public/brand/gym.jpg";
import play from "../../public/brand/play.jpg";
import season from "../../public/brand/season.jpg";
import { CouponLink } from "./Coupon";
import { InviteButton, shareSeason } from "./EarlyForm";
import { Arrow, cta, Failed, ListRow, Loading, sub, TabPage, useToast } from "./MatchUi";
import { useLogin } from "./Login";
import { SiteFooter } from "./SiteFooter";

type Item = Match & { joined: boolean };

/** 첫 화면: 가장 가까운 한 자리, 그 아래 2주 달력과 매치. 매치가 적으면 뛰는 방법을 이어서 보여 준다. */
export function MatchList() {
  const [state, setState] = useState<{ list: Item[]; early: EarlyHome; card: Card | null; news: News | null; now: number } | "failed" | null>(null);

  const login = useLogin();

  useEffect(() => {
    // 사전등록을 못 불러와도 매치는 보여 준다.
    const early = loadEarly().catch((e: unknown): EarlyHome => {
      console.error("사전등록 불러오기 실패:", e);
      return { count: null, mine: null };
    });
    const card = loadMyCard().catch((e: unknown) => {
      console.error("농구 카드 불러오기 실패:", e);
      return null;
    });
    const news = loadNews().then(
      (all) => all.find((n) => n.top) ?? null,
      (e: unknown) => {
        console.error("공지사항 불러오기 실패:", e);
        return null;
      },
    );
    Promise.all([loadMatches(), early, card, news])
      .then(([list, early, card, news]) => setState({ list, early, card, news, now: Date.now() }))
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setState("failed");
      });
  }, []);

  return (
    <TabPage active="match" title="농구 매치" action={
        login?.ready && !login.on && (
          <Link href="/login?next=/" className="-mr-2 flex h-11 items-center px-2 text-[16px] font-semibold">
            로그인
          </Link>
        )
      }>
      {/* 불러오는 동안 아래 글이 보였다가 밀려나지 않게 자리를 둔다. 글은 검색 엔진도 읽도록 처음부터 넣는다. */}
      <div className={state === null ? "min-h-dvh" : ""}>{state === null ? <Loading /> : state === "failed" ? <Failed /> : <Body {...state} />}</div>
      <About />
      <SiteFooter />
    </TabPage>
  );
}

function Body({ list, early, card, news, now }: { list: Item[]; early: EarlyHome; card: Card | null; news: News | null; now: number }) {
  const top = topMatch(list);
  // 첫 매치를 올린 뒤에는 매치가 없는 날에도 사전등록으로 돌아가지 않는다.
  const opened = list.length > 0 || !!early.opened;
  return (
    <>
      {news && (
        <Link href="/news" className="flex min-h-11 items-center gap-2 text-[15px] font-semibold">
          <span className="shrink-0 font-bold text-[#B4531D]">공지</span>
          <span className="min-w-0 flex-1 truncate">{news.title}</span>
          <Arrow />
        </Link>
      )}
      {!opened ? (
        <Season early={early} card={card} now={now} />
      ) : top ? (
        <Hero
          image={play}
          href={`/match/${top.id}`}
          eyebrow={top.joined ? "내 다음 매치" : "가장 가까운 한 자리"}
          title={top.joined ? `${whenText(top.starts_at, now)}에 만나요` : `${whenText(top.starts_at, now)}, ${top.left}자리 남았어요`}
          text={top.joined ? placeText(top) : `${placeText(top)}, ${feeText(top.fee)}`}
        />
      ) : (
        <Hero
          image={gym}
          title={
            <>
              한 자리로 시작해,
              <br />한 시즌이 돼요
            </>
          }
          text={list.length ? "지금 열린 매치는 자리가 다 찼어요" : "다음 매치를 준비하고 있어요"}
        />
      )}
      {opened && (early.coupons ?? 0) > 0 && (
        <div className="mt-3">
          <CouponLink count={early.coupons!} />
        </div>
      )}
      {opened && phaseOf(now) === "test" && <p className={`mt-3 ${sub}`}>2월은 테스트 매치예요. 3월에 정식으로 열어요.</p>}
      <Days list={list} now={now} />
      {opened && (
        <Link href="/season" className="mt-6 flex min-h-11 items-center justify-between gap-4">
          <span className={sub}>{early.mine ? "새 매치가 열리면 문자로 알려 드려요" : list.length ? "맞는 시간이 없나요?" : "원하는 시간과 동네를 알려 주세요"}</span>
          <span className="shrink-0 text-[16px] font-bold text-[#B4531D]">{early.mine ? "바꾸기" : "열리면 알림 받기"}</span>
        </Link>
      )}
      {opened && early.mine && early.event && (early.friends ?? 0) < COUPON.max && <InviteLine code={early.code} />}
    </>
  );
}

/** 첫 매치를 올리기 전: 시즌 1을 알리고 사전등록을 받는다. */
function Season({ early: { mine, count, event, code, friends = 0, coupons = 0 }, card, now }: { early: EarlyHome; card: Card | null; now: number }) {
  const { toast, say } = useToast();
  const phase = phaseOf(now);
  return (
    <section aria-label="시즌 1 사전등록">
      <Hero tall image={season} title={PHASE_TEXT[phase].title} text={PHASE_TEXT[phase].text} />
      {mine ? (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[19px] font-bold tracking-[-0.4px]">사전등록했어요</h2>
            <Link href="/season" className="flex h-11 items-center text-[16px] font-semibold text-[#6B7684]">
              바꾸기
            </Link>
          </div>
          <p className={sub}>
            {timesText(mine.times)}
            <br />
            {areasText(mine.areas)}
          </p>
          {card ? (
            <Link href="/map" className="mt-3 flex min-h-11 items-center justify-between gap-4">
              <span className={sub}>{card.sigungu} 농구인으로 지도에 올라가 있어요</span>
              <span className="shrink-0 text-[16px] font-bold text-[#B4531D]">지도 보기</span>
            </Link>
          ) : (
            <>
              <p className="mt-6 text-[17px] font-bold">
                이제 농구 카드를 만들어요
                <span className={`mt-0.5 block ${sub}`}>사는 동네를 고르면 농구인 지도에 한 명으로 올라가요</span>
              </p>
              <Link href="/card/new" className={`mt-4 ${cta}`}>
                농구 카드 만들기
              </Link>
            </>
          )}
          {event && (
            <p className="mt-6 text-[17px] font-bold">
              {friends < COUPON.max ? `친구가 등록하면 ${COUPON.amount} 쿠폰을 드려요` : `쿠폰 ${COUPON.max}장을 모두 받았어요`}
              <span className={`mt-0.5 block ${sub}`}>{COUPON_RULE}</span>
            </p>
          )}
          {coupons > 0 && (
            <div className="mt-4">
              <CouponLink count={coupons} />
            </div>
          )}
          <div className="mt-4">
            <InviteButton code={code} say={say} />
          </div>
        </div>
      ) : (
        <>
          <p className="mt-4 text-[17px] leading-snug font-semibold">
            원하는 시간과 동네를 고르면
            <br />
            매치가 열릴 때 문자로 알려 드려요
          </p>
          <Link href="/season" className={`mt-4 ${cta}`}>
            사전등록하기
          </Link>
          {event && <p className={`mt-3 text-center ${sub}`}>등록하고 친구를 부르면 {COUPON.amount} 쿠폰도 드려요</p>}
        </>
      )}
      {count && <p className={`mt-3 ${mine ? "" : "text-center"} ${sub}`}>지금 {count}명이 기다리고 있어요</p>}
      <h2 className="mt-9 text-[17px] font-bold">시즌 1은 이렇게 열려요</h2>
      <ol className="mt-3 space-y-4">
        {SCHEDULE.map((s) => (
          <li key={s.key} aria-current={s.key === phase ? "step" : undefined} className="flex gap-3 text-[17px] leading-snug">
            <span className={`w-8 shrink-0 font-bold ${s.key === phase ? "text-[#B4531D]" : "text-[#6B7684]"}`}>{s.when}</span>
            <span>
              <span className="font-semibold">{s.name}</span>
              {s.key === phase && <span className="ml-2 text-[15px] font-bold text-[#B4531D]">지금</span>}
              <span className={`mt-0.5 block ${sub}`}>{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <h2 className="mt-9 text-[17px] font-bold">매치 일정</h2>
      {toast}
    </section>
  );
}

function InviteLine({ code }: { code?: string | null }) {
  const { toast, say } = useToast();
  useEffect(preloadKakao, []);
  return (
    <>
      <button type="button" onClick={() => shareSeason(say, code)} className="flex min-h-11 w-full items-center justify-between gap-4 text-left">
        <span className={sub}>친구가 등록하면 {COUPON.amount} 쿠폰을 드려요</span>
        <span className="shrink-0 text-[16px] font-bold text-[#B4531D]">부르기</span>
      </button>
      {toast}
    </>
  );
}

/** 2주 달력과 그날부터의 매치 */
function Days({ list, now }: { list: Item[]; now: number }) {
  const [day, setDay] = useState(() => dayKey(list[0]?.starts_at ?? now));
  const [level, setLevel] = useState<MatchLevel | null>(null);
  const levels = (Object.keys(MATCH_LEVELS) as MatchLevel[]).filter((l) => l !== "any" && list.some((m) => m.level === l));
  // 수준을 고르면 누구나 오는 매치도 같이 보여 준다.
  const fit = level ? list.filter((m) => m.level === level || m.level === "any") : list;
  const has = new Set(fit.map((m) => dayKey(m.starts_at)));
  // 고른 날에 매치가 없으면 없다고 알려 주고 다음 매치를 이어서 보여 준다.
  const groups = [...has].filter((key) => key >= day).sort();

  return (
    <section aria-label="날짜별 매치">
      <div className="-mx-5 mt-4 flex gap-0.5 overflow-x-auto px-3.5 [scrollbar-width:none] md:mx-0 md:justify-between md:px-0">
        {nextDays(now).map((at, i) => {
          const key = dayKey(at);
          const on = key === day;
          return (
            <button
              key={key}
              type="button"
              ref={(el) => {
                // 화면 전체가 움직이지 않게 달력만 옆으로 민다.
                if (on && el?.parentElement) el.parentElement.scrollLeft = el.offsetLeft - (el.parentElement.clientWidth - el.offsetWidth) / 2;
              }}
              aria-pressed={on}
              aria-label={`${longDay(at)}${has.has(key) ? ", 매치 있음" : ""}`}
              onClick={() => setDay(key)}
              className={`relative h-[66px] w-[47px] shrink-0 rounded-[14px] pt-2 text-center ${on ? "bg-t1 text-white" : ""}`}
            >
              <span className={`block text-[14px] font-medium ${on ? "" : "text-[#6B7684]"}`}>{i ? weekdayOf(at) : "오늘"}</span>
              <span className={`block text-[18px] leading-snug font-bold ${on || has.has(key) ? "" : "text-[#6B7684]"}`}>{Number(key.slice(8))}</span>
              {has.has(key) && <span className="absolute bottom-1 left-1/2 h-[3px] w-3.5 -translate-x-1/2 rounded-full bg-brand" />}
            </button>
          );
        })}
      </div>

      {levels.length > 0 && list.some((m) => m.level !== levels[0]) && (
        <div role="group" aria-label="수준" className="-mx-2 mt-2 flex overflow-x-auto [scrollbar-width:none]">
          {[null, ...levels].map((l) => (
            <button
              key={l ?? "all"}
              type="button"
              aria-pressed={level === l}
              onClick={() => setLevel(l)}
              className={`h-11 shrink-0 px-2 text-[16px] ${level === l ? "font-bold" : "font-semibold text-[#6B7684]"}`}
            >
              {l ? MATCH_LEVELS[l] : "모두"}
            </button>
          ))}
        </div>
      )}

      {!has.has(day) && (
        <p className={`mt-4 ${sub}`}>{!list.length ? "날짜가 정해지면 여기에 올라와요" : groups.length ? "이날은 매치가 없어요. 다음 매치를 보여 드릴게요." : "이날부터는 아직 매치가 없어요"}</p>
      )}
      {groups.map((key) => (
        <div key={key} className="mt-4">
          <h2 className="text-[15px] font-semibold text-[#6B7684]">{longDay(`${key}T00:00:00+09:00`)}</h2>
          {fit
            .filter((m) => dayKey(m.starts_at) === key)
            .map((m) => (
              <MatchRow key={m.id} match={m} />
            ))}
        </div>
      ))}
    </section>
  );
}

const STEPS = [
  ["날짜를 고르고 신청해요", "혼자 와도 돼요. 팀은 저희가 나눠요"],
  ["참가비를 보내면 자리가 잡혀요", "매치가 안 열리면 전액 돌려드려요"],
  ["빌린 체육관에서 5대5로 뛰어요", "끝나면 기록과 한마디가 내 시즌에 쌓여요"],
];

/** 처음 온 사람과 검색 엔진에게: 탭인이 무엇이고 어떻게 뛰는지 */
function About() {
  return (
    <section className="mt-9">
      <h2 className="text-[17px] font-bold">혼자 와도 되는 농구 매치</h2>
      <p className={`mt-1 text-pretty ${sub}`}>탭인은 농구 매치 소셜 플랫폼이에요. 체육관을 빌리고 사람을 모아서, 혼자 신청해도 같이 뛸 팀이 생겨요.</p>
      <h2 className="mt-9 text-[17px] font-bold">매치는 이렇게 뛰어요</h2>
      <ol className="mt-3 space-y-4">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="w-4 shrink-0 text-[17px] leading-snug font-bold text-[#B4531D]">{i + 1}</span>
            <span>
              <span className="block text-[17px] leading-snug font-semibold">{title}</span>
              <span className={`mt-0.5 block ${sub}`}>{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Hero({ image, href, eyebrow, title, text, tall = false }: { image: StaticImageData; tall?: boolean; href?: string; eyebrow?: string; title: React.ReactNode; text: string }) {
  const body = (
    <>
      <Image src={image} alt="" fill preload placeholder="blur" sizes="(min-width: 760px) 720px, 100vw" className="object-cover object-[50%_30%]" />
      <span className="absolute inset-0 bg-linear-to-b from-transparent from-35% to-black/80" />
      <span className="absolute inset-x-[18px] bottom-4 text-white">
        {eyebrow && <span className="block text-[14px] font-semibold">{eyebrow}</span>}
        <span className={`block ${tall ? "text-[28px]" : "text-[22px]"} leading-snug font-bold tracking-[-0.7px] md:text-[28px]`}>{title}</span>
        <span className="mt-0.5 block text-[15px] font-semibold">{text}</span>
      </span>
    </>
  );
  const box = `relative mt-3 block overflow-hidden rounded-[14px] md:h-[300px] ${tall ? "h-[280px]" : "h-[210px]"}`;
  return href ? (
    <Link href={href} className={box}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

function MatchRow({ match: m }: { match: Item }) {
  const full = m.left === 0 && !m.joined;
  const few = !m.joined && !full && m.left <= 3;
  return (
    <ListRow
      href={`/match/${m.id}`}
      title={clock(m.starts_at)}
      badge={m.joined ? "신청했어요" : full ? "마감" : few ? `${m.left}자리 남음` : undefined}
      hot={few || m.joined}
      name={placeText(m)}
      strong="5대5"
      text={`${MATCH_LEVELS[m.level]}, ${feeText(m.fee)}`}
      photo={m.venue?.photo_url ?? null}
      dim={full}
    />
  );
}
