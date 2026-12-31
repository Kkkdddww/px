"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cameFromInside } from "@/lib/back";
import { Logo } from "./MapToggle";
import { TabBar, TABS, type Tab } from "./TabBar";

export const cta =
  "flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-[17px] font-bold text-t1 active:bg-brand-press disabled:opacity-50";
export const ctaGray = "flex h-14 w-full items-center justify-center rounded-2xl bg-fill text-[17px] font-bold text-t2 disabled:opacity-50";
export const field = "mt-2 h-14 w-full rounded-2xl bg-fill px-4 text-[17px] font-semibold outline-brand placeholder:text-t4";
export const sub = "text-[15px] font-medium text-[#6B7684]";

/** 어떤 사진이든 탭인의 흑백 사진으로 만든다. 바탕이 먹색(bg-t1)인 칸에 넣는다. */
export const inkPhoto = "object-cover mix-blend-screen grayscale brightness-105 contrast-[1.18]";
/** 농구장 사진. 없으면 코트 선만 있는 회색 칸. ink면 흑백으로 맞춘다. */
export function VenuePhoto({ url, ink = false, className = "" }: { url?: string | null; ink?: boolean; className?: string }) {
  return (
    <div className={`relative isolate shrink-0 overflow-hidden ${ink && url ? "bg-t1" : "bg-[#E9ECEF]"} ${className}`}>
      {url ? (
        <Image src={url} alt="" fill unoptimized className={ink ? inkPhoto : "object-cover"} />
      ) : (
        <svg viewBox="60 6 180 180" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none" stroke="#fff" strokeWidth="3" aria-hidden>
          <path d="M2 232V2h296v230M106 2v96h88V2M106 98a44 44 0 0 0 88 0M26 2v52a124 124 0 0 0 248 0V2M134 18h32" />
          <circle cx="150" cy="28" r="8" />
        </svg>
      )}
    </div>
  );
}

/** 목록 한 줄: 글자는 왼쪽, 사진은 오른쪽. 사진 정보가 없는 줄(photo 생략)에는 화살표를 둔다. */
export function ListRow({ href, title, badge, hot, name, strong, text, photo, dim }: { href: string; title: string; badge?: string; hot?: boolean; name: string; strong?: string; text?: string; photo?: string | null; dim?: boolean }) {
  return (
    <Link href={href} className={`flex items-center gap-3.5 py-2.5 ${dim ? "opacity-50" : ""}`}>
      <span className="min-w-0 flex-1">
        <span className={`flex flex-wrap items-baseline gap-x-2 text-[18px] leading-snug font-bold tracking-[-0.4px] ${hot ? "text-[#B4531D]" : ""}`}>
          {title}
          {badge && <span className="text-[15px] font-semibold tracking-normal">{badge}</span>}
        </span>
        <span className="block text-[17px] leading-snug font-semibold">{name}</span>
        {(strong || text) && (
          <span className="mt-0.5 flex flex-wrap gap-x-2 text-[15px] font-medium text-[#6B7684]">
            {strong && <span className="font-semibold text-t2">{strong}</span>}
            {text}
          </span>
        )}
      </span>
      {photo === undefined ? <Arrow /> : <VenuePhoto url={photo} className="h-[78px] w-[78px] rounded-[10px]" />}
    </Link>
  );
}

export const Arrow = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B95A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
    <path d="M9 5l7 7-7 7" />
  </svg>
);

/** 화면 맨 위에 꽉 차는 사진과 큰 글자. 넓은 화면에서는 모서리가 둥근 사진이 된다. */
export function PhotoTop({ image, eyebrow, title, text, top, className = "h-[300px]" }: { image: StaticImageData; eyebrow?: string; title: React.ReactNode; text?: string; top?: React.ReactNode; className?: string }) {
  return (
    <div className={`relative -mx-5 overflow-hidden text-white md:mx-0 md:rounded-[14px] ${className}`}>
      <Image src={image} alt="" fill preload placeholder="blur" sizes="(min-width: 768px) 720px, 100vw" className="object-cover object-[50%_30%]" />
      <span className="absolute inset-0 bg-linear-to-b from-black/45 via-transparent via-35% to-black/80" />
      {top && <div className="absolute inset-x-5 top-[max(10px,env(safe-area-inset-top))] flex items-center gap-5 text-[16px] font-semibold">{top}</div>}
      <div className="absolute inset-x-5 bottom-5">
        {eyebrow && <p className="text-[15px] font-semibold">{eyebrow}</p>}
        <h1 className="mt-0.5 text-[28px] leading-[1.28] font-bold tracking-[-1px]">{title}</h1>
        {text && <p className="mt-1.5 text-[15px] font-semibold">{text}</p>}
      </div>
    </div>
  );
}

export function Rows({ children }: { children: React.ReactNode }) {
  return <dl>{children}</dl>;
}
export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-6 py-1.5 text-[17px]">
      <dt className="shrink-0 font-medium text-t2">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}

const backBox = "-ml-2.5 inline-flex h-11 w-11 items-center justify-center";
const BackIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M15 4l-8 8 8 8" />
  </svg>
);
/** 들어온 화면으로 돌아간다. 링크로 바로 들어왔다면 href로 간다. up이면 늘 href로 간다. */
export function BackLink({ href, label = "뒤로", up = false }: { href: string; label?: string; up?: boolean }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      aria-label={label}
      className={backBox}
      onNavigate={(e) => {
        if (up || !cameFromInside()) return;
        e.preventDefault();
        router.back();
      }}
    >
      <BackIcon />
    </Link>
  );
}

/** 뒤로 가기, 내용, 아래에 붙는 버튼이 있는 한 화면 */
/** fill: 지도처럼 남은 높이를 다 쓰는 화면. 스크롤하지 않는다. */
export function StepPage({ back, action, foot, fill = false, children }: { back: string | (() => void); action?: React.ReactNode; foot?: React.ReactNode; fill?: boolean; children: React.ReactNode }) {
  return (
    <main className={`mx-auto flex max-w-[560px] flex-col bg-white px-5 pt-[max(8px,env(safe-area-inset-top))] ${fill ? "h-dvh min-h-[520px]" : "min-h-dvh"}`}>
      <div className="flex items-center justify-between">
        {typeof back === "string" ? (
          <BackLink href={back} />
        ) : (
          <button type="button" aria-label="뒤로" onClick={back} className={backBox}>
            <BackIcon />
          </button>
        )}
        {action}
      </div>
      <div className={fill ? "flex min-h-0 flex-1 flex-col pt-3" : "flex-1 pt-3 pb-8"}>{children}</div>
      {foot && <div className="sticky bottom-0 -mx-5 bg-white px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">{foot}</div>}
    </main>
  );
}

/** 넓은 화면의 위쪽 메뉴. 휴대폰에서는 아래의 TabBar가 대신한다. */
export const TopMenu = ({ active }: { active: Tab }) => (
  <nav className="-mr-2 hidden gap-3 text-[16px] font-bold md:flex">
    {TABS.map((t) => (
      <Link key={t.key} href={t.href} aria-current={active === t.key ? "page" : undefined} className={`p-2 ${active === t.key ? "" : "text-[#6B7684]"}`}>
        {t.label}
      </Link>
    ))}
  </nav>
);

/** 로고와 메뉴가 있는 화면. 넓은 화면에서는 메뉴가 위에 있다. 탭에서 한 번 더 들어온 화면은 back을 주면 로고 자리에 뒤로 가기가 나온다. */
export function TabPage({ active, title, back, action, bleed = false, children }: { active: Tab; title?: string; back?: string; bleed?: boolean; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className={`min-h-dvh bg-white pb-28 ${bleed ? "md:pt-4" : "pt-[max(16px,env(safe-area-inset-top))]"}`}>
      <div className="mx-auto max-w-[760px] px-5">
      {title && <h1 className="sr-only">{title}</h1>}
      <header className={`h-11 items-center justify-between ${bleed ? "mb-3 hidden md:flex" : "flex"}`}>
        {back ? <BackLink href={back} /> : <Logo />}
        <TopMenu active={active} />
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

/** 고르는 줄. 고르면 주황 글자와 체크 표시가 된다 */
export function Option({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button type="button" aria-pressed={on} onClick={onClick} className={`flex min-h-[54px] w-full items-center justify-between gap-4 py-2 text-left text-[19px] ${on ? "font-bold text-[#B4531D]" : "font-semibold"}`}>
        {children}
        {on && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F08A4B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
            <path d="M5 12.500l4.500 4.500L19 7.500" />
          </svg>
        )}
      </button>
    </li>
  );
}

export function Loading() {
  return <p className="mt-24 text-center text-[15px] font-semibold text-[#6B7684]">불러오는 중…</p>;
}
export function Notice({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mt-24 text-center">
      <p className="text-[22px] font-extrabold tracking-[-0.5px]">{title}</p>
      {text && <p className="mt-2 text-[16px] font-medium text-balance text-t2">{text}</p>}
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
    <p role="status" className="pointer-events-none fixed inset-x-4 top-[max(12px,env(safe-area-inset-top))] z-[60] mx-auto max-w-[448px] rounded-2xl bg-t1/95 px-4 py-3.5 text-[15px] font-semibold text-white">
      {message}
    </p>
  );
  return { toast, say: setMessage, copy };
}
