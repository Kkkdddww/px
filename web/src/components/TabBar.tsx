import Link from "next/link";

export type Tab = "match" | "me";

/** 팀 탭은 기능을 만들 때 넣는다. 농구인 지도는 MY에서 들어간다. 야외 코트 지도는 메뉴에 넣지 않는다. */
export const TABS: { key: Tab; href: string; label: string; icon: React.ReactNode }[] = [
  {
    key: "match",
    href: "/",
    label: "픽업",
    icon: (
      <>
        <circle cx="12" cy="12" r="8.500" />
        <path d="M12 3.500v17M3.500 12h17M6 6c3.300 3.300 3.300 8.700 0 12M18 6c-3.300 3.300-3.300 8.700 0 12" />
      </>
    ),
  },
  { key: "me", href: "/profile", label: "MY", icon: <path d="M12 12.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9ZM4 21c.6-3.700 3.900-5.500 8-5.500s7.400 1.800 8 5.500" /> },
];

export function TabBar({ active }: { active: Tab }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[480px] items-start justify-around border-t border-line bg-white pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
      {TABS.map((t) => {
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 text-[12px] ${on ? "font-bold text-t1" : "font-medium text-[#6B7684]"}`}
          >
            <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.3 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {t.icon}
            </svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function TapIcon({ color = "#fff", size = 26 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 11V5.5a1.5 1.5 0 013 0V11" />
      <path d="M12 10.5V9a1.5 1.5 0 013 0v2" />
      <path d="M15 10.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1a6 6 0 01-4.6-2.2L4 15.500a1.6 1.6 0 012.4-2L9 15" />
    </svg>
  );
}
