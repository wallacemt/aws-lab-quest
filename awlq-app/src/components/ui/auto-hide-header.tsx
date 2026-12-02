"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function AutoHideHeader({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const previousY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      setHidden(currentY > 100 && currentY > previousY.current);
      previousY.current = currentY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <div className={`auto-hide-header${hidden ? " is-hidden" : ""}`}>{children}</div>;
}
