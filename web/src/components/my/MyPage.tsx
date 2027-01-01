"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { COUPON, loadEarly, type EarlyHome } from "@/lib/early";
import { preloadKakao, shareMatch, shareSeason } from "@/lib/kakaoShare";
import { longDay, monthDay, placeText, seasonOf, timeText, type Match, type PastMatch, type Profile } from "@/lib/match";
import { average, bannerLength, one, pointsPer, seenAs, totals, trendText, waitingText, winText } from "@/lib/my";
import type { OnePick } from "@/lib/poster";
import { isShut, myRoad, pickOf, type Played } from "@/lib/records";
import { goesUp, leftText, newsText, stepName } from "@/lib/road";
import { useFreeCoupons } from "../Coupon";
import { Digits, Ring } from "../Drawn";
import { Hanging } from "../Hanging";
import { Go } from "../Icon";
import { Logo } from "../MapToggle";
import { Failed, Loading, TabPage, TopMenu, useToast } from "../MatchUi";
import { PickSheet, PickThumb } from "../Poster";
import ui from "../screen.module.css";
import { TabBar } from "../TabBar";
import { Menu } from "./Menu";
import css from "./my.module.css";
import { useMine, useSeen, whoAmI, type Mine } from "./useMine";

type Coming = Profile["upcoming"][number];
const NOT_PAID = { waiting: "입금 전", sent: "입금 확인 중", paid: null } as const;
/** "5월 15일 토요일 저녁 7시" */
const when = (at: string) => `${longDay(at)} ${timeText(at)}`;

export function MyPage() {
  const mine = useMine("/profile");
  if (mine === null || mine === "failed")
    return (
      <TabPage active="me" title="MY">
        {mine ? <Failed /> : <Loading />}
      </TabPage>
    );
  return (
    <main className="min-h-dvh bg-white">
      <div className="hidden border-b border-line md:block">
        <div className="mx-auto flex h-16 max-w-[760px] items-center justify-between px-5">
          <Logo />
          <TopMenu active="me" />
        </div>
      </div>
      <My mine={mine} />
      <div className="md:hidden">
        <TabBar active="me" />
      </div>
    </main>
  );
}

function My({ mine }: { mine: Mine }) {
  const { profile, now } = mine;
  const { name, level: chosen, position } = whoAmI(mine);
  // 아직 열지 않은 기록은 없는 것처럼 센다. 열 때 평점도 점수도 레벨도 함께 움직인다
  const all = profile?.past ?? [];
  const shut = all.find(isShut);
  const past = all.filter((m) => !isShut(m));
  const road = myRoad(past, chosen);
  const { days, steps, level } = road;
  const n = days.length;
  const seen = useSeen("tapin.my", n);
  // 평점은 바로 나오고 레벨은 하루 뒤에 나온다. 그래서 본 것을 따로 센다
  const open = steps.filter((s) => !s.wait).length;
  const known = useSeen("tapin.level", open);
  const [menu, setMenu] = useState(false);
  const coupons = useFreeCoupons();

  const before = known ? steps[known - 1].level : -1;
  const turned = open > known && level > before;
  const news = newsText(road, open > known);
  // 이번 시즌에 뛴 승급전. 올라간 날에만 말해 준다
  const won = new Set(days.filter((_, i) => steps[i].kind === "up" && steps[i].level > steps[i].before).map((d) => d.id));
  const fresh = new Set(days.slice(seen).map((d) => d.id));
  const [now4, then4] = [totals(past), totals(past.filter((m) => !fresh.has(m.id)))];
  const per = pointsPer(past);
  const season = seasonOf(now);

  return (
    <div className={`${ui.screen} ${css.my}`}>
      <header className={css.hero}>
        <button type="button" aria-label="메뉴" onClick={() => setMenu(true)} className={css.menu}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden>
            <path d="M4 7.5h16M4 16.5h16" />
          </svg>
        </button>
        <div className={css.hang}>
          <div className={css.stats}>
            <Stat from={then4[0]} to={now4[0]} name="픽업" />
            <Stat from={then4[1]} to={now4[1]} name="득점">
              {per && <b>평균 {per}</b>}
            </Stat>
          </div>
          <Link href="/profile/level" aria-label={level >= 0 ? `${stepName(level)} 배너, 내 레벨 자세히 보기` : "아직 빈 레벨 배너, 내 레벨 자세히 보기"}>
            <Hanging played={n} level={level} before={before} moved={n > seen || open > known} full={seen > 2} />
          </Link>
          <div className={css.stats}>
            <Stat from={then4[2]} to={now4[2]} name="칭찬" />
            <Stat from={then4[3]} to={now4[3]} name="원픽" />
          </div>
        </div>
        <h1 className={`${ui.h1} ${css.name}`}>{name}</h1>
        <Link href="/profile/level" className={`${css.sub} ${turned ? css.late : ""}`}>
          <span>
            {level >= 0 ? [stepName(level), position].filter(Boolean).join(", ") : leftText(n)}
            <Go />
          </span>
          {news && <b className={news.big ? "" : css.calm}>{news.text}</b>}
        </Link>
      </header>
      <Season days={days.filter((d) => Date.parse(d.starts_at) >= season.from)} past={past.filter((m) => Date.parse(m.starts_at) >= season.from)} shut={shut} coming={profile?.upcoming ?? []} word={season.word} fresh={fresh} won={won} door={goesUp(steps.at(-1))} coupons={coupons} now={now} />
      {menu && <Menu mine={mine} coupons={coupons} level={level} onClose={() => setMenu(false)} />}
    </div>
  );
}

/** 배너 옆의 수. 새로 쌓였으면 지난 수에서 올라간다. */
export function Stat({ from, to, name, children }: { from: number; to: number; name: string; children?: React.ReactNode }) {
  const [at, setAt] = useState(from);
  useEffect(() => {
    if (from === to) return;
    const start = performance.now();
    const long = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 800;
    let frame = requestAnimationFrame(function step(time) {
      const x = Math.min(1, Math.max(0, time - start) / long);
      setAt(Math.round(from + (to - from) * (1 - (1 - x) ** 3)));
      if (x < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  const shown = from === to ? to : at;
  return (
    <p>
      <span role="img" aria-label={String(to)}>
        <Digits text={shown} height={22} color={shown ? "#191F28" : "#8B95A1"} />
      </span>
      {name}
      {children}
    </p>
  );
}

/** 뛰기 전에 보여 주는 빈 배너들의 길이 */
const GHOST = [8, 8.4, 7.7, 8.6, 8.1, 8.4, 8.8];

/** 이번 시즌의 평점, 픽업마다 하나씩 걸린 배너, 고른 날의 기록. shut은 아직 열지 않은 기록이다 */
function Season({ days, past, shut, coming, word, fresh, won, door, coupons, now }: { days: Played[]; past: PastMatch[]; shut?: PastMatch; coming: Coming[]; word: string; fresh: Set<string>; won: Set<string>; door: boolean; coupons: number; now: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [poster, setPoster] = useState<{ pick: OnePick; day: string } | null>(null);
  const lines = useRef<HTMLDivElement>(null);
  const n = days.length;
  const later = [...(shut ? [shut] : []), ...coming];
  const count = n + later.length;
  const chosen = picked !== null && picked < count ? picked : shut ? n : n ? n - 1 : count ? 0 : -1;
  useLayoutEffect(() => {
    lines.current!.scrollLeft = 9999; // 최근 것이 보이게
  }, [count]);

  const ratings = days.map((d) => d.day.rating);
  const words = seenAs(past);
  const vote = shut ?? past.find((m) => m.can_vote && !m.voted);
  const choose = (i: number) => i !== chosen && setPicked(i);
  const swap = picked !== null || fresh.size > 0 ? css.swap : "";
  const day = days[chosen];
  const next = coming.find((m) => m === later[chosen - n]);
  const pick = day && pickOf(day);

  return (
    <>
      <div className={css.record} role="group" aria-label="평점">
        <div className={css.score}>
          <div>
            <p className={css.label}>{n ? `이번 ${word} 평점` : `이번 ${word}`}</p>
            {n ? (
              <span role="img" aria-label={one(average(ratings))}>
                <Digits text={one(average(ratings))} height={40} />
              </span>
            ) : (
              <h2 className={ui.h1}>{shut ? "첫 기록이 나왔어요" : waitingText(coming[0]?.starts_at, now, past.length > 0)}</h2>
            )}
          </div>
          <p>{trendText(ratings)}</p>
        </div>
        <div className={css.rail}>
          <div ref={lines} className={css.lines} style={{ height: Math.max(126, ...ratings.map((r) => bannerLength(r) + 6)) }}>
            {days.map((d, i) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={i === chosen}
                aria-label={`${monthDay(d.starts_at)} 평점 ${one(d.day.rating)}${d.mvp ? ", 원픽" : ""}`}
                onClick={() => choose(i)}
                className={`${css.c} ${d.mvp ? css.best : ""} ${picked === i ? css.tug : picked === null && fresh.has(d.id) ? css.new : ""}`}
                style={{ "--l": `${bannerLength(d.day.rating)}px` } as React.CSSProperties}
              >
                <i>
                  <Digits text={one(d.day.rating)} height={13} />
                  {d.mvp && <Ring w={37} h={34} seed={9 + i} className={css.ring} />}
                </i>
              </button>
            ))}
            {later.map((m, k) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={n + k === chosen}
                aria-label={m === shut ? `${monthDay(m.starts_at)}, 아직 열지 않은 기록` : `다음 픽업 ${when(m.starts_at)}`}
                onClick={() => choose(n + k)}
                className={`${css.c} ${css.next} ${m === shut ? css.shut : ""} ${picked === n + k ? css.tug : ""}`}
                style={{ "--l": m === shut ? "88px" : "56px" } as React.CSSProperties}
              >
                <i>
                  <span>{m === shut ? "?" : monthDay(m.starts_at).replace("월 ", "/").replace("일", "")}</span>
                </i>
              </button>
            ))}
            {GHOST.slice(count).map((r) =>
              n ? (
                <div key={r} className={css.stub} />
              ) : (
                <div key={r} className={`${css.c} ${css.ghost}`} style={{ "--l": `${bannerLength(r)}px` } as React.CSSProperties}>
                  <i />
                </div>
              ),
            )}
          </div>
        </div>

        <div aria-live="polite">
          {day &&
            (pick ? (
              <button type="button" className={css.day} aria-label="원픽 그림 보기" onClick={() => setPoster({ pick, day: monthDay(day.starts_at) })}>
                <DayText key={day.id} day={day} won={won.has(day.id)} className={swap} />
                <PickThumb pick={pick} />
              </button>
            ) : (
              <Link href={`/match/${day.id}/after`} className={css.day}>
                <DayText key={day.id} day={day} won={won.has(day.id)} go className={swap} />
              </Link>
            ))}
          {shut && later[chosen - n] === shut && (
            <Link href={`/match/${shut.id}/after`} className={css.day}>
              <div className={swap}>
                <p className={css.label}>
                  {when(shut.starts_at)}
                  <Go />
                </p>
                <b>아직 열지 않은 기록이에요</b>
              </div>
            </Link>
          )}
          {next && (
            <Link href={`/match/${next.id}`} className={css.day}>
              <div key={next.id} className={swap}>
                <p className={css.label}>
                  다음 픽업, {NOT_PAID[next.my_status] ? <em>{NOT_PAID[next.my_status]}</em> : door && next === coming[0] ? <em>승급전</em> : placeText(next)}
                  <Go />
                </p>
                <b>{when(next.starts_at)}</b>
              </div>
            </Link>
          )}
        </div>
        {vote ? (
          <div className={css.first}>
            <Link href={`/match/${vote.id}/after`} className={`${ui.cta} ${css.cta}`}>
              {vote === shut ? "칭찬하고 기록 열기" : "칭찬하러 가기"}
            </Link>
            <p className={css.note}>{vote === shut ? "그냥 두어도 끝나고 하루 뒤에 열려요" : "픽업이 끝나고 하루 동안 남길 수 있어요"}</p>
          </div>
        ) : !count ? (
          <div className={css.first}>
            <p>
              픽업 한 번에 배너가 하나씩 걸려요
              <br />
              잘한 날일수록 길어요
            </p>
            <Link href="/" className={`${ui.cta} ${css.cta}`}>
              픽업 보기
            </Link>
            {coupons > 0 && (
              <Link href="/coupons" className={css.link}>
                {COUPON.amount} 쿠폰 {coupons}장이 있어요
                <Go />
              </Link>
            )}
          </div>
        ) : (
          !n && coming[0].my_status === "paid" && <Invite match={coming[0]} />
        )}
      </div>
      {words && (
        <div className={css.say}>
          <p>함께 뛴 사람들이 본 나는</p>
          <h2 className={ui.h1}>{words.who}</h2>
          <p className={css.label}>{words.list}</p>
        </div>
      )}
      {poster && <PickSheet {...poster} onClose={() => setPoster(null)} />}
    </>
  );
}

function DayText({ day: { day, starts_at, mvp }, won, go = false, className }: { day: Played; won: boolean; go?: boolean; className: string }) {
  return (
    <div className={className}>
      <p className={css.label}>
        {when(starts_at)}
        {(won || mvp) && (
          <>
            , <em>{[won && "승급전", mvp && "원픽"].filter(Boolean).join(", ")}</em>
          </>
        )}
        {go && <Go />}
      </p>
      <b>
        <span>{day.points}점</span>
        <span>굿플레이 {day.good}번</span>
        <span>{winText(day)}</span>
      </b>
    </div>
  );
}

/** 첫 픽업을 기다리는 동안: 쿠폰 이벤트가 열려 있으면 내 초대 링크를, 아니면 신청한 픽업을 보낸다. */
function Invite({ match }: { match: Match }) {
  const [home, setHome] = useState<EarlyHome | null>(null);
  const { toast, say } = useToast();
  useEffect(() => {
    preloadKakao(); // 누른 뒤에 받으면 휴대폰이 카카오톡 창을 막는다
    loadEarly()
      .then(setHome)
      .catch((e: unknown) => console.error("초대 정보 불러오기 실패:", e));
  }, []);
  const code = home?.event ? home.code : null;
  return (
    <div className={css.first}>
      <button type="button" onClick={() => (code ? shareSeason(say, code) : shareMatch(match, say))} className={`${ui.cta} ${css.cta}`}>
        친구도 부르기
      </button>
      {code && <p className={css.note}>친구가 등록하면 {COUPON.amount} 쿠폰을 드려요</p>}
      {toast}
    </div>
  );
}
