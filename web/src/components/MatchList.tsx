"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Card } from "@/lib/card";
import { loadMyCard } from "@/lib/cards";
import { alarmUrl, COUPON, loadEarly, phaseOf, timesText, whereText, type Early, type EarlyHome } from "@/lib/early";
import { dayColor, holidayOf } from "@/lib/holidays";
import { preloadKakao, shareSeason } from "@/lib/kakaoShare";
import { clock, dayKey, dayName, feeText, gameText, loadMatches, longDay, whoText } from "@/lib/match";
import { bannersOf, citiesFor, firstDay, inCity, nextDay, ofDay, weekCount, weekOf, type Banner, type Item } from "@/lib/week";
import { BeforeFirst } from "./BeforeFirst";
import { CouponLink } from "./Coupon";
import { Digits } from "./Drawn";
import { Go } from "./Icon";
import { useLogin } from "./Login";
import { cta, ctaGray, Failed, Loading, sub, TabPage, useToast, VenuePhoto } from "./MatchUi";
import css from "./pickup.module.css";
import { Cloth, Rail } from "./Rail";
import { Seats } from "./Seats";
import { SiteFooter } from "./SiteFooter";

interface Home {
  list: Item[];
  early: EarlyHome;
  card: Card | null;
  now: number;
}

const CITY_KEY = "tapin.city";
/** 지난번에 고른 지역. 갈 수 있는 픽업이 거기에 있을 때만 다시 고른다. */
function lastCity({ list, early }: Home): string {
  try {
    const city = localStorage.getItem(CITY_KEY) ?? "";
    return inCity(list, city, early.mine).some((m) => m.left > 0) ? city : "";
  } catch {
    return "";
  }
}
function keepCity(city: string) {
  try {
    localStorage.setItem(CITY_KEY, city);
  } catch {}
}

/** 첫 화면. 막대에 걸린 일주일에서 날을 고르고, 지역을 고르면 그날 갈 수 있는 픽업이 나온다. */
export function MatchList() {
  const login = useLogin();
  const [home, setHome] = useState<Home | "failed" | null>(null);
  const [wanted, setCity] = useState("");
  const [picked, setDay] = useState<string | null>(null);

  useEffect(() => {
    // 알림과 카드를 못 불러와도 픽업은 보여 준다.
    const early = loadEarly().catch((e: unknown): EarlyHome => {
      console.error("사전등록 불러오기 실패:", e);
      return { count: null, mine: null };
    });
    const card = loadMyCard().catch((e: unknown) => {
      console.error("농구 카드 불러오기 실패:", e);
      return null;
    });
    Promise.all([loadMatches(), early, card])
      .then(([list, early, card]) => {
        const home = { list, early, card, now: Date.now() };
        setCity((city) => city || lastCity(home));
        setHome(home);
      })
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setHome("failed");
      });
  }, []);

  // 첫 픽업을 올린 뒤에는 픽업이 없는 날에도 알림만 있는 화면으로 돌아가지 않는다.
  const opened = home && home !== "failed" && (home.list.length > 0 || home.early.opened) ? home : null;
  const cities = opened ? citiesFor(opened.list, opened.early.mine) : [];
  const city = cities.includes(wanted) ? wanted : "";
  const list = opened ? inCity(opened.list, city, opened.early.mine) : [];
  const now = opened?.now ?? 0;
  const day = picked && picked >= dayKey(now) ? picked : firstDay(list, now);
  const week = weekOf(day, now);
  const weeks = opened ? weekCount(opened.list, now) : 0;
  const turn = (to: number) => to >= 0 && to < weeks && setDay(firstDay(list, now, to));
  const pickCity = (to: string) => {
    setDay(day);
    setCity(to);
    keepCity(to);
  };

  return (
    <TabPage
      active="match"
      title="농구 픽업게임"
      action={
        opened ? (
          <Turn week={week} weeks={weeks} onTurn={turn} />
        ) : (
          login?.ready &&
          !login.on && (
            <Link href="/login?next=/" className="-mr-2 flex h-11 items-center px-2 text-[16px] font-semibold">
              로그인
            </Link>
          )
        )
      }
    >
      {/* 불러오는 동안 아래 글이 보였다가 밀려나지 않게 자리를 둔다. 글은 검색 엔진도 읽도록 처음부터 넣는다. */}
      <div className={home === null ? "min-h-dvh" : ""}>
        {home === null ? (
          <Loading />
        ) : home === "failed" ? (
          <Failed />
        ) : !opened ? (
          <BeforeFirst {...home} />
        ) : (
          <>
            <Week banners={bannersOf(list, now, week)} day={day} onDay={setDay} onTurn={(by) => turn(week + by)} />
            <div className={css.bar}>
              <Cities cities={cities} city={city} count={(c) => inCity(opened.list, c, opened.early.mine).filter((m) => m.left > 0 && dayKey(m.starts_at) === day).length} onCity={pickCity} />
              <div className="hidden md:block">
                <Turn week={week} weeks={weeks} onTurn={turn} />
              </div>
            </div>
            <Day list={list} day={day} today={dayKey(now)} city={city} mine={opened.early.mine} onDay={setDay} onCity={pickCity} />
            <Below early={opened.early} now={now} />
          </>
        )}
      </div>
      <About opened={!!opened} />
      <SiteFooter />
    </TabPage>
  );
}

/** 한 주씩 넘기는 버튼 */
function Turn({ week, weeks, onTurn }: { week: number; weeks: number; onTurn: (week: number) => void }) {
  const ways = [week > 0 ? -1 : 0, week < weeks - 1 ? 1 : 0].filter(Boolean);
  return (
    <div className="flex gap-4 text-[16px] font-bold text-t2">
      {ways.map((by, i) => (
        <button key={i} type="button" onClick={() => onTurn(week + by)} className="flex h-11 items-center gap-0.5">
          {by < 0 && <Point back />}
          {by > 0 ? "다음 주" : week === 1 ? "이번 주" : "이전 주"}
          {by > 0 && <Point />}
        </button>
      ))}
    </div>
  );
}
const Point = ({ back = false }: { back?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={back ? "M14.500 6l-6 6 6 6" : "M9.500 6l6 6-6 6"} />
  </svg>
);

const COUNT: Record<Banner["state"], (open: number) => string> = { none: () => "", open: (n) => `${n}개`, mine: () => "내 픽업", full: () => "마감" };

/** 막대에 걸린 이레. 배너를 누르면 그날이 나오고, 옆으로 밀면 한 주를 넘긴다. */
function Week({ banners, day, onDay, onTurn }: { banners: Banner[]; day: string; onDay: (day: string) => void; onTurn: (by: 1 | -1) => void }) {
  const from = useRef<number | null>(null);
  const swiped = useRef(false);
  return (
    <Rail
      role="group"
      aria-label="날짜"
      className={css.week}
      onPointerDown={(e) => {
        from.current = e.clientX;
        swiped.current = false;
      }}
      onPointerUp={(e) => {
        const far = from.current === null ? 0 : e.clientX - from.current;
        from.current = null;
        if (Math.abs(far) < 45) return;
        swiped.current = true;
        onTurn(far < 0 ? 1 : -1);
      }}
      onPointerCancel={() => (from.current = null)}
      // 밀다가 뗀 곳의 날이 눌리지 않게 한다. 키보드로 누른 것(detail 0)은 그대로 둔다.
      onClickCapture={(e) => swiped.current && e.detail > 0 && e.stopPropagation()}
    >
      {banners.map(({ key, name, open, state }, i) => {
        const on = key === day;
        const text = COUNT[state](open);
        const holiday = holidayOf(key);
        return (
          <button
            key={i}
            type="button"
            aria-pressed={on}
            aria-label={`${longDay(key)}${holiday ? ` ${holiday}` : ""}, ${text || "픽업 없음"}`}
            onClick={() => onDay(key)}
            className={`${css.day} ${css[state]} ${css[dayColor(key) ?? ""] ?? ""} ${on ? css.on : ""}`}
          >
            <Cloth length={state === "none" ? (on ? 76 : 66) : 92 + Math.min(open, 5) * 8} order={i}>
              <small>{name}</small>
              <Digits text={Number(key.slice(8))} height={21} />
              <em>{text}</em>
            </Cloth>
          </button>
        );
      })}
    </Rail>
  );
}

/** 지역. 옆의 숫자는 고른 날에 그 지역에서 갈 수 있는 픽업 */
function Cities({ cities, city, count, onCity }: { cities: string[]; city: string; count: (city: string) => number; onCity: (city: string) => void }) {
  return (
    <div role="group" aria-label="지역" className={css.city}>
      {cities.map((c) => {
        const n = count(c);
        return (
          <button key={c} type="button" aria-pressed={c === city} aria-label={`${c || "모두"}, ${n ? `${n}개` : "픽업 없음"}`} onClick={() => onCity(c)}>
            {c || "모두"}
            {n > 0 && <i>{n}</i>}
          </button>
        );
      })}
    </div>
  );
}

function Day({ list, day, today, city, mine, onDay, onCity }: { list: Item[]; day: string; today: string; city: string; mine: Early | null; onDay: (day: string) => void; onCity: (city: string) => void }) {
  const here = ofDay(list, day);
  const name = day === today ? "오늘" : dayName(day);
  const where = city === "그 외" ? "그 외 지역" : city;
  if (here.some((m) => m.joined || m.left > 0))
    return (
      <section aria-label={`${longDay(day)} 픽업`}>
        <ul className={css.list}>
          {here.map((m) => (
            <li key={m.id}>
              <PickupRow match={m} />
            </li>
          ))}
        </ul>
        <Link href={mine ? "/season" : alarmUrl(city)} className="flex min-h-[72px] items-center gap-3.5 border-t border-line">
          <Bell />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold">{mine ? "픽업 알림을 켰어요" : "픽업 알림 받기"}</span>
            <span className="block text-[14px] font-medium text-t2">{mine ? `${timesText(mine.times)}, ${whereText(mine, 2)}` : "새로 열리면 문자로 알려 드려요"}</span>
          </span>
          <Go />
        </Link>
      </section>
    );

  // 갈 수 있는 픽업이 없는 날. 막다른 길이 되지 않게 알림과 다음 날을 바로 준다.
  const next = nextDay(list, day);
  return (
    <section aria-label={`${longDay(day)} 픽업`} className="pt-12">
      <h2 className="text-[24px] leading-tight font-extrabold tracking-[-0.9px]">
        {!list.length && !city ? "다음 픽업을 준비하고 있어요" : here.length ? `${name} ${where ? `${where} ` : ""}픽업은 다 찼어요` : `${name}${where ? ` ${where}에는` : day === today ? "은" : "에는"} 아직 없어요`}
      </h2>
      <p className="mt-1.5 text-[16px] font-medium text-t2">{mine ? "픽업 알림이 켜져 있어요. 새로 열리면 문자로 알려 드려요" : "새로 열리면 문자로 알려 드려요"}</p>
      {here.length > 0 && (
        <ul className={`mt-4 border-t border-line ${css.list}`}>
          {here.map((m) => (
            <li key={m.id}>
              <PickupRow match={m} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 grid gap-2.5">
        {!mine && (
          <Link href={alarmUrl(city)} className={cta}>
            픽업 알림 받기
          </Link>
        )}
        {next ? (
          <button type="button" onClick={() => onDay(next)} className={ctaGray}>
            {longDay(next)} 보기
          </button>
        ) : (
          city && (
            <button type="button" onClick={() => onCity("")} className={ctaGray}>
              모든 지역 보기
            </button>
          )
        )}
      </div>
    </section>
  );
}

/** 픽업 한 줄: 몇 시, 어느 동네, 어떤 체육관, 몇 자리 */
function PickupRow({ match: m }: { match: Item }) {
  const time = clock(m.starts_at);
  const gym = m.venue?.name ?? "체육관을 정하고 있어요";
  const left = m.joined ? "신청했어요" : m.left ? `${m.left}자리 남음` : "마감";
  const text = `${whoText(m)}, ${feeText(m.fee)}`;
  const label = `${time} ${gameText(m)}, ${gym}, ${text}, ${left}`;
  if (!m.joined && !m.left)
    return (
      <Link href={`/match/${m.id}`} aria-label={label} className={css.over}>
        <span>
          <b>{time}</b>
          {m.area} {m.venue?.name}
        </span>
        <span className="shrink-0 font-semibold">마감</span>
      </Link>
    );
  return (
    <Link href={`/match/${m.id}`} aria-label={label} className={css.row}>
      <Digits text={time} height={17} />
      <span>
        <span className={css.name}>{gameText(m)}</span>
        <span className={css.text}>{gym}</span>
        <span className={css.text}>{text}</span>
      </span>
      <VenuePhoto ink url={m.venue?.photo_url} className="h-[66px] w-[84px] rounded-[10px]" />
      <span className={css.left}>
        <Seats match={m} joined={m.joined} />
        <em className={m.joined || m.left <= 3 ? css.hot : ""}>{left}</em>
      </span>
    </Link>
  );
}

const Bell = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
    <path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4" />
  </svg>
);

/** 목록 아래: 쿠폰, 친구 부르기, 테스트 기간 안내 */
function Below({ early, now }: { early: EarlyHome; now: number }) {
  return (
    <>
      {(early.coupons ?? 0) > 0 && (
        <div className="mt-5">
          <CouponLink count={early.coupons!} />
        </div>
      )}
      {early.mine && early.event && (early.friends ?? 0) < COUPON.max && <InviteLine code={early.code} />}
      {phaseOf(now) === "test" && <p className={`mt-5 ${sub}`}>2월은 테스트 픽업이에요. 3월에 정식으로 열어요.</p>}
    </>
  );
}

function InviteLine({ code }: { code?: string | null }) {
  const { toast, say } = useToast();
  useEffect(preloadKakao, []);
  return (
    <>
      <button type="button" onClick={() => shareSeason(say, code)} className="mt-3 flex min-h-11 w-full items-center justify-between gap-4 text-left">
        <span className={sub}>친구가 등록하면 {COUPON.amount} 쿠폰을 드려요</span>
        <span className="shrink-0 text-[16px] font-bold text-[#B4531D]">부르기</span>
      </button>
      {toast}
    </>
  );
}

const STEPS = [
  ["보고 바로 신청해요", "시간, 수준, 남은 자리가 다 적혀 있어요"],
  ["참가비를 보내면 자리가 잡혀요", "픽업이 안 열리면 전액 돌려드려요"],
  ["가서 뛰면 돼요", "팀은 온 사람끼리 나누고, 끝나면 내 평점이 나와요"],
];

/** 처음 온 사람과 검색 엔진에게: 탭인이 무엇인지. 뛰는 방법은 신청할 매치가 생긴 뒤에 보여 준다. */
function About({ opened }: { opened: boolean }) {
  return (
    <section className="mt-12">
      <h2 className="text-[17px] font-bold">픽업게임을 더 편하게</h2>
      <p className={`mt-1 text-pretty ${sub}`}>시간, 체육관, 수준, 참가비를 한눈에 보고 한 자리만 신청하세요. 혼자 와도 팀을 나눠 드려요.</p>
      {opened ? (
        <>
          <h2 className="mt-9 text-[17px] font-bold">픽업은 이렇게 뛰어요</h2>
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
        </>
      ) : (
        <Link href="/about" className="inline-flex h-11 items-center text-[16px] font-bold text-[#B4531D]">
          탭인 소개 보기
        </Link>
      )}
    </section>
  );
}
