import { useId } from "react";
import { LEVEL_STEPS } from "@/lib/card";
import { LOGO_BALL } from "@/lib/logo";
import css from "./hanging.module.css";
import { LOOK, NUMBER, WORD } from "./LevelBadge";
import { TapinMark } from "./TapinMark";

const NET = Array.from({ length: 36 }, (_, i) => ((i - 14) * 13.7).toFixed(1)).map((x) => `M${x} -7l85 170M${x} -7l-85 170`).join("");

function Sheet({ children }: { children: React.ReactNode }) {
  const id = useId();
  return (
    <svg viewBox="0 0 82 157" className="block h-auto w-full" aria-hidden>
      <clipPath id={id}>
        <path d="M0 0H82V157L41 139L0 157Z" />
      </clipPath>
      <g clipPath={`url(#${id})`} fill="none">
        {children}
      </g>
    </svg>
  );
}

/** 천장에 걸린 레벨 배너 한 장. 배지(LevelBadge)와 같은 천이고 봉이 없다. step은 LEVEL_STEPS의 순서 */
export function Banner({ step }: { step: number }) {
  const { level, division } = LEVEL_STEPS[step];
  const c = LOOK[level];
  const elite = level === "elite";
  const [mid, number] = NUMBER[division];
  const [width, word] = WORD[level];
  const size = 52 / 152;
  const ball = 23.2 / 25.2;
  return (
    <Sheet>
      <path d="M0 0H82V157H0Z" fill={c.cloth} />
      <path d={NET} stroke={c.net} strokeOpacity=".11" />
      <g stroke={c.line} strokeWidth="2.9">
        {Array.from({ length: elite ? c.top : c.top - division + 1 }, (_, i) => 132 - i * (elite ? 6 : 6.6)).map((y) => (
          <path key={y} className={css.chev} d={`M-20 ${y + 26.8}L41 ${y}L102 ${y + 26.8}`} />
        ))}
      </g>
      <path d={word} transform={`translate(${41 - (width * 10) / 224} 30) scale(${10 / 112})`} stroke={c.ink} strokeWidth="25" />
      {elite ? (
        <path d={LOGO_BALL} transform={`translate(${41 - 25.2 * ball} ${74 - 25.2 * ball}) scale(${ball})`} fill={c.ink} />
      ) : (
        <path d={number} transform={`translate(${41 - mid * size} ${77 - 76 * size}) scale(${size})`} stroke={c.ink} strokeWidth="34" />
      )}
    </Sheet>
  );
}

/** 빈 배너에서 뛴 만큼 색이 올라오는 높이. 0번부터 3번까지 */
const CUT = [164, 105, 53, -24];
/** 레벨이 나오기 전의 빈 배너. 세 칸 가운데 뛴 만큼 아래부터 색이 찬다. full이면 이미 다 차 있어서 로고도 검은색이다. */
function Blank({ played, full }: { played: number; full: boolean }) {
  return (
    <Sheet>
      <path d="M0 0H82V157H0Z" fill="#EBEFF2" />
      <path className={css.fill} style={{ "--to": `${CUT[played]}px`, "--from": `${CUT[Math.max(0, played - 1)]}px` } as React.CSSProperties} d="M0 18L41 0L82 18V180H0Z" fill="#F08A4B" />
      <path d={NET} stroke="#191F28" strokeOpacity=".05" />
      <path d="M-20 131.8L41 105L102 131.8M-20 79.8L41 53L102 79.8" stroke="#fff" strokeWidth="2.6" />
      <TapinMark x={17} y={20} width={48} color="#191F28" mono={full} />
    </Sheet>
  );
}

/**
 * 화면 맨 위에 걸린 내 배너. level이 -1이면 아직 빈 배너다. before는 바로 앞 픽업까지의 레벨.
 * moved면 방금 뛴 한 번이 움직임으로 보인다: 색이 차오르거나, 첫 배너가 내려오거나, 배너가 바뀐다. full이면 다 찬 배너를 이미 봤다.
 */
export function Hanging({ played, level, before = -1, moved = false, full = false }: { played: number; level: number; before?: number; moved?: boolean; full?: boolean }) {
  const open = level >= 0;
  const first = moved && open && before < 0;
  const change = moved && before >= 0 && level !== before;
  return (
    <span className={[css.level, open && css.open, moved && !open && css.more, first && css.reveal, full && css.full, change && css.change].filter(Boolean).join(" ")}>
      <span className={css.cloth}>{open && <Banner step={level} />}</span>
      <span className={css.blank}>{change ? <Banner step={before} /> : (!open || first) && <Blank played={Math.min(3, played)} full={played > 2 && (full || !first)} />}</span>
    </span>
  );
}
