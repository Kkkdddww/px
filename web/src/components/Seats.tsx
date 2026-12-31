import { teamSizes, type Match } from "@/lib/match";
import css from "./pickup.module.css";

/** 자리 칸. 톡 상징처럼 기울어 있고 팀마다 띄운다. 주황 한 칸이 내 자리이거나, 내가 들어갈 자리다. */
export function Seats({ match: { capacity, left }, joined, closed = false, height = 11 }: { match: Pick<Match, "capacity" | "left">; joined: boolean; closed?: boolean; height?: number }) {
  const taken = capacity - left;
  const mine = joined ? taken - 1 : closed ? -1 : taken;
  let i = 0;
  return (
    <span className={css.seats} style={{ "--h": `${height}px` } as React.CSSProperties} aria-hidden>
      {teamSizes(capacity).map((size, team) => (
        <span key={team} style={{ flexGrow: size }}>
          {Array.from({ length: size }, () => {
            const seat = i++;
            return <i key={seat} className={seat === mine ? css.my : seat < taken ? css.in : undefined} />;
          })}
        </span>
      ))}
    </span>
  );
}
