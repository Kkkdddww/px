import Link from "next/link";

export type Tab = "match" | "court" | "me";

/** 팀 탭은 기능을 만들 때 넣는다. */
export const TABS: { key: Tab; href: string; label: string; icon: React.ReactNode }[] = [
  {
    key: "match",
    href: "/",
    label: "매치",
    icon: (
      <>
        <circle cx="12" cy="12" r="8.500" />
        <path d="M12 3.500v17M3.500 12h17M6 6c3.300 3.300 3.300 8.700 0 12M18 6c-3.300 3.300-3.300 8.700 0 12" />
      </>
    ),
  },
  {
    key: "court",
    href: "/courts",
    label: "코트",
    icon: (
      <>
        <path d="M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11z" />
        <circle cx="12" cy="10" r="2.300" />
      </>
    ),
  },
  { key: "me", href: "/profile", label: "시즌", icon: <path d="M5 20V5.500A2.500 2.500 0 0 1 7.500 3H19v14H7.500A2.500 2.500 0 0 0 5 19.500 2 2 0 0 0 7 21h12" /> },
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
