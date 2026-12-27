"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  changeStat,
  HEIGHT,
  fixLevels,
  levelText,
  NAME_MAX,
  pointsLeft,
  POSITION_LABEL,
  regionText,
  STAT_MAX,
  STAT_MIN,
  STAT_TOTAL,
  STATS,
  WEIGHT,
  YEARS,
  YEARS_LABEL,
  type CardInput,
  type Division,
  type Level,
  type Position,
  type Stats,
  type Years,
} from "@/lib/card";
import { loadLogin, loginUrl } from "@/lib/login";
import { loadMyCard, saveCard, setCardOptions } from "@/lib/cards";
import { isRegion } from "@/lib/regions";
import { BackLink } from "./MatchUi";
import { Radar } from "./PlayerCard";
import { LevelList } from "./LevelList";
import { RegionPicker } from "./RegionPicker";
import { Toggle } from "./Toggle";

interface Draft {
  name: string;
  jersey: string;
  height: number;
  weight: number;
  showWeight: boolean;
  sido: string;
  sigungu: string;
  years: Years | null;
  position: Position | null;
  stats: Stats;
  level: Level | null;
  division: Division | null;
}
const EMPTY: Draft = {
  name: "",
  jersey: "",
  height: HEIGHT.start,
  weight: WEIGHT.start,
  showWeight: true,
  sido: "",
  sigungu: "",
  years: null,
  position: null,
  stats: [2, 2, 2, 2, 2],
  level: null,
  division: null,
};
const DRAFT_KEY = "tapin.card.draft";

const infoDone = (d: Draft) => !!d.name.trim() && d.jersey !== "" && !!d.sigungu && !!d.years;
/** 앞에서 빠뜨린 게 있으면 그 단계까지만 갈 수 있다. */
function furthest(d: Draft): number {
  if (!infoDone(d)) return 1;
  if (!d.position) return 2;
  if (pointsLeft(d.stats) !== 0) return 3;
  return 4;
}
function toInput(d: Draft): CardInput | null {
  if (furthest(d) < 4 || !d.years || !d.position || !d.level || !d.division) return null;
  return {
    name: d.name.trim(),
    jersey: Number(d.jersey),
    position: d.position,
    height: d.height,
    weight: d.showWeight ? d.weight : null,
    sido: d.sido,
    sigungu: d.sigungu,
    years: d.years,
    level: d.level,
    division: d.division,
    stats: d.stats,
  };
}

/** 카드 만들기: 정보 → 포지션 → 능력치 → 수준 → 지도에 보여 줄지 (처음 만들 때만). 휴대폰 뒤로 가기로 앞 단계에 돌아간다. */
export function CardForm() {
  const router = useRouter();
  const params = useSearchParams();
  const editing = params.get("edit") === "1";
  const [draft, setDraft] = useState<Draft | null>(null);
  const [hasCard, setHasCard] = useState(false);
  /** 지도에 보여 줄지. 직접 골라야 하고, 처음부터 골라 두지 않는다. */
  const [show, setShow] = useState<boolean | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wantSido = params.get("sido") ?? "";
  const wantSigungu = params.get("sigungu") ?? "";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [card, login] = await Promise.all([loadMyCard().catch(() => null), loadLogin().catch(() => null)]);
      if (cancelled) return;
      if (card && !editing) return router.replace("/me?made=1"); // 이미 만들었다
      if (!card && login?.ready && !login.on) return router.replace(loginUrl(`/card/new${wantSido && `?${new URLSearchParams({ sido: wantSido, sigungu: wantSigungu })}`}`));
      if (card) setHasCard(true);
      let saved: Draft | null = null;
      try {
        saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
      } catch {}
      if (saved) return setDraft(fixLevels({ ...EMPTY, ...saved }));
      if (card)
        return setDraft({
          name: card.name,
          jersey: String(card.jersey),
          height: card.height,
          weight: card.weight ?? WEIGHT.start,
          showWeight: card.weight !== null,
          sido: card.sido,
          sigungu: card.sigungu,
          years: card.years,
          position: card.position,
          stats: card.stats,
          level: card.level,
          division: card.division,
        });
      setDraft(isRegion(wantSido, wantSigungu) ? { ...EMPTY, sido: wantSido, sigungu: wantSigungu } : EMPTY);
    })();
    return () => {
      cancelled = true;
      // 떠난 화면이 그대로 남아 있다가 다시 보일 수 있어서 처음으로 되돌린다. 적던 내용은 sessionStorage에 있다.
      setDraft(null);
      setSaving(false);
      setError(null);
      setShow(null);
      setAgreed(false);
    };
    // 처음 한 번만 채운다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (draft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  if (!draft) return <main className="min-h-dvh bg-white" />;

  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch });
  const next = () => {
    const q = new URLSearchParams(params);
    q.set("s", String(step + 1));
    window.history.pushState(null, "", `?${q}`);
    window.scrollTo(0, 0);
  };
  const left = pointsLeft(draft.stats);
  const input = toInput(draft);
  const steps = hasCard ? 4 : 5;
  const step = Math.min(Math.max(1, Number(params.get("s")) || 1), input ? steps : furthest(draft));

  const save = async () => {
    if (!input || saving) return;
    setSaving(true);
    setError(null);
    try {
      const card = await saveCard(input);
      // 카드는 만들어졌으니, 이것만 안 되면 비공개로 두고 넘어간다. 내 카드에서 켤 수 있다.
      if (!hasCard && show) await setCardOptions(card, { is_public: true }).catch((e: unknown) => console.error("카드 공개 실패:", e));
      sessionStorage.removeItem(DRAFT_KEY);
      // 처음 만든 카드만 입장 연출을 보여 준다.
      router.replace(hasCard ? "/me?made=1" : "/me?new=1");
    } catch (e) {
      console.error("카드 저장 실패:", e);
      const text = String(e);
      setError(
        /rate limit/i.test(text)
          ? "지금 만드는 사람이 많아요. 조금 뒤에 다시 눌러 주세요."
          : "저장하지 못했어요. 적은 내용은 그대로 있으니 다시 눌러 주세요.",
      );
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-white px-5 pt-[max(12px,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        {step === 1 ? (
          <BackLink href={editing ? "/me" : "/"} label="나가기" />
        ) : (
          <button type="button" onClick={() => window.history.back()} aria-label="앞 단계로" className="-ml-2.5 p-2.5">
            <BackIcon />
          </button>
        )}
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fill" role="progressbar" aria-label="진행" aria-valuemin={1} aria-valuemax={steps} aria-valuenow={step}>
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(step / steps) * 100}%` }} />
        </div>
      </div>

      <div className="flex-1 pt-5 pb-6">
        {step === 1 && <Info draft={draft} set={set} />}
        {step === 2 && <PositionStep value={draft.position} onChange={(position) => set({ position })} />}
        {step === 3 && <StatStep stats={draft.stats} left={left} onChange={(stats) => set({ stats })} />}
        {step === 5 && <ShowStep value={show} onChange={setShow} />}
        {step === 4 && <LevelStep level={draft.level} division={draft.division} onChange={(level, division) => set({ level, division })} />}
      </div>

      <div className="sticky bottom-0 -mx-5 bg-white px-5 pt-2 pb-[max(20px,env(safe-area-inset-bottom))]">
        {step === 5 && (
          <label className="mb-3 flex items-start gap-2.5 text-sm font-medium text-t2">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-px h-5 w-5 shrink-0 accent-brand" />
            <span>
              만 14세 이상이고,{" "}
              <Link href="/privacy" target="_blank" className="font-bold text-t1 underline underline-offset-2">
                카드에 적은 정보를 모으는 것
              </Link>
              에 동의해요
            </span>
          </label>
        )}
        {error && (
          <p role="alert" className="mb-3 text-sm font-semibold text-[#D04545]">
            {error}
          </p>
        )}
        {step === 1 && (
          <NextButton disabled={!infoDone(draft)} onClick={next}>
            {infoDone(draft) ? "다음" : missingInfo(draft)}
          </NextButton>
        )}
        {step === 2 && (
          <NextButton disabled={!draft.position} onClick={next}>
            {draft.position ? `${POSITION_LABEL[draft.position]}예요` : "자리를 눌러 주세요"}
          </NextButton>
        )}
        {step === 3 && (
          <NextButton disabled={left !== 0} onClick={next}>
            {left ? `${left}점만 더 나눠 주세요` : "다음"}
          </NextButton>
        )}
        {step === 4 && (
          <NextButton disabled={!input || saving} onClick={hasCard ? save : next}>
            {saving
              ? "저장하는 중…"
              : !input
                ? "하나를 골라 주세요"
                : `${levelText(input)}로 할게요`}
          </NextButton>
        )}
        {step === 5 && (
          <NextButton disabled={show === null || !agreed || saving} onClick={save}>
            {saving ? "카드 만드는 중…" : show === null ? "하나를 골라 주세요" : agreed ? "카드 만들기" : "동의하면 만들 수 있어요"}
          </NextButton>
        )}
      </div>
    </main>
  );
}

function missingInfo(d: Draft): string {
  if (!d.name.trim()) return "이름을 적어 주세요";
  if (d.jersey === "") return "등번호를 적어 주세요";
  if (!d.sigungu) return "동네를 골라 주세요";
  return "얼마나 했는지 골라 주세요";
}

function BackIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#191F28" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

function NextButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-14 w-full rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press disabled:bg-fill disabled:text-t3"
    >
      {children}
    </button>
  );
}

const H = ({ children }: { children: React.ReactNode }) => (
  <h1 className="text-[25px] leading-[1.35] font-extrabold tracking-[-0.6px]">{children}</h1>
);

/* ---------------- 1. 정보 ---------------- */

function Info({ draft: d, set }: { draft: Draft; set: (p: Partial<Draft>) => void }) {
  const [picking, setPicking] = useState(false);
  const field = "h-14 w-full rounded-2xl bg-fill px-4 text-[17px] font-bold outline-none placeholder:font-medium placeholder:text-t3 focus:ring-2 focus:ring-brand";
  return (
    <>
      <H>
        카드에 넣을
        <br />
        정보를 알려 주세요
      </H>
      <div className="mt-6 grid grid-cols-[1fr_112px] gap-2.5">
        <label>
          <span className="mb-2 block text-[15px] font-bold">이름이나 별명</span>
          <input
            value={d.name}
            onChange={(e) => set({ name: e.target.value })}
            // 한글을 조합하는 중에는 자르지 않고, 다 적은 뒤에 길이를 맞춘다.
            onBlur={() => set({ name: d.name.trim().slice(0, NAME_MAX) })}
            maxLength={NAME_MAX}
            placeholder="민수"
            autoComplete="nickname"
            className={field}
          />
        </label>
        <label>
          <span className="mb-2 block text-[15px] font-bold">등번호</span>
          <input
            value={d.jersey}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
              set({ jersey: digits && String(Number(digits)) });
            }}
            inputMode="numeric"
            placeholder="7"
            className={field}
          />
        </label>
      </div>

      <Slider label="키" unit="cm" value={d.height} min={HEIGHT.min} max={HEIGHT.max} onChange={(height) => set({ height })} />
      {d.showWeight && (
        <Slider label="몸무게" unit="kg" value={d.weight} min={WEIGHT.min} max={WEIGHT.max} onChange={(weight) => set({ weight })} />
      )}
      <div className="mt-4 flex items-center justify-between">
        <span className="text-[15px] font-medium text-[#6B7684]">카드에 몸무게 보여 주기</span>
        <Toggle label="카드에 몸무게 보여 주기" on={d.showWeight} onChange={(showWeight) => set({ showWeight })} />
      </div>

      <p className="mt-7 mb-2 text-[15px] font-bold">
        사는 동네
        <span className="mt-0.5 block font-medium text-[#6B7684]">카드에 적히고, 농구인 지도에 한 명으로 올라가요</span>
      </p>
      <button type="button" onClick={() => setPicking(true)} className="flex h-14 w-full items-center justify-between rounded-2xl bg-fill px-4">
        <span className={d.sigungu ? "text-[17px] font-bold" : "text-[17px] font-medium text-t3"}>{d.sigungu ? regionText(d) : "동네 고르기"}</span>
        <span className="text-[15px] font-bold text-[#6B7684]">{d.sigungu ? "바꾸기" : "열기"}</span>
      </button>

      <p className="mt-7 mb-2 text-[15px] font-bold">얼마나 했어요?</p>
      <div className="flex flex-wrap gap-2">
        {YEARS.map((y) => (
          <button
            key={y}
            type="button"
            aria-pressed={d.years === y}
            onClick={() => set({ years: y })}
            className={`h-11 rounded-2xl px-4 text-[15px] font-bold ${d.years === y ? "bg-brand-tint ring-2 ring-brand ring-inset" : "bg-fill"}`}
          >
            {YEARS_LABEL[y]}
          </button>
        ))}
      </div>
      {picking && (
        <RegionPicker
          sido={d.sido}
          sigungu={d.sigungu}
          onClose={() => setPicking(false)}
          onPick={(sido, sigungu) => {
            set({ sido, sigungu });
            setPicking(false);
          }}
        />
      )}
    </>
  );
}

function Slider({ label, unit, value, min, max, onChange }: { label: string; unit: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="mt-6 block">
      <span className="flex items-baseline justify-between">
        <span className="text-[15px] font-bold">{label}</span>
        <span className="text-[32px] leading-tight font-extrabold tracking-[-1px]">
          {value}
          <span className="ml-0.5 text-lg font-bold tracking-normal">{unit}</span>
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${label} (${unit})`}
        className="range mt-1"
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      />
    </label>
  );
}

/* ---------------- 2. 포지션 ---------------- */

const SPOTS: [Position, number, number][] = [
  ["PG", 175, 352],
  ["SG", 292, 276],
  ["SF", 58, 276],
  ["PF", 281, 92],
  ["C", 175, 104],
];

function PositionStep({ value, onChange }: { value: Position | null; onChange: (p: Position) => void }) {
  return (
    <>
      <H>
        어느 자리에서
        <br />
        뛰어요?
      </H>
      <div className="relative mt-5" role="radiogroup" aria-label="포지션">
        <svg viewBox="0 0 350 430" className="block w-full rounded-[26px] bg-brand" aria-hidden>
          <g fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3">
            <path d="M113 0V172H237V0M113 172a62 62 0 0 0 124 0M22 0V84a158 158 0 0 0 306 0V0" />
            <circle cx="175" cy="38" r="13" />
            <path d="M147 22H203M107 430a68 68 0 0 1 136 0" />
          </g>
          {SPOTS.map(([p, x, y]) => {
            const on = p === value;
            return (
              <g key={p} textAnchor="middle">
                <circle cx={x} cy={y} r={on ? 41 : 33} fill={on ? "#191F28" : "#fff"} />
                <text x={x} y={y + (on ? 9 : 8)} fill={on ? "#fff" : "#191F28"} fontWeight="800" fontSize={on ? 26 : 21}>
                  {p}
                </text>
                <text x={x} y={y + (on ? 63 : 54)} fill="#191F28" fontWeight={on ? 800 : 700} fontSize="14">
                  {POSITION_LABEL[p]}
                </text>
              </g>
            );
          })}
        </svg>
        {SPOTS.map(([p, x, y]) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={p === value}
            aria-label={`${POSITION_LABEL[p]} ${p}`}
            onClick={() => onChange(p)}
            className="absolute h-[25%] w-[28%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ left: `${(x / 350) * 100}%`, top: `${((y + 8) / 430) * 100}%` }}
          />
        ))}
      </div>
    </>
  );
}

/* ---------------- 3. 능력치 ---------------- */

function StatStep({ stats, left, onChange }: { stats: Stats; left: number; onChange: (s: Stats) => void }) {
  return (
    <>
      <div className="flex items-center justify-between">
        <H>능력치 나누기</H>
        <span aria-live="polite" className="rounded-full bg-brand-tint px-3 py-1 text-sm font-bold text-[#B4531D]">
          {left ? `${left}점 남음` : "다 나눴어요"}
        </span>
      </div>
      <p className="mt-0.5 text-[15px] font-medium text-[#6B7684]">누구나 똑같이 {STAT_TOTAL}점이에요</p>
      <svg viewBox="0 0 350 336" className="mt-1 block w-full" role="img" aria-label={STATS.map((s, i) => `${s} ${stats[i]}점`).join(", ")}>
        <Radar cx={175} cy={182} r={112} stats={stats} ink="#191F28" shape="#F08A4B" dot="#191F28" grid={0.13} />
      </svg>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {STATS.map((s, i) => (
          <div key={s} className="rounded-[18px] bg-fill p-[5px] text-center">
            <button
              type="button"
              aria-label={`${s} 1점 올리기`}
              disabled={stats[i] >= STAT_MAX || left <= 0}
              onClick={() => onChange(changeStat(stats, i, 1))}
              className="h-14 w-full touch-manipulation rounded-[14px] bg-white text-[25px] font-extrabold disabled:text-t4"
            >
              +
            </button>
            <p className="py-1.5 text-sm font-bold">{s}</p>
            <button
              type="button"
              aria-label={`${s} 1점 내리기`}
              disabled={stats[i] <= STAT_MIN}
              onClick={() => onChange(changeStat(stats, i, -1))}
              className="h-11 w-full touch-manipulation rounded-[14px] text-[25px] leading-none font-extrabold text-t2 disabled:text-t4"
            >
              −
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- 4. 수준 ---------------- */

function LevelStep({ level, division, onChange }: { level: Level | null; division: Division | null; onChange: (l: Level, d: Division) => void }) {
  return (
    <>
      <H>
        코트에서 나는
        <br />
        어떤 모습이에요?
      </H>
      <p className="mt-1 mb-4 text-[15px] font-medium text-[#6B7684]">가장 가까운 걸 골라 주세요</p>
      <LevelList value={level && division ? { level, division } : null} onChange={(s) => onChange(s.level, s.division)} />
    </>
  );
}

/* ---------------- 5. 지도에 보여 주기 ---------------- */

const SHOW: { value: boolean; title: string; text: string }[] = [
  { value: true, title: "보여 주기", text: "우리 동네 코트에 내 카드가 서요. 별명, 키, 사는 동네처럼 카드에 적은 내용을 누구나 볼 수 있어요." },
  { value: false, title: "나만 보기", text: "동네 인원에만 세요. 카드는 내가 링크를 보낸 사람만 볼 수 있어요." },
];

function ShowStep({ value, onChange }: { value: boolean | null; onChange: (show: boolean) => void }) {
  return (
    <>
      <H>
        농구인 지도에
        <br />
        내 카드를 보여 줄까요?
      </H>
      <p className="mt-1 text-[15px] font-medium text-[#6B7684]">나중에 내 카드에서 바꿀 수 있어요</p>
      <div role="radiogroup" aria-label="지도에 보여 줄지" className="mt-5 grid gap-2.5">
        {SHOW.map((o) => (
          <button key={o.title} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={`rounded-2xl p-4 text-left ${value === o.value ? "bg-brand-tint ring-2 ring-brand ring-inset" : "bg-fill"}`}>
            <span className="block text-[17px] font-bold">{o.title}</span>
            <span className="mt-1 block text-[15px] leading-relaxed font-medium text-t2">{o.text}</span>
          </button>
        ))}
      </div>
    </>
  );
}
