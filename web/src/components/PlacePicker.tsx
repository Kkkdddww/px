"use client";

import { useEffect, useRef, useState } from "react";
import { placeName } from "@/lib/early";
import { mapCamera, type MapCamera } from "@/lib/mapCamera";
import { PLACE_GROUPS, PLACES } from "@/lib/places.data";
import { sub } from "./MatchUi";

const BY_ID = new Map(PLACES.map((p) => [p.id, p]));
const float = "absolute rounded-[14px] bg-white font-bold shadow-[0_2px_10px_#191f2826]";

/**
 * 뛰러 갈 수 있는 구와 시를 지도에서 여러 곳 고른다. 위에서 큰 지역을 하나 고르면 지도가 그곳으로 움직인다.
 * 지도는 전국이 이어져 있어서 큰 지역을 넘어서도 고를 수 있다. 부모의 남은 높이를 모두 쓴다.
 * open: 앞 화면에서 고른 큰 지역. 고른 곳이 아직 없을 때 여기부터 펼친다.
 */
export function PlacePicker({ value, onChange, open, first = "먼저 지역을 하나 골라 주세요" }: { value: string[]; onChange: (ids: string[]) => void; open?: string; first?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const camera = useRef<MapCamera>(null);
  const [group, setGroup] = useState(() => BY_ID.get(value.at(-1) ?? "")?.group ?? PLACE_GROUPS.find((g) => g.id === open)?.id ?? null);
  /** 방금 고른 곳. 옆 동네를 한꺼번에 고를 때 쓴다. */
  const [last, setLast] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ value: string[]; last: string | null }[]>([]);
  const [did, setDid] = useState<{ what: string; how: string } | null>(null);
  const [edge, setEdge] = useState<"near" | "far" | null>(null);

  const change = (next: string[], nextLast: string | null, done: typeof did) => {
    setUndo([...undo, { value, last }]);
    setLast(nextLast);
    setDid(done);
    onChange(next);
  };
  const toggle = (id: string) => {
    const on = value.includes(id);
    change(on ? value.filter((v) => v !== id) : [...value, id], on ? null : id, { what: placeName(id), how: on ? "뺐어요" : "골랐어요" });
  };
  const pickGroup = (id: string) => {
    setGroup(id);
    setDid(null);
    camera.current?.show(PLACE_GROUPS.find((g) => g.id === id)!.view);
  };

  // 지도는 한 번만 만들고, 누를 때는 늘 지금 고른 것을 본다.
  const tap = useRef<(id: string) => void>(() => {});
  useEffect(() => {
    tap.current = (id) => (group ? toggle(id) : pickGroup(BY_ID.get(id)!.group));
  });
  const start = useRef(PLACE_GROUPS.find((g) => g.id === group)?.view);
  useEffect(() => {
    const cam = mapCamera(svg.current!, { start: start.current, onTap: (id) => tap.current(id), onZoom: setEdge });
    camera.current = cam;
    return cam.stop;
  }, []);
  useEffect(() => {
    const row = chips.current!;
    const chip = row.querySelector<HTMLElement>("[aria-checked=true]");
    if (chip) row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [group]);

  const near = last ? BY_ID.get(last)!.near.map((i) => PLACES[i].id).filter((id) => !value.includes(id)) : [];
  return (
    <div className="-mx-5 flex min-h-0 flex-1 flex-col">
      <p role="status" className={`min-h-[23px] px-5 ${sub}`}>
        {did ? (
          <>
            <b className="font-bold text-[#B4531D]">{did.what}</b> {did.how}
          </>
        ) : group ? (
          "톡 눌러서 골라요. 밀면 지도가 움직여요"
        ) : (
          first
        )}
      </p>
      <div
        ref={chips}
        role="radiogroup"
        aria-label="큰 지역"
        className="relative flex shrink-0 gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none]"
        onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!step) return;
          e.preventDefault();
          const i = PLACE_GROUPS.findIndex((g) => g.id === (e.target as HTMLElement).dataset.group);
          const to = PLACE_GROUPS[(i + step + PLACE_GROUPS.length) % PLACE_GROUPS.length].id;
          e.currentTarget.querySelector<HTMLElement>(`[data-group=${to}]`)?.focus();
          pickGroup(to);
        }}
      >
        {PLACE_GROUPS.map((g, i) => (
          <button
            key={g.id}
            type="button"
            role="radio"
            data-group={g.id}
            aria-checked={g.id === group}
            tabIndex={g.id === group || (!group && !i) ? 0 : -1}
            onClick={() => pickGroup(g.id)}
            className={`h-11 shrink-0 rounded-full px-4 text-[16px] font-bold whitespace-nowrap ${g.id === group ? "bg-t1 text-white" : "bg-fill"}`}
          >
            {g.name}
          </button>
        ))}
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#DFE7EE]">
        <svg
          ref={svg}
          role="group"
          aria-label="지도"
          className="absolute inset-0 h-full w-full cursor-grab touch-none select-none [-webkit-touch-callout:none]"
          onKeyDown={(e) => {
            const id = (e.target as SVGElement).dataset.id;
            if (!id || (e.key !== " " && e.key !== "Enter")) return;
            e.preventDefault();
            toggle(id);
          }}
        >
          {PLACES.map((p) => (
            <path
              key={p.id}
              data-id={p.id}
              d={p.d}
              role="checkbox"
              aria-checked={value.includes(p.id)}
              aria-label={p.id}
              tabIndex={p.group === group ? 0 : -1}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              className="fill-white stroke-[#C3CCD5] stroke-1 outline-none focus-visible:stroke-t1 focus-visible:stroke-3 aria-checked:fill-brand aria-checked:stroke-white"
            />
          ))}
          <g aria-hidden="true" textAnchor="middle" dominantBaseline="central" className="pointer-events-none fill-t1 font-bold tracking-[-0.03em]">
            {PLACES.map((p) => (
              <text key={p.id} data-place={p.id} x={p.x} y={p.y} display="none">
                {p.name}
              </text>
            ))}
            {PLACES.filter((p) => p.city).map((p) => (
              <text key={p.id} data-city={p.id} display="none">
                <tspan x={p.x} y={p.y} dy="-0.55em">{p.city}</tspan>
                <tspan x={p.x} dy="1.1em">{p.name}</tspan>
              </text>
            ))}
            {PLACE_GROUPS.map((g) => (
              <text key={g.id} data-group={g.id} x={g.x} y={g.y} display="none">
                {g.name}
              </text>
            ))}
          </g>
        </svg>
        {last && near.length > 0 && (
          <button
            type="button"
            onClick={() => change([...value, ...near], null, { what: `${placeName(last)} 옆 동네 ${near.length}곳`, how: "골랐어요" })}
            className="absolute top-3 left-1/2 h-11 -translate-x-1/2 rounded-full bg-t1 px-4.5 text-[15px] font-bold whitespace-nowrap text-white shadow-[0_2px_10px_#191f2826]"
          >
            {placeName(last)} 옆 동네 {near.length}곳도 고르기
          </button>
        )}
        {undo.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const back = undo[undo.length - 1];
              setUndo(undo.slice(0, -1));
              setLast(back.last);
              setDid(null);
              onChange(back.value);
            }}
            className={`${float} bottom-3 left-3 h-11 px-4 text-[15px]`}
          >
            되돌리기
          </button>
        )}
        <div className={`${float} right-3 bottom-3 grid`}>
          <Zoom label="지도 크게" d="M10 4v12M4 10h12" off={edge === "near"} onClick={() => camera.current?.zoom(1 / 1.6)} />
          <Zoom label="지도 작게" d="M4 10h12" off={edge === "far"} onClick={() => camera.current?.zoom(1.6)} />
        </div>
      </div>
      <div className="flex h-11 shrink-0 items-center gap-3 px-5 pt-1 text-[15px] font-bold">
        <p className="min-w-0 flex-1 truncate">{[...value].reverse().map(placeName).join(", ")}</p>
        {value.length > 0 && (
          <button type="button" onClick={() => change([], null, null)} className="h-11 shrink-0 text-[#6B7684]">
            모두 지우기
          </button>
        )}
      </div>
    </div>
  );
}

function Zoom({ label, d, off, onClick }: { label: string; d: string; off: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} disabled={off} onClick={onClick} className="grid h-11 w-11 place-items-center disabled:opacity-35">
      <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  );
}
