"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { closeTo } from "@/lib/back";
import { finishKakao, loadLogin, loginUrl, needsLogin, safeNext, savedNext, startKakao, type LoginState } from "@/lib/login";
import { introNeeded } from "@/lib/match";
import { KakaoButton } from "./KakaoButton";
import { ctaGray, Loading, Notice, StepPage, sub } from "./MatchUi";

/** 로그인 상태. 아직 모르면 null */
export function useLogin(): LoginState | null {
  const [state, setState] = useState<LoginState | null>(null);
  useEffect(() => {
    loadLogin()
      .then(setState)
      .catch((e: unknown) => console.error("로그인 확인 실패:", e));
  }, []);
  return state;
}

/** 로그인해야 하는 화면. 로그인하지 않았으면 로그인 창으로 보내고, 봐도 되면 true. 로그인을 아직 켜지 않았으면 막지 않는다. */
export function useLoginGate(next: string): boolean {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    loadLogin()
      .then((login) => (login.ready && !login.on ? router.replace(loginUrl(next)) : setOk(true)))
      .catch((e: unknown) => {
        console.error("로그인 확인 실패:", e);
        setOk(true);
      });
    return () => setOk(false);
  }, [next, router]);
  return ok;
}

/** 로그인을 권하는 한 줄. 이미 했거나 아직 켜지 않았으면 아무것도 안 나온다. */
export function LoginLine({ next, children, className = "mt-6" }: { next: string; children: React.ReactNode; className?: string }) {
  const login = useLogin();
  if (!login?.ready || login.on) return null;
  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <p className={sub}>{children}</p>
      <Link href={loginUrl(next)} className="flex h-11 shrink-0 items-center text-[16px] font-bold text-[#B4531D]">
        로그인
      </Link>
    </div>
  );
}

type View = "wait" | "start" | "off" | "canceled" | "failed";

export function LoginPage() {
  const router = useRouter();
  const [view, setView] = useState<View>("wait");
  const [next, setNext] = useState("/profile");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const run = async () => {
      const q = new URLSearchParams(location.search);
      const code = q.get("code");
      const error = q.get("error") ?? new URLSearchParams(location.hash.slice(1)).get("error");
      if (code) {
        const to = await finishKakao(code);
        // 카드를 만들면서 이름, 포지션, 레벨을 다 적으므로 먼저 묻지 않는다.
        if (to.startsWith("/card/new")) return router.replace(to);
        const ask = await introNeeded().catch((e: unknown) => {
          console.error("온보딩 확인 실패:", e);
          return false;
        });
        return router.replace(ask ? `/start?next=${encodeURIComponent(to)}` : to);
      }
      if (error) {
        console.error("카카오 로그인 실패:", error, q.get("error_description"));
        setNext(savedNext());
        return setView(error === "access_denied" ? "canceled" : "failed");
      }
      const to = safeNext(q.get("next"));
      setNext(to);
      const login = await loadLogin();
      if (login.on) return router.replace(to);
      setView(login.ready ? "start" : "off");
    };
    run().catch((e: unknown) => {
      console.error("로그인 실패:", e);
      setView("failed");
    });
  }, [router]);

  // 카카오 화면에서 뒤로 돌아오면 버튼을 다시 누를 수 있게
  useEffect(() => {
    const again = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    addEventListener("pageshow", again);
    return () => removeEventListener("pageshow", again);
  }, []);

  const go = async () => {
    setBusy(true);
    try {
      await startKakao(next);
    } catch (e) {
      console.error("카카오 로그인 시작 실패:", e);
      setBusy(false);
      setView("failed");
    }
  };

  const away = needsLogin(next) ? "/" : next;
  if (view === "wait") return <StepPage back="/"><Loading /></StepPage>;
  if (view !== "start")
    return (
      <StepPage back={() => router.replace(away)}>
        <Notice
          title={{ off: "아직 로그인을 준비하고 있어요", canceled: "로그인을 취소했어요", failed: "로그인하지 못했어요" }[view]}
          text={view === "off" ? "로그인 없이도 매치를 신청할 수 있어요" : "이 브라우저에 있던 기록은 그대로예요"}
        >
          {view !== "off" && (
            <a href={loginUrl(next)} className={ctaGray}>
              다시 하기
            </a>
          )}
          <Link href="/" className={ctaGray}>
            매치 보기
          </Link>
        </Notice>
      </StepPage>
    );
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-white px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <Link
        href={away}
        aria-label="닫기"
        className="-ml-2.5 flex h-11 w-11 items-center justify-center"
        onNavigate={(e) => {
          e.preventDefault();
          closeTo(router, away);
        }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </Link>
      <h1 className="mt-10 text-center text-[52px] leading-none font-extrabold tracking-[-2.2px]">
        <span aria-hidden>
          tap<span className="text-brand">in</span>
        </span>
        <span className="sr-only">탭인 로그인</span>
      </h1>
      <p className="mt-5 text-center text-[17px] font-medium text-t2">{next.startsWith("/card/new") ? "로그인하고 내 농구 카드를 만들어요" : "한 자리로 시작해, 한 시즌이 돼요"}</p>
      <div className="mt-12">
        <KakaoButton onClick={() => !busy && go()}>{busy ? "카카오로 가는 중…" : "카카오로 시작하기"}</KakaoButton>
        <p className={`mt-3 text-center ${sub}`}>지금까지의 기록도 함께 옮겨 드려요</p>
        <Link href="/" className="mx-auto mt-5 flex h-11 w-fit items-center px-3 text-[16px] font-semibold text-t2">
          로그인 없이 둘러보기
        </Link>
      </div>
      <nav aria-label="약관" className="mt-auto flex justify-center gap-4 pt-10 whitespace-nowrap min-[360px]:gap-7 text-[14px] font-medium text-[#6B7684]">
        {[
          ["/terms", "이용약관"],
          ["/privacy", "개인정보 처리방침"],
          ["/faq", "자주 묻는 질문"],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="flex h-11 items-center">
            {label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
