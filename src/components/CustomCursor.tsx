"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/webgl";

export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>("");
  const [isVisible, setIsVisible] = useState(false);
  const [isPointerFine, setIsPointerFine] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const updatePointer = () => setIsPointerFine(mq.matches);
    updatePointer();
    mq.addEventListener("change", updatePointer);
    return () => mq.removeEventListener("change", updatePointer);
  }, []);

  useEffect(() => {
    if (!isPointerFine || reducedMotion) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      setIsVisible(true);

      const target = e.target as HTMLElement | null;
      const cursorTarget = target?.closest<HTMLElement>("[data-cursor]");
      const nextLabel = cursorTarget?.dataset.cursor || "";
      setLabel((prev) => (prev === nextLabel ? prev : nextLabel));

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
    };

    const handleLeave = () => {
      setIsVisible(false);
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
      cancelAnimationFrame(rafId);
    };
  }, [isPointerFine, reducedMotion]);

  if (!isPointerFine || reducedMotion) return null;

  const hasLabel = label.length > 0;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[70] transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Trailing Ring / Label Pill */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
      >
        <div
          className={`flex items-center justify-center rounded-full border transition-all duration-300 ${
            hasLabel
              ? "h-20 w-20 border-[#EAE8E3]/80 bg-[#050505]/85 backdrop-blur-sm"
              : "h-8 w-8 border-[#EAE8E3]/40 bg-transparent"
          }`}
        >
          {hasLabel && (
            <span className="px-2 text-center font-mono text-[9px] leading-tight uppercase tracking-[0.16em] text-[#EAE8E3]">
              {label}
            </span>
          )}
        </div>
      </div>

      {/* Crisp Reticle Dot */}
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EAE8E3] transition-opacity duration-200 will-change-transform ${
          hasLabel ? "h-1 w-1 opacity-0" : "h-1.5 w-1.5 opacity-90"
        }`}
      />
    </div>
  );
}
