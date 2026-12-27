"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LEVEL_INFO, LEVELS, levelText, NAME_MAX } from "@/lib/card";
import { loadLogin, safeNext } from "@/lib/login";
import { INTRO_POSITIONS, loadProfile, saveIntro, type Intro as Answer, type IntroPosition } from "@/lib/match";
import hands from "../../public/brand/hands.jpg";
import { Pick } from "./MatchAfter";
import { cta, field, Loading, StepPage, sub, useToast } from "./MatchUi";

const h1 = "text-[26px] leading-[1.32] font-bold tracking-[-1px]";
/** 쉬운 것부터: 입문 2부, 입문 1부, 아마추어 2부 … */
const CHOICES = LEVELS.flatMap((level) => ([2, 1] as const).map((division) => ({ level, division })));
const cut = (s: string) => [...s.trim()].slice(0, NAME_MAX).join("").trim();

/** 처음 로그인한 사람에게 이름, 포지션, 수준을 하나씩 묻는다. 내 정보에서 바꿀 때도 쓴다. */
export function Intro() {
  const router = useRouter();
  const [next, setNext] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [position, setPosition] = useState<IntroPosition | "unknown" | null>(null);
  const [level, setLevel] = useState<(typeof CHOICES)[number] | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();
  const editing = next === "/profile/info";

  useEffect(() => {
    const to = safeNext(new URLSearchParams(location.search).get("next"));
    const load = async () => {
      const login = await loadLogin();
      if (!login.on) return router.replace(`/login?next=${encodeURIComponent(to)}`);
      const old = await loadProfile().catch((e: unknown) => {
        console.error("프로필 불러오기 실패:", e);
        return null;
      });
      setName(cut(old?.intro?.name ?? login.name ?? ""));
      if (old?.intro) {
        setPosition(old.intro.position ?? "unknown");
        setLevel(CHOICES.find((c) => c.level === old.intro!.level && c.division === old.intro!.division) ?? null);
      }
      setNext(to);
    };
    load().catch((e: unknown) => {
      console.error("온보딩 열기 실패:", e);
      router.replace(to);
    });
  }, [router]);

  if (next === null) return <StepPage back="/"><Loading /></StepPage>;

  const go = (to: number) => {
    setStep(to);
    scrollTo(0, 0);
  };
  const save = async (answer: Answer, done: () => void) => {
    setBusy(true);
    try {
      await saveIntro(answer);
      done();
    } catch (e) {
      console.error("온보딩 저장 실패:", e);
      say("저장하지 못했어요. 다시 시도해 주세요.");
    }
    setBusy(false);
  };
  const answer = (): Answer => ({ name: cut(name) || null, position: position === "unknown" ? null : position, level: level?.level ?? null, division: level?.division ?? null });
  const leave = () => router.replace(next);

  if (step === 3)
    return (
      <main className="relative flex min-h-dvh flex-col justify-end bg-black text-white">
        <Image src={hands} alt="" fill preload placeholder="blur" sizes="100vw" className="object-cover object-[10%_50%]" />
        <span className="absolute inset-0 bg-linear-to-b from-black/10 from-30% to-black/85" />
        <div className="relative mx-auto w-full max-w-[560px] px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
          <h1 className="text-[30px] leading-[1.28] font-bold tracking-[-1px]">
            {cut(name) ? `${cut(name)}님,` : "준비됐어요,"}
            <br />
            이제 코트에서 만나요
          </h1>
          {level && <p className="mt-2 text-[16px] font-semibold">{levelText(level)}로 시작해요. 뛰다 보면 수준을 맞춰 드려요.</p>}
          <button type="button" onClick={() => (next === "/profile" ? router.replace("/") : leave())} className={`mt-7 ${cta}`}>
            {next.startsWith("/match/") ? "보던 매치로 가기" : "매치 보기"}
          </button>
        </div>
      </main>
    );

  const ok = [cut(name).length > 0, position !== null, level !== null][step];
  const foot = (
    <button
      type="button"
      disabled={!ok || busy}
      onClick={() => {
        if (step < 2) return go(step + 1);
        save(answer(), editing ? leave : () => go(3));
      }}
      className={cta}
    >
      {busy ? "저장하는 중…" : step < 2 ? "다음" : editing ? "저장하기" : "다 했어요"}
    </button>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (step === 0 && ok) go(1);
      }}
    >
      <StepPage
        back={step ? () => go(step - 1) : editing ? "/profile/info" : next}
        foot={foot}
        action={
          !editing && (
            <button type="button" disabled={busy} onClick={() => save(answer(), leave)} className="-mr-2 h-11 px-2 text-[16px] font-semibold text-[#6B7684]">
              건너뛰기
            </button>
          )
        }
      >
        <p className="text-[15px] font-semibold text-[#B4531D]">{step + 1} / 3</p>
        {step === 0 && (
          <>
            <h1 className={`mt-1 ${h1}`}>
              <label htmlFor="intro-name">뭐라고 부를까요?</label>
            </h1>
            <input id="intro-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="nickname" placeholder="이름이나 별명" className={`${field} mt-6!`} />
            <p className={`mt-2.5 ${sub}`}>{NAME_MAX}글자까지 쓸 수 있어요</p>
          </>
        )}
        {step === 1 && (
          <>
            <h1 className={`mt-1 ${h1}`}>주로 어디서 뛰어요?</h1>
            <ul className="mt-5">
              {(Object.keys(INTRO_POSITIONS) as IntroPosition[]).map((p) => (
                <Pick key={p} on={position === p} onClick={() => setPosition(p)}>
                  {INTRO_POSITIONS[p]}
                </Pick>
              ))}
              <Pick on={position === "unknown"} onClick={() => setPosition("unknown")}>
                아직 잘 몰라요
              </Pick>
            </ul>
          </>
        )}
        {step === 2 && (
          <>
            <h1 className={`mt-1 ${h1}`}>얼마나 해 봤어요?</h1>
            <p className={`mt-2 ${sub}`}>수준이 비슷한 사람끼리 뛸 수 있게 써요</p>
            <ul className="mt-4">
              {CHOICES.map((c) => (
                <Pick key={levelText(c)} on={level?.level === c.level && level.division === c.division} onClick={() => setLevel(c)}>
                  <span className="text-[17px] leading-snug">
                    {LEVEL_INFO[c.level].divisions[c.division]}
                    <span className="block text-[14px] font-medium text-[#6B7684]">{levelText(c)}</span>
                  </span>
                </Pick>
              ))}
            </ul>
          </>
        )}
      </StepPage>
      {toast}
    </form>
  );
}
