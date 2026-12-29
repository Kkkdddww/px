"use client";

import { useEffect, useId, useState } from "react";
import { POSTER, poster, sticker, thumb, whoDrew, type Mark, type OnePick } from "@/lib/poster";
import { vestText } from "@/lib/vest";
import { cta } from "./MatchUi";
import css from "./poster.module.css";
import { Sheet } from "./Sheet";

/** 그림 조각들. live면 원이 한 사람씩 차례로 그려진다. */
function Marks({ marks, live = false }: { marks: Mark[]; live?: boolean }) {
  const id = useId();
  return marks.map((m, i) => {
    if (m.kind === "text")
      return (
        <text key={i} x={m.x} y={m.y} fontSize={m.size} fontWeight={m.bold ? 800 : 500} fill={m.color} letterSpacing="-.03em">
          {m.text}
        </text>
      );
    const at = m.at && `translate(${m.at[0].toFixed(1)} ${m.at[1].toFixed(1)}) scale(${m.at[2].toFixed(4)})`;
    if (m.kind === "line") return <path key={i} d={m.d} transform={at} fill="none" stroke={m.color} strokeWidth={m.width} />;
    if (!live || !m.pen) return <path key={i} d={m.d} transform={at} fill={m.color} />;
    return (
      <g key={i}>
        <mask id={`${id}${i}`} maskUnits="userSpaceOnUse" x="-60" y="-60" width="480" height="760">
          <path className={css.pen} style={{ "--i": m.pen.order } as React.CSSProperties} d={m.pen.d} pathLength={1} fill="none" stroke="#fff" strokeWidth={m.pen.width} strokeLinecap="round" />
        </mask>
        <path d={m.d} fill={m.color} mask={`url(#${id}${i})`} />
      </g>
    );
  });
}

/** 그날 기록 옆의 작은 원픽 그림 */
export function PickThumb({ pick }: { pick: OnePick }) {
  return (
    <svg viewBox="0 0 100 100" className="h-[52px] w-[52px] shrink-0 rounded-xl" aria-hidden>
      <Marks marks={thumb(pick)} />
    </svg>
  );
}

const SCALE = 3; // 1080×1920
/** 저장하거나 올릴 그림. photo가 있으면 그 위에 붙인다. 사진은 이 폰 밖으로 나가지 않는다. */
async function paint(marks: Mark[], photo: HTMLImageElement | null): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = POSTER.w * SCALE;
  canvas.height = POSTER.h * SCALE;
  const g = canvas.getContext("2d")!;
  if (photo) {
    const k = Math.max(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight);
    const [w, h] = [photo.naturalWidth * k, photo.naturalHeight * k];
    g.drawImage(photo, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    g.fillStyle = `rgb(25 31 40 / ${SHADE})`;
    g.fillRect(0, 0, canvas.width, canvas.height);
  }
  const family = getComputedStyle(document.body).fontFamily;
  for (const m of marks) {
    g.save();
    g.scale(SCALE, SCALE);
    g.fillStyle = g.strokeStyle = m.color;
    if (m.kind === "text") {
      const font = `${m.bold ? 800 : 500} ${m.size}px `;
      g.font = font + family;
      // 뒤에 붙은 대신 쓰는 글꼴(Arial)은 안드로이드에 없어서, 같이 부르면 통째로 실패한다
      await document.fonts.load(font + family.split(",")[0], m.text).catch(() => {});
      let x = m.x;
      for (const ch of m.text) {
        g.fillText(ch, x, m.y);
        x += g.measureText(ch).width - m.size * 0.03;
      }
    } else {
      if (m.at) {
        g.translate(m.at[0], m.at[1]);
        g.scale(m.at[2], m.at[2]);
      }
      if (m.kind === "line") {
        g.lineWidth = m.width;
        g.stroke(new Path2D(m.d));
      } else g.fill(new Path2D(m.d));
    }
    g.restore();
  }
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("image_failed");
  return new File([blob], "tapin-onepick.png", { type: "image/png" });
}
/** 밝은 사진에서도 흰 글자가 보이게 조금 어둡게 한다 */
const SHADE = 0.24;

/** 원픽 그림을 보고, 그대로 또는 내 사진 위에 붙여서 스토리에 올린다. */
export function PickSheet({ pick, day, onClose }: { pick: OnePick; day: string; onClose: () => void }) {
  const [onPhoto, setOnPhoto] = useState(false);
  const [photo, setPhoto] = useState<{ url: string; image: HTMLImageElement } | null>(null);
  const [live, setLive] = useState(true); // 처음 열 때만 원이 그려진다
  // 공유 창은 누른 직후에만 열 수 있어서 그림을 미리 만들어 둔다.
  const [made, setMade] = useState<{ file: File; url: string; key: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const key = onPhoto ? `photo ${photo?.url ?? ""}` : "full";
  const ready = made?.key === key ? made : null;

  useEffect(() => {
    if (onPhoto && !photo) return;
    let url = "";
    let on = true;
    paint(onPhoto ? sticker(pick) : poster(pick, day), onPhoto ? photo!.image : null)
      .then((file) => {
        if (!on) return;
        url = URL.createObjectURL(file);
        setMade({ file, url, key });
        setFailed(false);
      })
      .catch((e: unknown) => {
        console.error("원픽 그림 실패:", e);
        if (on) setFailed(true);
      });
    return () => {
      on = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [pick, day, onPhoto, photo, key]);

  const choose = async (file?: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      setPhoto({ url, image });
    } catch {
      URL.revokeObjectURL(url);
      setFailed(true);
    }
  };
  const canShare = !!ready && !!navigator.canShare?.({ files: [ready.file] });
  const go = async () => {
    if (!ready) return;
    if (canShare) {
      try {
        return await navigator.share({ files: [ready.file] });
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // 공유 창을 그냥 닫음
      }
    }
    const a = document.createElement("a");
    a.href = ready.url;
    a.download = ready.file.name;
    a.click();
  };
  const turn = (to: boolean) => {
    setOnPhoto(to);
    setLive(false);
  };
  const asking = onPhoto && !photo;
  const input = <input type="file" accept="image/*" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />;

  return (
    <Sheet tall label="원픽" onClose={onClose}>
      <div className={css.story} data-photo={onPhoto || undefined}>
        {photo && onPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {photo && onPhoto && <span className="absolute inset-0" style={{ background: `rgb(25 31 40 / ${SHADE})` }} />}
        {asking && <p>내 사진</p>}
        <svg viewBox={`0 0 ${POSTER.w} ${POSTER.h}`} role="img" aria-label={onPhoto ? "사진 위에 붙인 원픽" : `오늘의 원픽, ${vestText(pick.team, pick.no)}, ${whoDrew(pick.circles)}`} className="absolute inset-0 h-full w-full">
          <Marks marks={onPhoto ? sticker(pick) : poster(pick, day)} live={live} />
        </svg>
        {/* 길게 눌러서 저장할 수 있게, 저장할 그림을 보이지 않게 얹어 둔다 */}
        {ready && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ready.url} alt="" className="absolute inset-0 h-full w-full opacity-0" />
        )}
      </div>
      <div className={css.kinds} role="group" aria-label="그림 고르기">
        <button type="button" aria-pressed={!onPhoto} onClick={() => turn(false)}>
          그림
        </button>
        <button type="button" aria-pressed={onPhoto} onClick={() => turn(true)}>
          내 사진 위에
        </button>
      </div>
      {asking ? (
        <label className={`mt-1.5 cursor-pointer ${cta} has-focus-visible:outline-2`}>
          사진 고르기
          {input}
        </label>
      ) : (
        <button type="button" disabled={!ready} onClick={go} className={`mt-1.5 ${cta}`}>
          {failed ? "그림을 만들지 못했어요" : !ready ? "그림 만드는 중…" : canShare ? "스토리에 올리기" : "이미지 저장"}
        </button>
      )}
      {onPhoto && photo ? (
        <label className={css.note}>
          다른 사진 고르기
          {input}
        </label>
      ) : (
        <p className={css.note}>{failed && asking ? "이 사진은 열 수 없어요. 다른 사진을 골라 주세요." : "버튼이 안 되면 그림을 길게 눌러 저장해 주세요"}</p>
      )}
    </Sheet>
  );
}
