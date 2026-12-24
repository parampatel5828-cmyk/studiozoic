"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";
import { usePrefersReducedMotion } from "@/lib/webgl";

interface CharacterProps {
  className?: string;
  size?: number;
  interactive?: boolean;
  label?: string;
  variant?: "sitting" | "perched";
  onClick?: () => void;
}

export function DisruptorCat({
  className = "",
  size = 110,
  interactive = true,
  label,
  variant = "sitting",
  onClick,
}: CharacterProps) {
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const reducedMotion = usePrefersReducedMotion();

  const src =
    variant === "perched"
      ? "/characters/disruptor-perched.png"
      : "/characters/disruptor-sitting.png";

  const width = size;
  const height =
    variant === "perched"
      ? Math.round(size * 0.44)
      : Math.round(size * 1.12);

  const leftEye =
    variant === "perched" ? { x: "79%", y: "67%" } : { x: "11%", y: "20%" };
  const rightEye =
    variant === "perched"
      ? { x: "86.5%", y: "72%" }
      : { x: "21%", y: "20%" };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    setTilt({ x: nx * 6, y: ny * 4 });
  };

  return (
    <div
      onMouseEnter={() => interactive && setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setTilt({ x: 0, y: 0 });
      }}
      onPointerMove={handlePointerMove}
      onClick={onClick}
      className={`relative inline-block select-none ${
        interactive ? "cursor-pointer" : "pointer-events-none"
      } ${className}`}
      style={{
        width,
        height,
        transform: reducedMotion
          ? undefined
          : `translate3d(${tilt.x}px, ${tilt.y - (hovered ? 4 : 0)}px, 0) rotate(${
              hovered ? -3 : 0
            }deg)`,
        transition: "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-3 rounded-full bg-[radial-gradient(circle,rgba(58,43,76,0.55),transparent_70%)] blur-md transition-opacity duration-500 ${
          hovered ? "opacity-100" : "opacity-30"
        }`}
      />

      <div
        className={`relative h-full w-full ${
          !reducedMotion ? "animate-cat-twitch" : ""
        }`}
      >
        <Image
          src={src}
          alt="The Disruptor — Studiozoic mischievous black cat character"
          fill
          sizes={`${width}px`}
          className="object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.85)]"
        />

        {!reducedMotion && (
          <>
            <span
              aria-hidden="true"
              className="animate-eye-blink pointer-events-none absolute h-[8%] w-[9%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#09090d]"
              style={{ left: leftEye.x, top: leftEye.y }}
            />
            <span
              aria-hidden="true"
              className="animate-eye-blink pointer-events-none absolute h-[8%] w-[9%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#09090d]"
              style={{ left: rightEye.x, top: rightEye.y }}
            />
          </>
        )}
      </div>

      {(label || hovered) && interactive && (
        <div
          className={`pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[#3A2B4C] bg-[#0A0A0A]/95 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#EAE8E3] transition-all duration-300 ${
            hovered ? "opacity-100 -translate-y-1" : "opacity-0 translate-y-1"
          }`}
        >
          {label || "CHAOS?"}
        </div>
      )}
    </div>
  );
}

interface DirectorProps {
  className?: string;
  height?: number;
  interactive?: boolean;
  label?: string;
  onClick?: () => void;
}

export function DirectorFigure({
  className = "",
  height = 240,
  interactive = true,
  label,
  onClick,
}: DirectorProps) {
  const [hovered, setHovered] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const width = Math.round(height * 0.34);

  return (
    <div
      onMouseEnter={() => interactive && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      className={`relative inline-block select-none ${
        interactive ? "cursor-pointer" : "pointer-events-none"
      } ${className}`}
      style={{
        width,
        height,
        transform:
          !reducedMotion && hovered ? "translate3d(0, -4px, 0)" : undefined,
        transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle_at_55%_25%,rgba(20,26,49,0.8),rgba(58,43,76,0.28)_50%,transparent_75%)] blur-xl transition-opacity duration-500 ${
          hovered ? "opacity-100" : "opacity-45"
        }`}
      />

      <div
        className={`relative h-full w-full ${
          !reducedMotion ? "animate-character-sway" : ""
        }`}
      >
        <Image
          src="/characters/director-bench.png"
          alt="The Director — tall hooded skull figure character"
          fill
          sizes={`${Math.max(width, 140)}px`}
          className="object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.9)]"
        />
      </div>

      {label && hovered && interactive && (
        <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[#141A31] bg-[#0A0A0A]/95 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#EAE8E3]">
          {label}
        </div>
      )}
    </div>
  );
}

interface CharacterSceneFrameProps {
  src: string;
  alt: string;
  aspectClass?: string;
  showDeskBlink?: boolean;
  vignette?: boolean;
  className?: string;
}

export function CharacterSceneFrame({
  src,
  alt,
  aspectClass = "aspect-[4/5]",
  showDeskBlink = false,
  vignette = true,
  className = "",
}: CharacterSceneFrameProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const reducedMotion = usePrefersReducedMotion();

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    setParallax({ x: nx * -8, y: ny * -8 });
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={() => setParallax({ x: 0, y: 0 })}
      className={`relative overflow-hidden ${aspectClass} ${className}`}
    >
      <div
        className={`relative h-full w-full ${
          vignette ? "mask-vignette-soft" : ""
        }`}
        style={{
          transform: reducedMotion
            ? undefined
            : `scale(1.03) translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
          transition: "transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />

        {showDeskBlink && !reducedMotion && (
          <>
            <span
              aria-hidden="true"
              className="animate-eye-blink pointer-events-none absolute h-[2.6%] w-[2.8%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#12131c]"
              style={{ left: "54.7%", top: "30.7%" }}
            />
            <span
              aria-hidden="true"
              className="animate-eye-blink pointer-events-none absolute h-[2.6%] w-[2.8%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#12131c]"
              style={{ left: "59.0%", top: "31.8%" }}
            />
          </>
        )}
      </div>
    </div>
  );
}
