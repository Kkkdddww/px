import { useId } from "react";
import { levelText, type Division, type Level } from "@/lib/card";
import { LOGO_BALL } from "@/lib/logo";

// 체육관 천장에 거는 배너. 글자와 숫자는 로고처럼 굵기가 같은 획에 모서리만 둥글다.

/** 부 숫자. 높이 152 안에 그린 [눈으로 본 가운데, 경로] */
const NUMBER: Record<Division, [mid: number, path: string]> = {
  1: [57, "M22 17H57V152M18 135H96"],
  2: [56, "M17 52V43A26 26 0 0 1 43 17H69A26 26 0 0 1 95 43V50A26 26 0 0 1 69 76H43A26 26 0 0 0 17 102V135H112"],
  3: [56, "M8 17H69A26 26 0 0 1 95 43V50A26 26 0 0 1 69 76H36M69 76A26 26 0 0 1 95 102V109A26 26 0 0 1 69 135H8"],
  4: [57, "M17 0V70A26 26 0 0 0 43 96H112M84 44V152"],
};
/** 영어 이름. 소문자 높이 112 안에 그린 [너비, 경로] */
const WORD: Record<Level, [width: number, path: string]> = {
  rookie: [640, "M12 112V36A24 24 0 0 1 36 12H84M136 12H180A24 24 0 0 1 204 36V76A24 24 0 0 1 180 100H136A24 24 0 0 1 112 76V36A24 24 0 0 1 136 12ZM268 12H312A24 24 0 0 1 336 36V76A24 24 0 0 1 312 100H268A24 24 0 0 1 244 76V36A24 24 0 0 1 268 12ZM376 -40V112M376 56H428A24 24 0 0 0 452 32V0M428 56A24 24 0 0 1 452 80V112M496 0V112M496 -40V-16M536 56H628V36A24 24 0 0 0 604 12H560A24 24 0 0 0 536 36V76A24 24 0 0 0 560 100H626"],
  starter: [742, "M104 12H34A22 22 0 0 0 34 56H80A22 22 0 0 1 80 100H8M142 -28V76A24 24 0 0 0 166 100H196M142 12H196M316 0V112M316 12H248A24 24 0 0 0 224 36V76A24 24 0 0 0 248 100H316M356 112V36A24 24 0 0 1 380 12H428M456 -28V76A24 24 0 0 0 480 100H510M456 12H510M538 56H630V36A24 24 0 0 0 606 12H562A24 24 0 0 0 538 36V76A24 24 0 0 0 562 100H628M670 112V36A24 24 0 0 1 694 12H742"],
  ace: [370, "M104 0V112M104 12H36A24 24 0 0 0 12 36V76A24 24 0 0 0 36 100H104M238 12H168A24 24 0 0 0 144 36V76A24 24 0 0 0 168 100H238M266 56H358V36A24 24 0 0 0 334 12H290A24 24 0 0 0 266 36V76A24 24 0 0 0 290 100H356"],
  elite: [410, "M12 56H104V36A24 24 0 0 0 80 12H36A24 24 0 0 0 12 36V76A24 24 0 0 0 36 100H102M144 -40V112M184 0V112M184 -40V-16M224 -28V76A24 24 0 0 0 248 100H278M224 12H278M306 56H398V36A24 24 0 0 0 374 12H330A24 24 0 0 0 306 36V76A24 24 0 0 0 330 100H396"],
};
/** top: 1부일 때 아래 줄 수. 부가 하나 낮아질 때마다 한 줄씩 준다. */
const LOOK: Record<Level, { top: number; cloth: string; line: string; ink: string; rod: string; net: string }> = {
  rookie: { top: 2, cloth: "#F5DDB8", line: "#C08A48", ink: "#191F28", rod: "#191F28", net: "#7A4A12" },
  starter: { top: 4, cloth: "#F08A4B", line: "#FFFFFF", ink: "#191F28", rod: "#191F28", net: "#5A1E00" },
  ace: { top: 3, cloth: "#191F28", line: "#F08A4B", ink: "#FFFFFF", rod: "#F08A4B", net: "#FFFFFF" },
  elite: { top: 5, cloth: "#F3B944", line: "#191F28", ink: "#191F28", rod: "#191F28", net: "#5A3A00" },
};
const NET = Array.from({ length: 18 }, (_, i) => (9 + (i - 6) * 13.7).toFixed(1)).map((x) => `M${x} 7l77 148M${x} 7l-77 148`).join("");

/** 레벨 배지. 색이 레벨, 숫자가 부다. 엘리트는 숫자 대신 로고의 공을 단다. 작게 쓸 때는 영어 이름과 그물 무늬를 뺀다. */
export function LevelBadge({ level, division, small = false, className = "" }: { level: Level; division: Division; small?: boolean; className?: string }) {
  const clip = useId();
  const c = LOOK[level];
  const [mid, number] = NUMBER[division];
  const [width, word] = WORD[level];
  const elite = level === "elite";
  const end = small ? 124 : 148;
  const notch = end - 18;
  const size = (small ? 64 : 49) / 152;
  const y = small ? 54 : elite ? 64 : 66;
  const ball = (small ? 34 : 22.5) / 25.2;
  const lines = Array.from({ length: small ? 1 : c.top - division + 1 }, (_, i) => notch - (small ? 9 : 7) - i * (elite ? 6 : 6.6));
  return (
    <svg viewBox={`0 0 100 ${end + 2}`} role="img" aria-label={`${levelText({ level, division })} 배지`} className={`shrink-0 ${className}`}>
      <clipPath id={clip}>
        <path d={`M9 7H91V${end}L50 ${notch}L9 ${end}Z`} />
      </clipPath>
      <g clipPath={`url(#${clip})`} fill="none">
        <path d="M0 0H100V150H0Z" fill={c.cloth} />
        {!small && <path d={NET} stroke={c.net} strokeOpacity=".11" />}
        <path d={lines.map((l) => `M-10 ${l + 26.3}L50 ${l}L110 ${l + 26.3}`).join("")} stroke={c.line} strokeWidth={small ? 5 : 2.9} />
      </g>
      {!small && <path d={word} transform={`translate(${50 - (width * 9.6) / 224} 22.2) scale(${9.6 / 112})`} fill="none" stroke={c.ink} strokeWidth="25" />}
      {elite ? (
        <path d={LOGO_BALL} transform={`translate(${50 - 25.2 * ball} ${y - 25.2 * ball}) scale(${ball})`} fill={c.ink} />
      ) : (
        <path d={number} transform={`translate(${50 - mid * size} ${y - 76 * size}) scale(${size})`} fill="none" stroke={c.ink} strokeWidth="34" />
      )}
      <rect x="2" y="2" width="96" height={small ? 9 : 7} rx={small ? 4.5 : 3.5} fill={c.rod} />
    </svg>
  );
}
