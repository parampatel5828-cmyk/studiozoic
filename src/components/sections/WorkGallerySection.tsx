"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { WORK_PROJECTS, type WorkItem } from "@/data/studio";
import { usePrefersReducedMotion } from "@/lib/webgl";
import { WorkCaseStudyView } from "@/components/work/WorkCaseStudyView";
import { DisruptorCat } from "@/components/characters/StudioCharacters";

gsap.registerPlugin(ScrollTrigger);

interface WorkGallerySectionProps {
  onInquireWork?: (workTitle: string) => void;
}

export function WorkGallerySection({ onInquireWork }: WorkGallerySectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [activeWork, setActiveWork] = useState<WorkItem | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>("[data-work-panel]");
      panels.forEach((panel) => {
        const frame = panel.querySelector<HTMLElement>("[data-work-frame]");
        if (!frame) return;

        gsap.fromTo(
          frame,
          { clipPath: "inset(12% 0% 12% 0%)", scale: 1.06 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            scale: 1,
            duration: 1.15,
            ease: "power3.out",
            scrollTrigger: {
              trigger: panel,
              start: "top 82%",
              once: true,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    if (!activeWork) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveWork(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeWork]);

  const handleCommission = (title: string) => {
    setActiveWork(null);
    onInquireWork?.(`Speculative reference: ${title}`);
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="work"
      ref={sectionRef}
      className={`relative border-t border-[#171717] py-28 transition-colors duration-700 md:py-40 ${
        hoveredSlug ? "bg-[#0A0A0A]" : "bg-[#050505]"
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        {/* Header */}
        <div className="mb-16 flex flex-col justify-between gap-6 border-b border-[#171717] pb-8 md:flex-row md:items-end">
          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
              02 / THE EXPERIMENTAL WORK GALLERY
            </p>
            <h2 className="font-display text-[clamp(2.4rem,6vw,5.4rem)] font-extrabold leading-[0.92] tracking-tight text-[#EAE8E3] uppercase">
              SPECULATIVE
              <br />
              <span className="text-stroke-ivory">EXHIBITION.</span>
            </h2>
          </div>

          <div className="flex flex-col items-start gap-4 md:items-end">
            <div className="flex items-center gap-3 border border-[#3A2B4C]/60 bg-[#0A0A0A] px-3.5 py-2">
              <DisruptorCat variant="perched" size={74} interactive={false} />
              <div className="text-left">
                <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#D99B52]">
                  GUIDE // THE DISRUPTOR
                </p>
                <p className="text-xs text-[#A7A7A7]">
                  Hover a study to disturb the frame.
                </p>
              </div>
            </div>

            <div className="max-w-md space-y-1.5 md:text-right">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#EAE8E3]">
                ALL ARCHIVES BELOW ARE SPECULATIVE CONCEPTS
              </p>
              <p className="text-sm leading-relaxed text-[#A7A7A7]">
                Uncommissioned creative directions exploring scent, wearable
                architecture, liquid formulation, and spatial product cinema.
              </p>
            </div>
          </div>
        </div>

        {/* Mixture of Full-Width Horizontal Panels & Asymmetric Floating Multi-Layer Compositions */}
        <div className="space-y-24 md:space-y-32">
          {/* 01 — Full-Width Horizontal Panel */}
          {WORK_PROJECTS[0] && (
            <div className="relative">
              <div className="pointer-events-none absolute -top-3 left-10 z-30 hidden sm:block">
                <DisruptorCat
                  variant="sitting"
                  size={74}
                  interactive={false}
                />
              </div>
              <WorkProjectRow
                work={WORK_PROJECTS[0]}
                hovered={hoveredSlug === WORK_PROJECTS[0].slug}
                onHover={setHoveredSlug}
                onSelect={setActiveWork}
                variant="full"
                storyNote={
                  hoveredSlug === WORK_PROJECTS[0].slug
                    ? "DISRUPTOR DISTURBED THE MERCURY SURFACE"
                    : "DIRECTOR REVIEWING // SPECULATIVE STUDY"
                }
              />
            </div>
          )}

          {/* 02 & 03 — Asymmetric Staggered Composition */}
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-12">
            {WORK_PROJECTS[1] && (
              <div className="lg:col-span-6">
                <WorkProjectRow
                  work={WORK_PROJECTS[1]}
                  hovered={hoveredSlug === WORK_PROJECTS[1].slug}
                  onHover={setHoveredSlug}
                  onSelect={setActiveWork}
                  variant="portrait"
                />
              </div>
            )}
            {WORK_PROJECTS[2] && (
              <div className="lg:col-span-6 lg:mt-28">
                <WorkProjectRow
                  work={WORK_PROJECTS[2]}
                  hovered={hoveredSlug === WORK_PROJECTS[2].slug}
                  onHover={setHoveredSlug}
                  onSelect={setActiveWork}
                  variant="portrait"
                />
              </div>
            )}
          </div>

          {/* 04 — Full-Width Horizontal Editorial Panel */}
          {WORK_PROJECTS[3] && (
            <WorkProjectRow
              work={WORK_PROJECTS[3]}
              hovered={hoveredSlug === WORK_PROJECTS[3].slug}
              onHover={setHoveredSlug}
              onSelect={setActiveWork}
              variant="full"
            />
          )}
        </div>
      </div>

      {/* Case Study Full-Screen Overlay */}
      <AnimatePresence>
        {activeWork && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeWork.title} Case Study`}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050505]/92 p-3 backdrop-blur-md md:p-8"
            onClick={() => setActiveWork(null)}
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 14 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92vh] w-full max-w-6xl overflow-y-auto border border-[#353535] bg-[#050505]"
            >
              <WorkCaseStudyView
                work={activeWork}
                isModal
                onClose={() => setActiveWork(null)}
                onInquire={handleCommission}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

interface WorkProjectRowProps {
  work: WorkItem;
  hovered: boolean;
  onHover: (slug: string | null) => void;
  onSelect: (work: WorkItem) => void;
  variant: "full" | "portrait";
  storyNote?: string;
}

function WorkProjectRow({
  work,
  hovered,
  onHover,
  onSelect,
  variant,
  storyNote,
}: WorkProjectRowProps) {
  return (
    <article
      data-work-panel
      onMouseEnter={() => onHover(work.slug)}
      onMouseLeave={() => onHover(null)}
      className="group relative"
    >
      <button
        type="button"
        data-cursor="VIEW PROJECT"
        onClick={() => onSelect(work)}
        className="block w-full text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#EAE8E3]"
      >
        {/* Top Metadata Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
            <span>{work.index}</span>
            <span className="text-[#353535]">—</span>
            <span className="text-[#EAE8E3]">{work.code}</span>
          </div>

          <div className="flex items-center gap-3">
            {storyNote && (
              <span className="hidden lg:inline-block font-mono text-[9px] uppercase tracking-[0.2em] text-[#D99B52]">
                {storyNote}
              </span>
            )}
            <span className="border border-[#353535] bg-[#0A0A0A] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#EAE8E3]">
              {work.statusLabel}
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]">
              {work.discipline}
            </span>
          </div>
        </div>

        {/* Media Stage with Secondary Floating Visual Layer on Hover */}
        <div className="relative">
          <div
            data-work-frame
            className={`relative w-full overflow-hidden border border-[#171717] bg-[#0A0A0A] transition-colors duration-500 group-hover:border-[#353535] ${
              variant === "full" ? "aspect-[16/9] md:aspect-[21/9]" : "aspect-[3/4]"
            }`}
          >
            <Image
              src={work.primaryImage}
              alt={`${work.title} — ${work.subtitle} (${work.statusLabel})`}
              fill
              sizes={variant === "full" ? "100vw" : "(max-width: 1024px) 100vw, 48vw"}
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
            />

            {/* Subtle cinematic scrim + motion scanline sheen */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#050505]/90 via-[#050505]/20 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95"
            />

            {/* Massive overlaid kinetic project title */}
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-6 md:inset-x-8 md:bottom-8">
              <div>
                <h3 className="font-display text-3xl font-extrabold tracking-tight text-[#EAE8E3] uppercase transition-transform duration-500 ease-out group-hover:translate-x-2 md:text-5xl">
                  {work.title}
                </h3>
                <p className="mt-1.5 max-w-xl text-sm text-[#A7A7A7] md:text-base">
                  {work.subtitle}
                </p>
              </div>

              <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#353535] bg-[#050505]/80 text-[#EAE8E3] transition-all duration-300 group-hover:border-[#EAE8E3] group-hover:bg-[#EAE8E3] group-hover:text-[#050505]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </div>

          {/* Secondary Visual Layer Appearing on Hover (Desktop Floating Exploration Plate) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-6 right-6 z-20 hidden w-44 overflow-hidden border border-[#353535] bg-[#050505] shadow-2xl transition-all duration-500 md:block lg:w-56 ${
              variant === "full" ? "aspect-[16/10]" : "aspect-[3/4]"
            } ${
              hovered
                ? "translate-y-0 opacity-100 scale-100"
                : "translate-y-4 opacity-0 scale-95"
            }`}
          >
            <Image
              src={work.secondaryImage}
              alt=""
              fill
              sizes="240px"
              className="object-cover"
            />
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between bg-[#050505]/80 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.18em] text-[#EAE8E3]">
              <span>EXPLORATION PLATE</span>
              <span>{work.index}</span>
            </div>
          </div>
        </div>
      </button>
    </article>
  );
}
