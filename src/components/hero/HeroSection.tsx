"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { siteConfig } from "@/config/site";
import { useCanRender3D } from "@/lib/webgl";
import { HeroFallbackVisual } from "./HeroFallbackVisual";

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

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#050505]/92 via-[#050505]/52 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#050505] via-[#050505]/75 to-transparent"
      />

      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 md:px-12">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
          <span className="h-[1px] w-6 bg-[#A7A7A7]/60" />
          <span>{siteConfig.estLabel}</span>
        </div>
        <div className="hidden sm:flex items-center gap-5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/80">
          <span>SHADER // SIMPLEX-CHROME</span>
          <span className="text-[#353535]">/</span>
          <span>{siteConfig.altStatement}</span>
        </div>
      </div>

      <div className="relative z-20 mx-auto my-auto w-full max-w-[1440px] px-6 py-10 md:px-12">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-5xl"
        >
          <p className="mb-5 font-mono text-[10px] uppercase tracking-[0.3em] text-[#A7A7A7]">
            {siteConfig.manifestoPillars}
          </p>

          <h1 className="font-display text-[clamp(2.65rem,9vw,8rem)] font-extrabold leading-[0.86] tracking-[-0.045em] text-[#EAE8E3] uppercase">
            STUDIO
            <br />
            <span className="inline-flex items-start">
              <span className="chrome-gradient-text">ZOIC</span>
              <sup className="mt-2 ml-2.5 font-mono text-[clamp(0.9rem,1.7vw,1.45rem)] font-medium tracking-normal text-[#A7A7A7]">
                ®
              </sup>
            </span>
          </h1>

          <p className="mt-7 font-display text-lg font-semibold tracking-[0.06em] text-[#EAE8E3] uppercase md:text-2xl">
            &ldquo;{siteConfig.heroHeadline}&rdquo;
          </p>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A7A7A7] md:text-base">
            {siteConfig.description}
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <a
              href="#manifesto"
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
      </div>

      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] items-end justify-between px-6 md:px-12">
        <a
          href="#manifesto"
          className="group inline-flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.26em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
        >
          <span className="flex h-7 w-4 items-start justify-center rounded-full border border-[#A7A7A7]/50 p-1">
            <span className="animate-scroll-cue h-1.5 w-[2px] rounded-full bg-[#EAE8E3]" />
          </span>
          <span>SCROLL TO ENTER DIMENSION</span>
        </a>

        <div className="hidden md:flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
          <span>AI UGC // PRODUCT FILMS // EXPERIMENTAL CAMPAIGNS</span>
        </div>
      </div>
    </section>
  );
}
