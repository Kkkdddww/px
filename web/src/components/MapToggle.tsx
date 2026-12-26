import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" aria-label="탭인 첫 화면" className={`text-[22px] font-extrabold tracking-[-0.6px] ${light ? "text-white" : ""}`}>
      tap<span className={light ? "" : "text-brand"}>in</span>
    </Link>
  );
}

/** 지도 위 스위치: 농구인 ↔ 코트 */
export function MapToggle({ active }: { active: "people" | "courts" }) {
  const item = (key: typeof active, href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`flex h-9 w-[76px] items-center justify-center rounded-full text-[15px] font-bold ${active === key ? "bg-t1 text-white" : "text-[#6B7684]"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="지도 종류" className="flex rounded-full bg-white p-1 shadow-[0_2px_10px_rgba(0,0,0,.1)]">
      {item("people", "/map", "농구인")}
      {item("courts", "/courts", "코트")}
    </nav>
  );
}
