import Link from "next/link";

type Tab = "map" | "tapin" | "me";

export function TabBar({ active }: { active: Tab }) {
  const color = (t: Tab) => (active === t ? "text-t1" : "text-t4");
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[480px] items-start justify-around border-t border-line bg-white pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
      <Link href="/" className={`flex w-20 flex-col items-center gap-1 text-[11px] font-semibold ${color("map")}`}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" fill="currentColor" />
        </svg>
        지도
      </Link>
      <Link href="/tapin" className="-mt-7 flex w-20 flex-col items-center gap-1 text-[11px] font-bold text-brand-deep">
        <span className="flex h-[60px] w-[60px] items-center justify-center rounded-full border-4 border-white bg-brand shadow-[0_6px_16px_rgba(240,138,75,.4)]">
          <TapIcon />
        </span>
        탭인
      </Link>
      <Link href="/me" className={`flex w-20 flex-col items-center gap-1 text-[11px] font-semibold ${color("me")}`}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor" />
          <rect x="8" y="12" width="2.4" height="5" rx="1" fill="#fff" />
          <rect x="11.8" y="9" width="2.4" height="8" rx="1" fill="#fff" />
        </svg>
        내 기록
      </Link>
    </nav>
  );
}

export function TapIcon({ color = "#fff", size = 26 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 11V5.5a1.5 1.5 0 013 0V11" />
      <path d="M12 10.5V9a1.5 1.5 0 013 0v2" />
      <path d="M15 10.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1a6 6 0 01-4.6-2.2L4 15.5a1.6 1.6 0 012.4-2L9 15" />
    </svg>
  );
}
