import type { Facility } from "@/lib/match";

export type IconName = Facility | "level" | "people" | "ball" | "clock" | "team" | "check" | "court" | "share";

const car = <path d="M4 16.500v-4l2-5.500a2 2 0 0 1 1.900-1.300h8.200A2 2 0 0 1 18 7l2 5.500v4zM4 12.500h16M5.500 16.500v2M18.500 16.500v2M7.300 14.500h.1M16.700 14.500h.1" />;
const ICONS: Record<IconName, React.ReactNode> = {
  level: <path d="M5 20v-5M12 20V10M19 20V4" />,
  people: <path d="M12 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM5 20c0-3.500 3-6 7-6s7 2.500 7 6" />,
  team: <path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 2.500-5 6-5s6 2 6 5M15.500 5.300a3 3 0 0 1 0 5.400M17.500 14.300c2.200.6 3.500 2.300 3.500 4.700" />,
  ball: <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM3 12h18M12 3v18M5.700 5.700q4.800 6.300 0 12.600M18.300 5.700q-4.800 6.300 0 12.600" />,
  clock: <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3.500 2" />,
  check: <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8 12.300l2.800 2.700L16 9.500" />,
  court: <path d="M3 5.500h18v13H3zM12 5.500v13M14.500 12a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM3 9h3v6H3M21 9h-3v6h3" />,
  share: <path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v7h14v-7" />,
  parking_free: car,
  parking_paid: car,
  no_parking: <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM5.700 5.700l12.600 12.600M10 16v-4M10 8.500h2.500a2.200 2.200 0 0 1 1.500 3.800" />,
  shower: <path d="M5 20V7a3 3 0 0 1 6 0M8 10h6M9 13.500v.1M12 13.500v.1M9 17v.1M12 17v.1M15 13.500v.1M15 17v.1" />,
  toilet: <path d="M6 4h4v8H6zM6 12h13c0 3-2.300 5-5 5v3H8v-4c-1.300-.8-2-2.300-2-4z" />,
  changing: <path d="M9 4l-6 3.500 2 3.500 2-1v10h10V10l2 1 2-3.500L15 4c-.5 1.500-1.600 2.300-3 2.300S9.500 5.500 9 4z" />,
  locker: <path d="M5 3.500h14v17H5zM12 3.500v17M9 11v2M15 11v2M7.500 7h2M14.500 7h2" />,
  water: <path d="M12 3.500c3.500 4 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-6 5.500-10z" />,
  drinks: <path d="M6 8h12l-1.300 12.500H7.300zM5 8h14M12 8l1-4.500h3M6.500 12.500h11" />,
  shoes: <path d="M4 6v12h16v-2.500c0-1.800-1.500-2.500-3.500-3L13 11 10.500 6H8.500L7 8zM4 15h16M11.500 11.500l1.800-1.300" />,
  cooling: <path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500" />,
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

/** 줄 끝에 붙는 작은 화살표 */
export const Go = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8B95A1" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
    <path d="M9 5l7 7-7 7" />
  </svg>
);
