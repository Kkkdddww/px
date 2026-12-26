"use client";

import { useEffect, useRef, useState } from "react";
import { nearestRegion, SIDO_CENTER } from "@/lib/regions";
import { KAKAO_KEY, loadKakao } from "./CourtMap";

export interface Spot {
  id: string;
  sido: string;
  label: string;
  lat: number;
  lng: number;
  count: number;
}

interface Props {
  regions: Spot[];
  sidos: Spot[];
  sido: string;
  /** 내 카드의 동네. 있으면 여기서 시작한다. */
  start: { sido: string; sigungu: string } | null;
  selected: string | null;
  onPick: (spot: Spot) => void;
  /** 지금 보는 시도, 전국이 보일 만큼 멀리 봤는지 */
  onView: (sido: string, wide: boolean) => void;
}

/** 이 축척부터는 동네 원이 겹쳐서 시도별로 묶는다. */
const WIDE_LEVEL = 10;
const size = (count: number) => (count === 0 ? 34 : Math.min(84, 44 + Math.sqrt(count) * 4.6));

export function PeopleMap(props: Props) {
  return KAKAO_KEY ? <KakaoPeople {...props} appKey={KAKAO_KEY} /> : <FallbackPeople {...props} />;
}

/* ---------------- 카카오맵 ---------------- */

/** 지도 위 동그라미. 수백 개라서 React 없이 만든다. */
function spotNode(spot: Spot, selected: boolean, onClick: () => void): HTMLElement {
  const node = document.createElement("button");
  node.type = "button";
  node.className = "flex flex-col items-center";
  node.setAttribute("aria-label", `${spot.label} ${spot.count}명`);
  const circle = document.createElement("span");
  const px = `${size(spot.count)}px`;
  circle.className = circleClass(spot.count, selected);
  Object.assign(circle.style, { width: px, height: px, fontSize: `${size(spot.count) * 0.38}px` });
  circle.textContent = spot.count ? String(spot.count) : "+";
  const label = document.createElement("span");
  label.className = LABEL_CLASS;
  label.textContent = spot.label;
  node.append(circle, label);
  node.onclick = onClick;
  return node;
}
const circleClass = (count: number, selected: boolean) =>
  `flex items-center justify-center rounded-full font-extrabold ${
    selected ? "bg-t1 text-white" : count ? "bg-brand text-t1" : "border-2 border-dashed border-t4 bg-white text-t1"
  }`;
const LABEL_CLASS = "mt-0.5 rounded-md bg-white/75 px-1 text-[13px] leading-[18px] font-bold whitespace-nowrap text-t1";

/* eslint-disable @typescript-eslint/no-explicit-any */
function KakaoPeople(props: Props & { appKey: string }) {
  const { regions, sidos, start, selected, onPick, onView, appKey } = props;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const overlays = useRef<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<{ wide: boolean; box: [number, number, number, number] } | null>(null);
  const report = useRef(onView);
  useEffect(() => {
    report.current = onView;
  }, [onView]);

  useEffect(() => {
    let cancelled = false;
    loadKakao(appKey)
      .then((kakao) => {
        if (cancelled || !el.current || map.current) return;
        const at = start ? regions.find((r) => r.sido === start.sido && r.label === start.sigungu) : null;
        const c = at ?? SIDO_CENTER["서울"];
        const m = new kakao.maps.Map(el.current, { center: new kakao.maps.LatLng(c.lat, c.lng), level: at ? 8 : 9, maxLevel: 13 });
        map.current = m;
        const update = () => {
          const b = m.getBounds();
          const [sw, ne] = [b.getSouthWest(), b.getNorthEast()];
          const [dLat, dLng] = [(ne.getLat() - sw.getLat()) * 0.15, (ne.getLng() - sw.getLng()) * 0.15];
          const center = m.getCenter();
          const wide = m.getLevel() >= WIDE_LEVEL;
          setView({ wide, box: [sw.getLat() - dLat, sw.getLng() - dLng, ne.getLat() + dLat, ne.getLng() + dLng] });
          report.current(nearestRegion(center.getLat(), center.getLng()).sido, wide);
        };
        kakao.maps.event.addListener(m, "idle", update);
        update();
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
    };
    // 지도는 한 번만 만든다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appKey]);

  useEffect(() => {
    const kakao = window.kakao;
    if (!view || !kakao || !map.current) return;
    const [s, w, n, e] = view.box;
    const shown = view.wide ? sidos : regions.filter((r) => r.lat > s && r.lat < n && r.lng > w && r.lng < e);
    overlays.current = shown.map((spot) => {
      const position = new kakao.maps.LatLng(spot.lat, spot.lng);
      const node = spotNode(spot, spot.id === selected, () => {
        if (!view.wide) return onPick(spot);
        map.current.setLevel(9);
        map.current.setCenter(position);
      });
      const overlay = new kakao.maps.CustomOverlay({
        position,
        content: node,
        yAnchor: 0.4,
        clickable: true,
        zIndex: spot.id === selected ? 999 : Math.min(spot.count + 1, 900),
      });
      overlay.setMap(map.current);
      return overlay;
    });
    return () => overlays.current.forEach((o) => o.setMap(null));
  }, [view, regions, sidos, selected, onPick]);

  if (error) return <FallbackPeople {...props} note={error} />;
  return <div ref={el} className="absolute inset-0 isolate" />;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ---------------- 키가 없을 때 간이 지도 ---------------- */

function FallbackPeople({ regions, sido, selected, onPick, note }: Props & { note?: string }) {
  const shown = regions.filter((r) => r.sido === sido);
  const lats = shown.map((r) => r.lat);
  const lngs = shown.map((r) => r.lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  return (
    <div className="absolute inset-0 isolate overflow-hidden bg-[#EEF1F4]">
      {shown.map((r) => (
        <button
          key={r.id}
          type="button"
          aria-label={`${r.label} ${r.count}명`}
          onClick={() => onPick(r)}
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
          style={{
            left: `${11 + ((r.lng - minLng) / (maxLng - minLng || 1)) * 78}%`,
            top: `${20 + (1 - (r.lat - minLat) / (maxLat - minLat || 1)) * 44}%`,
            zIndex: r.count + 1,
          }}
        >
          <span
            className={circleClass(r.count, r.id === selected)}
            style={{ width: size(r.count) * 0.8, height: size(r.count) * 0.8, fontSize: size(r.count) * 0.32 }}
          >
            {r.count || "+"}
          </span>
          <span className={LABEL_CLASS}>{r.label}</span>
        </button>
      ))}
      {note && (
        <p className="absolute top-[calc(max(12px,env(safe-area-inset-top))+60px)] left-4 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-semibold text-t2">
          {note}
        </p>
      )}
    </div>
  );
}
