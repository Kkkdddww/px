"use client";

import { useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Pin } from "./Pin";
import type { CourtStatus } from "@/lib/status";

export interface MapCourt {
  id: string;
  lat: number;
  lng: number;
  status: CourtStatus;
  planBadge: string | null;
}

interface Props {
  courts: MapCourt[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;

export function CourtMap(props: Props) {
  return KAKAO_KEY ? <KakaoMap {...props} appKey={KAKAO_KEY} /> : <FallbackMap {...props} />;
}

/* ---------------- 카카오맵 ---------------- */

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    kakao?: any;
  }
}

let sdkPromise: Promise<any> | null = null;
export function loadKakao(appKey: string): Promise<any> {
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${appKey}&autoload=false`;
    s.async = true;
    s.onload = () => window.kakao.maps.load(() => resolve(window.kakao));
    s.onerror = () => reject(new Error("카카오맵을 불러오지 못했어요"));
    document.head.appendChild(s);
  });
  return sdkPromise;
}

function KakaoMap({ courts, selectedId, onSelect, appKey }: Props & { appKey: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const overlays = useRef<{ overlay: any; root: Root }[]>([]);
  const [error, setError] = useState<string | null>(null);
  // SDK가 코트 데이터보다 늦게 올 수 있어서, 지도가 준비되면 핀을 다시 그린다.
  const [ready, setReady] = useState(false);
  const fitted = useRef(false);

  useEffect(() => {
    let cancelled = false;
    loadKakao(appKey)
      .then((kakao) => {
        if (cancelled || !el.current || map.current) return;
        const first = courts[0];
        map.current = new kakao.maps.Map(el.current, {
          center: new kakao.maps.LatLng(first?.lat ?? 37.5966, first?.lng ?? 127.0552),
          level: 4,
        });
        setReady(true);
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
    };
    // 지도는 한 번만 만든다. 핀은 아래 effect에서 갱신.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appKey]);

  useEffect(() => {
    const kakao = window.kakao;
    if (!ready || !kakao || !map.current) return;
    // 처음 한 번은 코트가 모두 보이게 맞춘다.
    if (!fitted.current && courts.length > 0) {
      fitted.current = true;
      if (courts.length === 1) map.current.setCenter(new kakao.maps.LatLng(courts[0].lat, courts[0].lng));
      else {
        const bounds = new kakao.maps.LatLngBounds();
        courts.forEach((c) => bounds.extend(new kakao.maps.LatLng(c.lat, c.lng)));
        map.current.setBounds(bounds, 140, 40, 260, 40);
      }
    }
    overlays.current.forEach(({ overlay, root }) => {
      overlay.setMap(null);
      queueMicrotask(() => root.unmount());
    });
    overlays.current = courts.map((c) => {
      const node = document.createElement("button");
      node.type = "button";
      node.onclick = () => onSelect(c.id);
      const root = createRoot(node);
      root.render(<Pin status={c.status} planBadge={c.planBadge} selected={c.id === selectedId} />);
      const overlay = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(c.lat, c.lng),
        content: node,
        yAnchor: 0.5,
        zIndex: c.id === selectedId ? 10 : 1,
      });
      overlay.setMap(map.current);
      return { overlay, root };
    });
  }, [ready, courts, selectedId, onSelect]);

  // 고른 코트로 지도를 옮긴다 (바텀시트에 가리지 않게 위쪽에 오도록).
  useEffect(() => {
    const kakao = window.kakao;
    const c = courts.find((x) => x.id === selectedId);
    if (!ready || !kakao || !map.current || !c) return;
    const proj = map.current.getProjection();
    const pt = proj.containerPointFromCoords(new kakao.maps.LatLng(c.lat, c.lng));
    const box = el.current?.getBoundingClientRect();
    if (!box) return;
    // 핀이 화면 위쪽 1/4 지점에 오게 중심을 아래로 민다.
    const target = new kakao.maps.Point(pt.x, pt.y + box.height * 0.25);
    map.current.panTo(proj.coordsFromContainerPoint(target));
    // 코트 목록이 바뀔 때마다 움직이지 않게 selectedId만 본다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, selectedId]);

  if (error) return <FallbackMap courts={courts} selectedId={selectedId} onSelect={onSelect} note={error} />;
  return <div ref={el} className="absolute inset-0" />;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ---------------- 키가 없을 때 간이 지도 ---------------- */

function FallbackMap({ courts, selectedId, onSelect, note }: Props & { note?: string }) {
  const lats = courts.map((c) => c.lat);
  const lngs = courts.map((c) => c.lng);
  const [minLat, maxLat] = [Math.min(...lats), Math.max(...lats)];
  const [minLng, maxLng] = [Math.min(...lngs), Math.max(...lngs)];
  const pos = (c: MapCourt) => ({
    left: `${12 + ((c.lng - minLng) / (maxLng - minLng || 1)) * 76}%`,
    top: `${26 + (1 - (c.lat - minLat) / (maxLat - minLat || 1)) * 40}%`,
  });

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#EEF0F2]">
      <svg className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <pattern id="blocks" width="120" height="120" patternUnits="userSpaceOnUse">
            <rect width="120" height="120" fill="#EEF0F2" />
            <rect x="14" y="14" width="92" height="92" rx="10" fill="#E3E6E9" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#blocks)" />
        <ellipse cx="40%" cy="45%" rx="22%" ry="9%" fill="#DDEFE2" />
      </svg>
      {courts.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onSelect(c.id)}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ ...pos(c), zIndex: c.id === selectedId ? 10 : 1 }}
          aria-label="코트 선택"
        >
          <Pin status={c.status} planBadge={c.planBadge} selected={c.id === selectedId} />
        </button>
      ))}
      <p className="absolute top-[calc(max(12px,env(safe-area-inset-top))+148px)] left-4 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-semibold text-t3">
        {note ?? "간이 지도 · 카카오맵 키를 넣으면 실제 지도로 바뀌어요"}
      </p>
    </div>
  );
}
