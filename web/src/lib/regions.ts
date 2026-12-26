import { REGIONS } from "./regions.data";

export { REGIONS };

export interface Region {
  sido: string;
  sigungu: string;
  lat: number;
  lng: number;
}
export const SIDO = Object.keys(REGIONS);
export const ALL_REGIONS: Region[] = Object.entries(REGIONS).flatMap(([sido, list]) =>
  list.map(([sigungu, lat, lng]) => ({ sido, sigungu, lat, lng })),
);
export const regionKey = (sido: string, sigungu: string) => `${sido} ${sigungu}`;
export const isRegion = (sido: string, sigungu: string) => !!REGIONS[sido]?.some(([n]) => n === sigungu);

/** 시도 대표 위치: 시군구 좌표의 평균 */
export const SIDO_CENTER: Record<string, { lat: number; lng: number }> = Object.fromEntries(
  Object.entries(REGIONS).map(([sido, list]) => [
    sido,
    { lat: list.reduce((a, r) => a + r[1], 0) / list.length, lng: list.reduce((a, r) => a + r[2], 0) / list.length },
  ]),
);
// 경기는 평균을 내면 서울과 겹친다. 전국 지도에서 떨어져 보이게 남동쪽으로 옮긴다.
SIDO_CENTER["경기"] = { lat: 37.2, lng: 127.45 };

/** 지도 한가운데가 어느 동네인지 (중심점이 가장 가까운 시군구) */
export function nearestRegion(lat: number, lng: number): Region {
  const d = (r: Region) => (r.lat - lat) ** 2 + ((r.lng - lng) * 0.8) ** 2;
  return ALL_REGIONS.reduce((a, b) => (d(b) < d(a) ? b : a));
}
