"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MANIFESTO_COPY } from "@/data/studio";
import { useCanRender3D } from "@/lib/webgl";
import { CharacterSceneFrame } from "@/components/characters/StudioCharacters";

gsap.registerPlugin(ScrollTrigger);

function ManifestoFallbackGlow({ progress }: { progress: number }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full items-center justify-end pr-12 transition-opacity duration-500"
      style={{ opacity: 0.15 + progress * 0.55 }}
    >
      <div className="h-[420px] w-[420px] rounded-full border border-[#171717] bg-[radial-gradient(circle_at_35%_35%,rgba(234,232,227,0.16),rgba(10,10,10,0.9)_65%,transparent_75%)]" />
    </div>
  );
}

const ManifestoEmergenceScene = dynamic(
  () =>
    import("@/scenes/ManifestoEmergenceScene").then((mod) => ({
      default: mod.ManifestoEmergenceScene,
    })),
  {
    ssr: false,
    loading: () => <ManifestoFallbackGlow progress={0.25} />,
  }
);

export function ManifestoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const bodyColumnRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const { checked, supported, reducedMotion } = useCanRender3D();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const triggers: ScrollTrigger[] = [];

    const ctx = gsap.context(() => {
      // Track scroll emergence of the dark 3D monolith
      const progressTrigger = ScrollTrigger.create({
        trigger: el,
        start: "top 85%",
        end: "bottom 25%",
        scrub: true,
        onUpdate: (self) => {
          setScrollProgress(self.progress);
        },
      });
      triggers.push(progressTrigger);

      if (reducedMotion) return;

      // Progressive word reveal & scale/distortion response
      const words = el.querySelectorAll<HTMLElement>("[data-manifesto-word]");
      gsap.fromTo(
        words,
        { opacity: 0.14, y: 24, skewX: 6 },
        {
          opacity: 1,
          y: 0,
          skewX: 0,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: headlineRef.current,
            start: "top 80%",
            end: "center 45%",
            scrub: 0.85,
          },
        }
      );

      // Differential parallax speed across headline lines
      const lines = el.querySelectorAll<HTMLElement>("[data-manifesto-line]");
      lines.forEach((line, idx) => {
        const direction = idx % 2 === 0 ? -1 : 1;
        gsap.fromTo(
          line,
          { xPercent: direction * -1.4, scale: 0.985 },
          {
            xPercent: direction * 1.4,
            scale: 1.0,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.1,
            },
          }
        );
      });

      // Body column delayed drift
      if (bodyColumnRef.current) {
        gsap.fromTo(
          bodyColumnRef.current,
          { y: 36, opacity: 0.25 },
          {
            y: -12,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: bodyColumnRef.current,
              start: "top 88%",
              end: "top 40%",
              scrub: 0.9,
            },
          }
        );
      }
    }, sectionRef);

    return () => {
      triggers.forEach((t) => t.kill());
      ctx.revert();
    };
  }, [reducedMotion]);

  const show3D = checked && supported && !reducedMotion;

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      className="relative min-h-[105svh] overflow-hidden border-t border-[#171717] bg-[#050505] py-32 md:py-48"
    >
      {/* Abstract 3D sculpture emerging progressively from darkness */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-85"
      >
        {show3D ? (
          <ManifestoEmergenceScene scrollProgress={scrollProgress} />
        ) : (
          <ManifestoFallbackGlow progress={scrollProgress} />
        )}
      </div>

      {/* Left readability vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#050505]/92 via-[#050505]/65 to-[#050505]/25"
      />

      <div className="relative z-20 mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="mb-14 flex items-center justify-between border-b border-[#171717] pb-5">
          <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
            {MANIFESTO_COPY.eyebrow}
          </span>
          <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/70">
            EMERGENCE // {Math.round(scrollProgress * 100)}%
          </span>
        </div>

        {/* Screen-dominating Editorial Headline */}
        <h2
          ref={headlineRef}
          className="font-display text-[clamp(1.75rem,5.7vw,5.4rem)] font-extrabold leading-[0.94] tracking-[-0.03em] text-[#EAE8E3] uppercase"
        >
          {MANIFESTO_COPY.lines.map((line, lineIdx) => (
            <span
              key={line}
              data-manifesto-line
              className={`block will-change-transform ${
                lineIdx === 1 ? "md:pl-12 text-stroke-ivory" : ""
              }`}
            >
              {line.split(" ").map((word, wordIdx) => (
                <span
                  key={`${lineIdx}-${wordIdx}`}
                  data-manifesto-word
                  className="mr-[0.22em] inline-block will-change-transform"
                >
                  {word}
                </span>
              ))}
            </span>
          ))}
        </h2>

        {/* Editorial Body Copy */}
        <div
          ref={bodyColumnRef}
          className="mt-20 grid grid-cols-1 gap-10 border-t border-[#171717] pt-12 lg:grid-cols-12"
        >
          <div className="space-y-6 lg:col-span-6">
            {MANIFESTO_COPY.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="text-lg leading-relaxed font-light text-[#EAE8E3]/90 md:text-2xl"
              >
                {paragraph}
              </p>
            ))}
          </div>

          <div className="flex flex-col justify-between lg:col-span-5 lg:col-start-8">
            <div className="mb-8 flex items-center gap-5 border border-[#171717] bg-[#0A0A0A]/85 p-4">
              <div className="w-24 shrink-0 overflow-hidden border border-[#171717]">
                <CharacterSceneFrame
                  src="/characters/scene-car.jpg"
                  alt="The Director and The Disruptor observing from a shadowed vehicle"
                  aspectClass="aspect-[4/5]"
                  vignette={false}
                />
              </div>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#D99B52]">
                  DUO OBSERVATION // MANIFESTO
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A7A7A7]">
                  &ldquo;If it feels safe, The Disruptor deletes it. If it feels
                  sloppy, The Director refuses to ship it.&rdquo;
                </p>
              </div>
            </div>

            <p className="font-display text-3xl font-bold leading-tight tracking-tight text-[#EAE8E3] uppercase md:text-4xl">
              {MANIFESTO_COPY.closingLine}
            </p>
            <div className="mt-8 flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
              <span className="h-[1px] w-10 bg-[#353535]" />
              <span>REALITY IS JUST THE STARTING POINT.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
