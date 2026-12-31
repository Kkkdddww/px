"use client";

import { useState } from "react";
import css from "./pickup.module.css";

/** 배너를 거는 먹색 막대. 배너는 처음 한 번만 천장에서 내려온다. */
export function Rail({ className, children, ...rest }: React.ComponentProps<"div">) {
  const [drop, setDrop] = useState(true);
  return (
    <div className={css.rail}>
      <div {...rest} className={`${className} ${drop ? css.drop : ""}`} onAnimationEnd={(e) => e.target === [...e.currentTarget.getElementsByClassName(css.cloth)].at(-1) && setDrop(false)}>
        {children}
      </div>
    </div>
  );
}

/** 배너 하나. order는 내려오는 차례 */
export const Cloth = ({ length, order = 0, children }: { length: number; order?: number; children: React.ReactNode }) => (
  <span className={css.cloth} style={{ "--l": `${length}px`, "--i": order } as React.CSSProperties}>
    {children}
  </span>
);
