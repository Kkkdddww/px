"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Logo } from "./MapToggle";
import { TabBar } from "./TabBar";

export const cta =
  "flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press disabled:opacity-50";
export const ctaGray = "flex h-14 w-full items-center justify-center rounded-2xl bg-fill text-[17px] font-bold text-t2 disabled:opacity-50";
export const field = "mt-2 h-14 w-full rounded-2xl bg-fill px-4 text-[17px] font-semibold outline-brand placeholder:text-t4";
export const sub = "text-[15px] font-medium text-[#6B7684]";

/** 농구장 사진. 없으면 회색 칸 */
export function VenuePhoto({ url, className = "", icon = 26 }: { url?: string | null; className?: string; icon?: number }) {
  return (
    <div className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-fill text-[#C4CAD1] ${className}`}>
      {url ? (
        <Image src={url} alt="" fill unoptimized className="object-cover" />
      ) : (
        <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="4.5" width="18" height="15" rx="3" />
          <circle cx="8.5" cy="9.5" r="1.6" fill="currentColor" stroke="none" />
          <path d="M4 17l5-4.500 3.500 3 3.500-4 4.500 5" />
        </svg>
      )}
    </div>
  );
}

export function Rows({ children }: { children: React.ReactNode }) {
  return <dl className="divide-y divide-line border-y border-line">{children}</dl>;
}
export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[49px] items-center justify-between gap-6 py-2.5 text-[16px]">
      <dt className="shrink-0 font-medium text-[#6B7684]">{label}</dt>
      <dd className="text-right font-bold">{children}</dd>
    </div>
  );
}

export function BackLink({ href, label = "뒤로" }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="-ml-2.5 inline-flex h-11 w-11 items-center justify-center">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 4l-8 8 8 8" />
      </svg>
    </Link>
  );
}

/** 뒤로 가기, 내용, 아래에 붙는 버튼이 있는 한 화면 */
export function StepPage({ back, foot, children }: { back: string; foot?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col bg-white px-5 pt-[max(8px,env(safe-area-inset-top))]">
      <div>
        <BackLink href={back} />
      </div>
      <div className="flex-1 pt-3 pb-8">{children}</div>
      {foot && <div className="sticky bottom-0 -mx-5 bg-white px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">{foot}</div>}
    </main>
  );
}

/** 로고와 메뉴가 있는 화면. 넓은 화면에서는 메뉴가 위에 있다. */
export function TabPage({ active, title, action, gray = false, children }: { active: "match" | "me"; title: string; gray?: boolean; action?: React.ReactNode; children: React.ReactNode }) {
  const nav = (href: string, label: string, on: boolean) => (
    <Link href={href} aria-current={on ? "page" : undefined} className={`p-2 ${on ? "" : "text-[#6B7684]"}`}>
      {label}
    </Link>
  );
  return (
    <main className={`min-h-dvh pt-[max(16px,env(safe-area-inset-top))] pb-28 ${gray ? "bg-bg" : "bg-white"}`}>
      <div className="mx-auto max-w-[760px] px-5">
      <h1 className="sr-only">{title}</h1>
      <header className="flex h-11 items-center justify-between">
        <Logo />
        <nav className="-mr-2 hidden gap-3 text-[16px] font-bold md:flex">
          {nav("/match", "매치", active === "match")}
          {nav("/map", "지도", false)}
          {nav("/profile", "프로필", active === "me")}
        </nav>
        <div className="md:hidden">{action}</div>
      </header>
      {children}
      </div>
      <div className="md:hidden">
        <TabBar active={active} />
      </div>
    </main>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`h-11 rounded-full border px-4 text-[15px] font-bold ${on ? "border-brand bg-brand-tint text-[#B4531D]" : "border-line bg-white text-t2"}`}
    >
      {children}
    </button>
  );
}

export function Loading() {
  return <p className="mt-24 text-center text-[15px] font-semibold text-[#6B7684]">불러오는 중…</p>;
}
export function Notice({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mt-24 text-center">
      <p className="text-[22px] font-extrabold tracking-[-0.5px]">{title}</p>
      {text && <p className="mt-2 text-[16px] font-medium text-t2">{text}</p>}
      {children && <div className="mx-auto mt-7 grid max-w-[280px] gap-2.5">{children}</div>}
    </div>
  );
}
export function Failed() {
  return (
    <Notice title="불러오지 못했어요">
      <button type="button" onClick={() => location.reload()} className={ctaGray}>
        다시 불러오기
      </button>
    </Notice>
  );
}

/** 아래에 잠깐 뜨는 알림 */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(t);
  }, [message]);
  const copy = useCallback(async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(done);
    } catch {
      setMessage("복사하지 못했어요. 길게 눌러서 복사해 주세요.");
    }
  }, []);
  const toast = message && (
    <p role="status" className="fixed inset-x-4 top-[max(12px,env(safe-area-inset-top))] z-[60] mx-auto max-w-[448px] rounded-2xl bg-t1/95 px-4 py-3.5 text-[15px] font-semibold text-white">
      {message}
    </p>
  );
  return { toast, say: setMessage, copy };
}
