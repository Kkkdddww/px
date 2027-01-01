"use client";

import { useState } from "react";
import { monthDay } from "@/lib/match";
import { isShut, myRoad, type Played } from "@/lib/records";
import { dayText, headline, WAY } from "@/lib/road";
import { Worn } from "../Drawn";
import { Hanging } from "../Hanging";
import { Go } from "../Icon";
import { BackLink, Failed, Loading, StepPage } from "../MatchUi";
import ui from "../screen.module.css";
import { Sheet } from "../Sheet";
import { LevelGuide } from "./LevelGuide";
import css from "./road.module.css";
import { Fork, Stairs } from "./Stairs";
import { useMine, useSeen, whoAmI, type Mine } from "./useMine";

/** 레벨 화면. 내 배너, 남은 칸, 지금까지 오르내린 계단 */
export function RoadPage() {
  const mine = useMine("/profile/level");
  if (mine === null || mine === "failed") return <StepPage back="/profile">{mine ? <Failed /> : <Loading />}</StepPage>;
  return <Road mine={mine} />;
}

function Road({ mine }: { mine: Mine }) {
  const { level: chosen } = whoAmI(mine);
  const road = myRoad((mine.profile?.past ?? []).filter((m) => !isShut(m)), chosen);
  const { days, steps, level } = road;
  const n = days.length;
  const known = steps.filter((s) => !s.wait).length; // 레벨은 하루 뒤에 나온다
  const seen = useSeen("tapin.road", known);
  const moved = known > seen;
  const [picked, setPicked] = useState<number | null>(null);
  const [guide, setGuide] = useState(false);
  const spot = picked !== null && picked < n ? picked : n - 1;
  const [title, text] = headline(road, chosen);
  const open = level >= 0;

  return (
    <main className={ui.screen}>
      <header className={css.hero}>
        <span className={css.back}>
          <BackLink href="/profile" />
        </span>
        <div className={css.banner}>
          <Hanging played={n} level={level} before={seen ? steps[seen - 1].level : -1} moved={moved} />
        </div>
        <h1 className={ui.h1}>{title}</h1>
        <p className={css.under}>{text}</p>
      </header>
      {open ? <Stairs road={road} spot={spot} moved={moved} onSpot={setPicked} /> : <Fork />}
      <div className={css.why} aria-live="polite">
        {open ? (
          <Why key={spot} {...dayText(road, spot)} day={days[spot]} ring={days[spot].day.ring === true && !steps[spot].wait} swap={picked !== null} />
        ) : (
          <>
            <h2>세 칸이면 레벨이 바뀌어요</h2>
            <p>{WAY}</p>
          </>
        )}
      </div>
      <div className={css.links}>
        <button type="button" onClick={() => setGuide(true)}>
          레벨 안내
          <Go />
        </button>
      </div>
      {guide && (
        <Sheet tall label="레벨 안내" onClose={() => setGuide(false)}>
          <LevelGuide level={level} own={chosen} />
        </Sheet>
      )}
    </main>
  );
}

/** 고른 날: 왜 올랐는지, 왜 내렸는지와 그날 입은 조끼. ring은 매니저 동그라미를 받았는지인데, 결과가 나오기 전에는 그리지 않는다 */
function Why({ title, lines, day, ring, swap }: ReturnType<typeof dayText> & { day: Played; ring: boolean; swap: boolean }) {
  return (
    <div className={swap ? css.swap : ""}>
      <div>
        <p className={css.label}>{monthDay(day.starts_at)}</p>
        <h2>{title}</h2>
        <p>
          {lines[0]}
          {lines[1] && <br />}
          {lines[1]}
        </p>
      </div>
      {day.team != null && day.no != null && <Worn team={day.team} no={day.no} ring={ring} />}
    </div>
  );
}
