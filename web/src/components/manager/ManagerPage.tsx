"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createKeeper } from "@/lib/keeper";
import { asksOf, totals, type Night } from "@/lib/manager";
import { Failed, Loading, Notice } from "../MatchUi";
import { Sheet } from "../Sheet";
import ui from "../screen.module.css";
import { Asks, Done, End, Star } from "./After";
import { Come, Vests } from "./Before";
import { Break, Live } from "./Game";
import css from "./manager.module.css";
import { useAwake } from "./parts";

const CLOSED: Record<string, [string, string]> = {
  link_not_found: ["열 수 없는 링크예요", "운영진에게 새 링크를 받아 주세요"],
  match_closed: ["취소된 픽업이에요", "궁금한 것은 운영진에게 물어봐 주세요"],
  manager_closed: ["지금은 열 수 없어요", "기록지는 시작 3시간 전부터 다음 날까지 열려요"],
};

/** 매니저 기록지. 로그인하지 않고 링크로 연다 */
export function ManagerPage({ token }: { token: string }) {
  const [keeper] = useState(() => createKeeper(token));
  const { kept, closed, offline, other } = useSyncExternalStore(keeper.subscribe, keeper.get, keeper.get);
  useEffect(() => keeper.start(), [keeper]);
  const stage = kept?.night.stage;
  const page = `${stage} ${kept?.night.now}`;
  useAwake(stage === "live" || stage === "break");
  useEffect(() => {
    scrollTo(0, 0); // 값을 돌려주는 브라우저가 있어서 화살표만으로 쓰지 않는다
  }, [page]);

  if (closed || !kept)
    return (
      <main className={ui.screen}>{closed ? <Notice title={CLOSED[closed][0]} text={CLOSED[closed][1]} /> : offline ? <Failed /> : <Loading />}</main>
    );
  const props = { night: kept.night, match: kept.match, people: kept.people, set: keeper.set };
  const asks = asksOf(kept.night, kept.people).length > 0;
  return (
    <main className={ui.screen}>
      {offline && (
        <p role="status" className={css.offline}>
          인터넷이 끊겨서 이 폰에 적어 두고 있어요
        </p>
      )}
      {stage === "come" && <Come {...props} />}
      {stage === "vest" && <Vests {...props} />}
      {(stage === "live" || stage === "fix") && <Live key={page} {...props} />}
      {stage === "break" && <Break key={page} {...props} />}
      {stage === "done" && <Done {...props} />}
      {stage === "ask" && asks && <Asks {...props} />}
      {(stage === "star" || (stage === "ask" && !asks)) && <Star {...props} finish={keeper.finish} />}
      {stage === "end" && <End {...props} finish={keeper.finish} />}
      {other && <Other mine={kept.night} other={other} choose={keeper.choose} />}
    </main>
  );
}

const sumText = (n: Night) => {
  const { games, goals } = totals(n);
  return games ? `${games}경기, 골 ${goals}개` : "아직 시작 전";
};
/** 두 폰에서 따로 적었다. 하나를 고를 때까지 어느 쪽도 지우지 않는다 */
function Other({ mine, other, choose }: { mine: Night; other: Night; choose: (which: "mine" | "other") => void }) {
  return (
    <Sheet label="다른 폰의 기록" onClose={() => {}}>
      <div className={css.sheet}>
        <h2 className={ui.head}>다른 폰에서도 적고 있어요</h2>
        <p className={css.tail} style={{ marginTop: 8 }}>
          어느 기록을 쓸까요? 고르지 않은 쪽은 사라져요.
        </p>
        <button type="button" className={ui.cta} style={{ marginTop: 20 }} onClick={() => choose("mine")}>
          이 폰 기록 ({sumText(mine)})
        </button>
        <button type="button" className={ui.cta} style={{ marginTop: 8, background: "var(--fill)" }} onClick={() => choose("other")}>
          다른 폰 기록 ({sumText(other)})
        </button>
      </div>
    </Sheet>
  );
}
