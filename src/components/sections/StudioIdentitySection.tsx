"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { IDENTITY_COPY } from "@/data/studio";
import { siteConfig } from "@/config/site";
import { useCanRender3D } from "@/lib/webgl";
import { StudioEmblem } from "@/components/StudioEmblem";
import { LeadershipMinimalList } from "@/components/ContactChannels";

gsap.registerPlugin(ScrollTrigger);

function IdentityFallbackInstallation() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center bg-[#050505]"
    >
      <StudioEmblem className="h-64 w-64 opacity-45" />
    </div>
  );
}

const IdentityInstallationScene = dynamic(
  () =>
    import("@/scenes/IdentityInstallationScene").then((mod) => ({
      default: mod.IdentityInstallationScene,
    })),
  {
    ssr: false,
    loading: () => <IdentityFallbackInstallation />,
  }
);

export function StudioIdentitySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const { checked, supported, reducedMotion } = useCanRender3D();

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      if (wordmarkRef.current) {
        gsap.fromTo(
          wordmarkRef.current,
          { xPercent: -6, opacity: 0.35 },
          {
            xPercent: 4,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 85%",
              end: "bottom 20%",
              scrub: 1.1,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const show3D = checked && supported && !reducedMotion;

  return (
    <section
      id="studio"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-[#171717] bg-[#050505] py-32 md:py-48"
    >
      {/* Large Abstract 3D Architectural Installation */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-85"
      >
        {show3D ? (
          <IdentityInstallationScene />
        ) : (
          <IdentityFallbackInstallation />
        )}
      </div>

      {/* Atmospheric vignette for typographic contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_50%,rgba(5,5,5,0.45)_0%,rgba(5,5,5,0.92)_76%)]"
      />

      <div className="relative z-20 mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="mb-14 flex items-center justify-between border-b border-[#171717] pb-5">
          <div className="flex items-center gap-3">
            <StudioEmblem className="h-5 w-5" animated={!reducedMotion} />
            <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
              {IDENTITY_COPY.eyebrow}
            </span>
          </div>
          <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
            {siteConfig.manifestoPillars}
          </span>
        </div>

        {/* Centerpiece Identity Composition */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2 className="font-display text-[clamp(1.8rem,4.1vw,4.15rem)] font-extrabold leading-[0.95] tracking-[-0.03em] text-[#EAE8E3] uppercase">
              NOT ANOTHER
              <br />
              <span className="text-stroke-ivory">PRODUCTION</span>
              <br />
              HOUSE.
            </h2>
          </div>

          <div className="space-y-6 border-t border-[#171717] pt-8 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            {IDENTITY_COPY.statements.map((statement, idx) => (
              <p
                key={statement}
                className={
                  idx === 0
                    ? "text-xl leading-relaxed font-light text-[#EAE8E3] md:text-2xl"
                    : "text-base leading-relaxed text-[#A7A7A7] md:text-lg"
                }
              >
                {statement}
              </p>
            ))}

            <LeadershipMinimalList />
          </div>
        </div>

        {/* Monumental Kinetic Animated Studio Wordmark */}
        <div
          ref={wordmarkRef}
          aria-hidden="true"
          className="mt-24 overflow-hidden border-t border-[#171717] pt-10 will-change-transform"
        >
          <p className="font-display text-[clamp(2rem,8.4vw,8.2rem)] font-extrabold leading-[0.86] tracking-[-0.04em] text-stroke-ivory uppercase select-none">
            STUDIOZOIC®
          </p>
        </div>
      </div>
    </section>
  );
}
