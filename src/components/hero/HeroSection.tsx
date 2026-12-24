"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { siteConfig } from "@/config/site";
import { CHARACTER_DIALOGUES } from "@/data/characters";
import { useCanRender3D } from "@/lib/webgl";
import { HeroFallbackVisual } from "./HeroFallbackVisual";
import {
  DirectorFigure,
  DisruptorCat,
} from "@/components/characters/StudioCharacters";

const HeroUniverseScene = dynamic(
  () =>
    import("@/scenes/HeroUniverseScene").then((mod) => ({
      default: mod.HeroUniverseScene,
    })),
  {
    ssr: false,
    loading: () => <HeroFallbackVisual />,
  }
);

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroNote, setHeroNote] = useState<string>(
    CHARACTER_DIALOGUES.heroTagline
  );
  const { checked, supported, reducedMotion } = useCanRender3D();

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const height = el.offsetHeight || window.innerHeight;
      const progress = Math.min(1, Math.max(0, window.scrollY / height));
      setScrollProgress(progress);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const show3D = checked && supported && !reducedMotion;

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#050505] pt-24 pb-10"
    >
      {/* 3D Interactive Signature Sculpture Background */}
      <div
        aria-hidden="true"
        data-cursor="INTERACT"
        className="absolute inset-0 z-0"
        style={{
          opacity: Math.max(0.24, 1 - scrollProgress * 0.72),
        }}
      >
        {show3D ? (
          <HeroUniverseScene scrollProgress={scrollProgress} />
        ) : (
          <HeroFallbackVisual />
        )}
      </div>

      {/* Subtle Midnight-Blue & Muted-Violet Atmospheric Depth Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_76%_56%,rgba(20,26,49,0.42),rgba(58,43,76,0.16)_38%,transparent_68%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#050505]/95 via-[#050505]/62 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#050505] via-[#050505]/80 to-transparent"
      />

      {/* Top Technical Annotations */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 md:px-12">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
          <span className="h-[1px] w-6 bg-[#A7A7A7]/60" />
          <span>{siteConfig.estLabel}</span>
        </div>
        <div className="hidden sm:flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/85">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D99B52]/75" />
          <span>{heroNote}</span>
        </div>
      </div>

      {/* Main Hero Grid: Left Typography + Right Original Characters inhabiting the 3D Space */}
      <div className="relative z-20 mx-auto my-auto grid w-full max-w-[1440px] grid-cols-1 items-end gap-10 px-6 py-8 md:px-12 lg:grid-cols-12">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7"
        >
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.28em] text-[#A7A7A7]">
            {CHARACTER_DIALOGUES.heroTagline}
          </p>

          <h1 className="font-display text-[clamp(2.65rem,8.4vw,7.4rem)] font-extrabold leading-[0.86] tracking-[-0.045em] text-[#EAE8E3] uppercase">
            STUDIO
            <br />
            <span className="inline-flex items-start">
              <span className="chrome-gradient-text">ZOIC</span>
              <sup className="mt-2 ml-2.5 font-mono text-[clamp(0.9rem,1.6vw,1.4rem)] font-medium tracking-normal text-[#A7A7A7]">
                ®
              </sup>
            </span>
          </h1>

          <p className="mt-6 font-display text-lg font-semibold tracking-[0.04em] text-[#EAE8E3] uppercase md:text-2xl">
            &ldquo;{siteConfig.heroHeadline}&rdquo;
          </p>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A7A7A7] md:text-base">
            {CHARACTER_DIALOGUES.heroSubline}{" "}
            <span className="text-[#EAE8E3]/80">{siteConfig.description}</span>
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href="#characters"
              data-cursor="ENTER"
              className="group inline-flex items-center gap-3 border border-[#EAE8E3] bg-[#EAE8E3] px-7 py-4 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#050505] transition-all duration-300 hover:bg-transparent hover:text-[#EAE8E3]"
            >
              <span>ENTER THE STUDIO</span>
              <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>

            <a
              href="#contact"
              data-cursor="INQUIRE"
              className="group inline-flex items-center gap-3 border border-[#353535] bg-[#0A0A0A]/80 px-7 py-4 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#EAE8E3] backdrop-blur-sm transition-all duration-300 hover:border-[#A7A7A7] hover:bg-[#171717]"
            >
              <span>START A PROJECT</span>
              <ArrowUpRight className="h-4 w-4 text-[#A7A7A7] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#EAE8E3]" />
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.05, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center lg:col-span-5 lg:items-end"
        >
          <div className="relative flex items-end justify-center gap-3 border-b border-[#3A2B4C]/75 px-6 pt-4 pb-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-4 top-6 bottom-0 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(32,42,78,0.58),rgba(58,43,76,0.28)_50%,transparent_75%)] blur-2xl"
            />

            <div
              onMouseEnter={() =>
                setHeroNote("DIRECTOR: KEEP IT CALM. KEEP IT SHARP.")
              }
              onMouseLeave={() => setHeroNote(CHARACTER_DIALOGUES.heroTagline)}
              className={!reducedMotion ? "animate-character-float" : ""}
            >
              <DirectorFigure
                height={340}
                label="THE DIRECTOR"
                className="relative z-10 max-sm:!h-[220px] max-sm:!w-[76px]"
              />
            </div>

            <div
              onMouseEnter={() =>
                setHeroNote("DISRUPTOR: *KNOCKS OVER A LAMP IN DARKNESS*")
              }
              onMouseLeave={() => setHeroNote(CHARACTER_DIALOGUES.heroTagline)}
              className="relative z-20 -ml-2 pb-1"
            >
              <DisruptorCat
                variant="sitting"
                size={108}
                label="THE DISRUPTOR"
                className="max-sm:!h-[86px] max-sm:!w-[78px]"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-4 font-mono text-[9px] uppercase tracking-[0.22em] text-[#A7A7A7]/80">
            <span>DIRECTOR // 001</span>
            <span className="text-[#353535]">×</span>
            <span>DISRUPTOR // 002</span>
          </div>
        </motion.div>
      </div>

      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] items-end justify-between px-6 md:px-12">
        <a
          href="#characters"
          className="group inline-flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.26em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
        >
          <span className="flex h-7 w-4 items-start justify-center rounded-full border border-[#A7A7A7]/50 p-1">
            <span className="animate-scroll-cue h-1.5 w-[2px] rounded-full bg-[#EAE8E3]" />
          </span>
          <span>MEET OUR LITTLE NIGHTMARES</span>
        </a>

        <div className="hidden md:flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
          <span>CONTROL THE VISION. UNLEASH THE CHAOS.</span>
        </div>
      </div>
    </section>
  );
}
