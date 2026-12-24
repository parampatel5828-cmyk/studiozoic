"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/webgl";
import {
  DirectorFigure,
  DisruptorCat,
} from "@/components/characters/StudioCharacters";

export function CharacterEdgeObserver() {
  const [scrollState, setScrollState] = useState({
    visible: false,
    mode: "disruptor" as "director" | "disruptor",
  });
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? y / docHeight : 0;

      const visible = ratio > 0.16 && ratio < 0.86;
      setScrollState({
        visible,
        mode: ratio > 0.58 ? "director" : "disruptor",
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed right-2 bottom-0 z-30 hidden transition-all duration-500 2xl:flex 2xl:flex-col 2xl:items-end ${
        scrollState.visible
          ? "translate-y-0 opacity-90"
          : "translate-y-10 opacity-0"
      }`}
    >
      <div className={reducedMotion ? "" : "translate-y-1"}>
        {scrollState.mode === "director" ? (
          <DirectorFigure height={124} interactive={false} />
        ) : (
          <DisruptorCat variant="sitting" size={68} interactive={false} />
        )}
      </div>
    </div>
  );
}

