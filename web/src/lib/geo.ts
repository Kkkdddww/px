export interface Position {
  lat: number;
  lng: number;
  /** 오차 범위 (m) */
  accuracy: number;
}

export type GeoError = "denied" | "unavailable" | "timeout" | "unsupported";

/**
 * 탭인할 때 한 번만 위치를 받는다. 좌표는 서버 tapin()으로 보내 거리만 판정하고 저장하지 않는다.
 * HTTPS(또는 localhost)에서만 동작한다.
 */
export function getPosition(timeoutMs = 10_000): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return reject("unsupported" satisfies GeoError);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) =>
        reject((e.code === e.PERMISSION_DENIED ? "denied" : e.code === e.TIMEOUT ? "timeout" : "unavailable") satisfies GeoError),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30_000 },
    );
  });
}

/** 두 지점 사이 거리 (m). 화면 표시용. 탭인 판정은 서버가 한다. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
