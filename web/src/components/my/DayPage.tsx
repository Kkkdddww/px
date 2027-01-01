"use client";

import Link from "next/link";
import { useState } from "react";
import { RULE } from "@/lib/engine";
import { monthDay, recordText, type AfterMatch, type Match, type PastMatch } from "@/lib/match";
import { bannerLength, one, seenAs, winText } from "@/lib/my";
import { myRoad } from "@/lib/records";
import { goesUp, openText } from "@/lib/road";
import { Digits, Ring } from "../Drawn";
import { BackLink } from "../MatchUi";
import ui from "../screen.module.css";
import { CONTACT } from "../SiteFooter";
import css from "./my.module.css";
import { Stat } from "./MyPage";
import { RatingSheet } from "./RatingSheet";
import { Stairs } from "./Stairs";

/**
 * 픽업 하나의 기록. 평점 배너가 천장에서 내려오고 계단이 한 칸 그려진다. 평점과 원픽은 바로 보이고, 받은 칭찬과 레벨은 하루 뒤에 나온다.
 * past는 내가 뛴 픽업들, next는 다음에 신청할 수 있는 픽업, onFix는 칭찬을 고치러 가는 함수(하루가 지나면 없다).
 */
export function DayPage({ data, past, next, onFix }: { data: AfterMatch; past: PastMatch[]; next: Match | null; onFix?: () => void }) {
  const { match, closed, star, mvp, praises, vote } = data;
  const [sum, setSum] = useState(false);
  const mine = past.find((m) => m.id === match.id);
  const day = mine?.day;
  // 그날까지만 걷는다. 지난 기록을 다시 열어도 그날의 말이 나온다
  const road = myRoad(past.filter((m) => Date.parse(m.starts_at) <= Date.parse(match.starts_at)), null);
  const last = road.steps.at(-1);
  const said = praises && seenAs([{ ...mine!, praises }]);
  const played = data.played ?? data.wins + data.losses;
  const draw = day ? day.played - day.win - day.lose : 0;
  const [title, text] = day ? openText(road) : [recordText(data.wins, data.losses), played ? winText({ win: data.wins, lose: data.losses, played }) : "매니저 기록이 없는 픽업이에요"];
  const won = !!last && last.before >= 0 && last.level > last.before;
  const climbed = !!last && !last.kind && last.move > 0;

  return (
    <main className={ui.screen}>
      <header className={css.hero}>
        <span className={css.back}>
          <BackLink href="/profile" label="내 기록으로" />
        </span>
        {day && (
          <div className={css.hang}>
            <div className={css.stats}>
              <Stat from={closed ? day.points : 0} to={day.points} name="득점" />
              <Stat from={closed ? day.good : 0} to={day.good} name="굿플레이" />
            </div>
            <div role="img" aria-label={`평점 ${one(day.rating)}${star ? ", 원픽" : ""}`} className={css.big} style={{ "--l": `${Math.round(136 + (day.rating - 7) * 32)}px` } as React.CSSProperties}>
              <i>
                <Digits text={one(day.rating)} height={34} />
                {star && <Ring w={84} h={74} seed={9} line={4.5} className={css.ring} />}
              </i>
            </div>
            <div className={css.stats}>
              <Stat from={closed ? day.win : 0} to={day.win} name="승" />
              <Stat from={closed ? day.lose : 0} to={day.lose} name="패">
                {draw > 0 && <b>{draw}무</b>}
              </Stat>
            </div>
          </div>
        )}
        <div className={day ? css.opened : css.plain}>
          {closed && !title.startsWith(monthDay(match.starts_at)) && <p className={css.label}>{monthDay(match.starts_at)}</p>}
          <h1 className={ui.h1}>{star && !won ? "원픽으로 뽑혔어요" : title}</h1>
          <p className={css.under}>{star && climbed ? title : text}</p>
        </div>
      </header>
      {day &&
        (road.level >= 0 ? (
          <Link href="/profile/level" aria-label="내 레벨 자세히 보기">
            <Stairs road={road} spot={road.steps.length - 1} moved={!closed} row={24} />
          </Link>
        ) : (
          <Three ratings={road.days.map((d) => d.day.rating)} />
        ))}
      {said && (
        <div className={css.say}>
          <p>이날 함께 뛴 사람들이 본 나는</p>
          <h2 className={ui.h1}>{said.who}</h2>
          <p className={css.label}>{said.list}</p>
        </div>
      )}
      <div className={css.foot}>
        {!!mvp?.length && !star && <p>{closed ? "이날" : "오늘"}의 원픽은 {mvp.join(", ")}</p>}
        {!closed && data.team != null && <p>받은 칭찬{last?.wait ? "도 그때 나와요" : "은 끝나고 하루 뒤에 나와요"}</p>}
        <div>
          <Link href="/profile" className={`${ui.cta} ${next ? css.quiet : ""}`}>
            내 기록 보기
          </Link>
          {next && (
            <Link href={`/match/${next.id}`} className={ui.cta}>
              {goesUp(last) ? "승급전 신청" : "다음 픽업 신청"}
            </Link>
          )}
        </div>
        <div className={css.small}>
          {day && (
            <button type="button" onClick={() => setSum(true)}>
              평점 계산
            </button>
          )}
          {onFix && (
            <button type="button" onClick={onFix}>
              {vote && Object.keys(vote.praises).length ? "칭찬 고치기" : "칭찬하기"}
            </button>
          )}
          {CONTACT && <a href={`mailto:${CONTACT}?subject=${encodeURIComponent(`[탭인] ${monthDay(match.starts_at)} 기록이 달라요`)}`}>기록이 달라요</a>}
        </div>
      </div>
      {sum && day && <RatingSheet day={day} step={last} today={!closed} onClose={() => setSum(false)} />}
    </main>
  );
}

/** 레벨이 나오기 전: 세 개가 걸리면 내 레벨이 나온다 */
function Three({ ratings }: { ratings: number[] }) {
  return (
    <div className={`${css.rail} ${css.three}`} role="img" aria-label={`세 번 가운데 ${Math.min(ratings.length, RULE.open)}번 뛰었어요`}>
      <div className={css.lines}>
        {Array.from({ length: Math.max(RULE.open, ratings.length) }, (_, i) => (
          <div key={i} className={`${css.c} ${i === ratings.length - 1 ? css.on : ratings[i] ? "" : css.next}`} style={{ "--l": `${ratings[i] ? bannerLength(ratings[i]) : 56}px` } as React.CSSProperties}>
            <i>{ratings[i] && <Digits text={one(ratings[i])} height={13} />}</i>
          </div>
        ))}
      </div>
    </div>
  );
}
