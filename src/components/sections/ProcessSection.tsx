"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROCESS_STEPS } from "@/data/studio";
import { CHARACTER_DIALOGUES } from "@/data/characters";
import { useCanRender3D } from "@/lib/webgl";
import {
  DirectorFigure,
  DisruptorCat,
} from "@/components/characters/StudioCharacters";

gsap.registerPlugin(ScrollTrigger);

function ProcessTimelineFallback({ activeStep }: { activeStep: number }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0A0A0A] p-8">
      <svg viewBox="0 0 120 420" className="h-full max-h-[380px]" fill="none">
        <line x1="60" y1="24" x2="60" y2="396" stroke="#171717" strokeWidth="1.5" />
        {[46, 128, 210, 292, 374].map((cy, idx) => {
          const active = idx === activeStep;
          return (
            <g key={cy}>
              <circle
                cx="60"
                cy={cy}
                r={active ? 24 : 14}
                stroke={active ? "#EAE8E3" : "#353535"}
                strokeWidth="1.2"
              />
              <polygon
                points={`60,${cy - (active ? 9 : 5)} 69,${cy} 60,${
                  cy + (active ? 9 : 5)
                } 51,${cy}`}
                fill={active ? "#EAE8E3" : "#171717"}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const ProcessTimelineScene = dynamic(
  () =>
    import("@/scenes/ProcessTimelineScene").then((mod) => ({
      default: mod.ProcessTimelineScene,
    })),
  {
    ssr: false,
    loading: () => <ProcessTimelineFallback activeStep={0} />,
  }
);

export function ProcessSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const { checked, supported, reducedMotion } = useCanRender3D();

  useEffect(() => {
    const stepElements = Array.from(
      document.querySelectorAll<HTMLElement>("[data-process-step]")
    );
    if (stepElements.length === 0) return;

    const triggers: ScrollTrigger[] = [];

    const ctx = gsap.context(() => {
      stepElements.forEach((el, idx) => {
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: "top 62%",
          end: "bottom 38%",
          onEnter: () => setActiveStep(idx),
          onEnterBack: () => setActiveStep(idx),
        });
        triggers.push(trigger);
      });
    }, sectionRef);

    return () => {
      triggers.forEach((t) => t.kill());
      ctx.revert();
    };
  }, []);

  const show3D = checked && supported && !reducedMotion;

  return (
    <section
      id="process"
      ref={sectionRef}
      className="relative border-t border-[#171717] bg-[#050505] py-28 md:py-40"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="mb-16 border-b border-[#171717] pb-8">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
            05 / THE STUDIO PROCESS
          </p>
          <h2 className="font-display text-[clamp(2.2rem,5.4vw,5.2rem)] font-extrabold leading-[0.94] tracking-tight text-[#EAE8E3] uppercase">
            FROM IMPOSSIBLE IDEA
            <br />
            <span className="text-stroke-ivory">TO FINAL FRAME.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky 5-Stage 3D Timeline */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div className="relative h-[360px] w-full overflow-hidden border border-[#171717] bg-[#0A0A0A] md:h-[490px]">
                {show3D ? (
                  <ProcessTimelineScene activeStep={activeStep} />
                ) : (
                  <ProcessTimelineFallback activeStep={activeStep} />
                )}

                <div className="pointer-events-none absolute inset-x-5 top-4 flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#D99B52]">
                    {CHARACTER_DIALOGUES.processNotes[activeStep]}
                  </span>
                  {activeStep === 4 ? (
                    <DisruptorCat
                      variant="sitting"
                      size={52}
                      interactive={false}
                    />
                  ) : (
                    <DirectorFigure height={54} interactive={false} />
                  )}
                </div>

                <div className="pointer-events-none absolute inset-x-5 bottom-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                  <span>
                    PHASE 0{activeStep + 1} {"//"}{" "}
                    {PROCESS_STEPS[activeStep]?.title}
                  </span>
                  <span>0{activeStep + 1} / 05</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5-Step Interactive Process Sequence */}
          <div className="divide-y divide-[#171717] border-t border-b border-[#171717] lg:col-span-7">
            {PROCESS_STEPS.map((step, idx) => {
              const isActive = activeStep === idx;

              return (
                <div
                  key={step.index}
                  data-process-step
                  onMouseEnter={() => setActiveStep(idx)}
                  onClick={() => setActiveStep(idx)}
                  className={`cursor-pointer py-9 transition-colors duration-500 md:py-11 ${
                    isActive
                      ? "bg-[#0A0A0A] px-5 md:px-7"
                      : "px-2 hover:bg-[#0A0A0A]/45 md:px-4"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-5">
                      <span
                        className={`font-mono text-xs tracking-[0.24em] transition-colors ${
                          isActive ? "text-[#EAE8E3]" : "text-[#A7A7A7]/55"
                        }`}
                      >
                        {step.index}
                      </span>
                      <h3
                        className={`font-display text-[clamp(1.35rem,5vw,2.85rem)] font-bold tracking-tight uppercase transition-all duration-300 ${
                          isActive
                            ? "translate-x-1 text-[#EAE8E3]"
                            : "text-[#EAE8E3]/45"
                        }`}
                      >
                        {step.title}
                      </h3>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full border transition-all duration-300 ${
                        isActive
                          ? "border-[#EAE8E3] bg-[#EAE8E3]"
                          : "border-[#353535] bg-transparent"
                      }`}
                    />
                  </div>

                  <div className="mt-4 pl-0 md:pl-12">
                    <p className="text-base leading-relaxed text-[#EAE8E3]/90 md:text-lg">
                      {step.description}
                    </p>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#A7A7A7]">
                      {step.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
