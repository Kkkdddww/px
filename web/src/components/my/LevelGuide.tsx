"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { LEVEL_STEPS, levelIndex, levelText, type LevelStep } from "@/lib/card";
import { Digits, Worn } from "../Drawn";
import { Banner } from "../Hanging";
import { LOOK } from "../LevelBadge";
import css from "./road.module.css";
import { Fork } from "./Stairs";

/** 배너 하나와 그 옆 틈 */
const STEP = 114;

/** 레벨 안내. 규칙은 그림 두 개, 그 아래는 레벨 열 개의 예시. level은 뛰어서 나온 내 레벨(-1이면 아직), own은 내가 고른 레벨. page면 창이 아니라 /level 화면이다 */
export function LevelGuide({ level = -1, own = null, page = false }: { level?: number; own?: LevelStep | null; page?: boolean }) {
  return (
    <div className={`${css.guide} ${page ? css.page : ""}`}>
      <h2>세 칸이면 레벨이 바뀌어요</h2>
      <Fork />
      <h2>평점과 매니저 동그라미를 같이 봐요</h2>
      <ul className={css.both}>
        <Case rating="7.9" ring>
          둘 다 좋으면 <b>한 칸 위</b>
        </Case>
        <Case rating="5.9" ring>
          하나만 좋으면 <b>그대로</b>
        </Case>
        <Case rating="5.9">
          둘 다 아니면 <b>한 칸 아래</b>
        </Case>
      </ul>
      <ul className={css.rule}>
        <li>평점은 같은 레벨 사람들의 보통 평점과 견줘요.</li>
        <li>매니저는 레벨이 비슷한 두 명 중 더 잘 뛴 한 명에게 동그라미를 그려요. 하룻밤에 한{"\u00a0"}번씩 견줘요.</li>
        <li>
          세 칸을 채우면 최근 다섯 번도 함께 봐요.
          <br />
          조금 모자라면 앞 칸에서 기다려요.
        </li>
        <li>오래 쉬어도 내려가지 않아요. 내려간 건 나에게만 보여요.</li>
      </ul>
      <h2>레벨은 열 개예요</h2>
      <Ten mine={level} start={level >= 0 ? level : own ? levelIndex(own) : 0} />
    </div>
  );
}

function Case({ rating, ring = false, children }: { rating: string; ring?: boolean; children: React.ReactNode }) {
  return (
    <li>
      <span role="img" aria-label={`평점 ${rating}`}>
        <Digits text={rating} height={22} color={+rating > 6.5 ? "#191F28" : "#A3ACB6"} />
      </span>
      <Worn team={0} no={4} ring={ring} />
      <p>{children}</p>
    </li>
  );
}

/** 나란히 걸린 배너 열 장. 설명은 어떤 모습인지 보여 주는 예시이고, 이걸로 레벨을 정하지는 않는다. */
function Ten({ mine, start }: { mine: number; start: number }) {
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  useLayoutEffect(() => {
    row.current!.scrollLeft = start * STEP;
  }, [start]);
  const { text, like } = LEVEL_STEPS[at];
  return (
    <>
      <div ref={row} className={css.ten} onScroll={(e) => setAt(Math.max(0, Math.min(LEVEL_STEPS.length - 1, Math.round(e.currentTarget.scrollLeft / STEP))))}>
        {LEVEL_STEPS.map((l, i) => (
          <button
            key={levelText(l)}
            type="button"
            aria-label={levelText(l)}
            aria-pressed={i === at}
            style={{ "--c": LOOK[l.level].cloth } as React.CSSProperties}
            onClick={() => row.current!.scrollTo({ left: i * STEP, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
          >
            <Banner step={i} />
          </button>
        ))}
      </div>
      <div className={css.one} aria-live="polite">
        <h2>{levelText(LEVEL_STEPS[at])}</h2>
        <p>{text}</p>
        <p className={css.label}>예를 들면</p>
        <ul>
          {like.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {at === mine && <p className={css.mine}>지금 내 레벨이에요</p>}
      </div>
    </>
  );
}
