import Link from "next/link";

type Tab = "home" | "match" | "map" | "me";

export function TabBar({ active }: { active: Tab }) {
  const item = (tab: Tab, href: string, label: string, icon: React.ReactNode) => (
    <Link
      href={href}
      aria-current={active === tab ? "page" : undefined}
      className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-semibold ${active === tab ? "text-t1" : "text-t3"}`}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        {icon}
      </svg>
      {label}
    </Link>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[480px] items-start justify-around border-t border-line bg-white pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
      {item("home", "/", "홈", <path d="M12 3.5 3.5 10.6V20a1 1 0 0 0 1 1H10v-6h4v6h5.500a1 1 0 0 0 1-1v-9.400z" fill="currentColor" />)}
      {item(
        "match",
        "/match",
        "매치",
        <>
          <circle cx="12" cy="12" r="9.5" fill="currentColor" />
          <path d="M2.500 12h19M12 2.500v19M5.300 5.300q5 6.700 0 13.400M18.700 5.300q-5 6.700 0 13.400" fill="none" stroke="#fff" strokeWidth="1.500" />
        </>,
      )}
      {item("map", "/map", "지도", <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" fill="currentColor" />)}
      {item(
        "me",
        "/profile",
        "프로필",
        <>
          <rect x="5" y="2.500" width="14" height="19" rx="3" fill="currentColor" />
          <path d="M12 7.500l3.600 2.600-1.400 4.200H9.800L8.400 10.100z" fill="#fff" />
        </>,
      )}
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
