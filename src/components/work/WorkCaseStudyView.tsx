"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { WorkItem } from "@/data/studio";

interface WorkCaseStudyViewProps {
  work: WorkItem;
  onInquire?: (title: string) => void;
  isModal?: boolean;
  onClose?: () => void;
}

export function WorkCaseStudyView({
  work,
  onInquire,
  isModal = false,
  onClose,
}: WorkCaseStudyViewProps) {
  return (
    <div className="bg-[#050505] text-[#EAE8E3]">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717] px-6 py-5 md:px-10">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
          {!isModal && (
            <Link
              href="/#work"
              className="mr-3 inline-flex items-center gap-2 text-[#EAE8E3] transition-colors hover:text-[#A7A7A7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>BACK TO GALLERY</span>
            </Link>
          )}
          <span>{work.code}</span>
          <span className="text-[#353535]">/</span>
          <span className="border border-[#353535] bg-[#0A0A0A] px-2.5 py-0.5 text-[#EAE8E3]">
            {work.statusLabel}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {isModal && (
            <Link
              href={`/work/${work.slug}`}
              className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7] underline-offset-4 transition-colors hover:text-[#EAE8E3] hover:underline"
            >
              OPEN FULL PAGE
            </Link>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="border border-[#353535] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#EAE8E3] transition-colors hover:border-[#EAE8E3]"
            >
              CLOSE
            </button>
          )}
        </div>
      </div>

      {/* Hero Title + Primary Visual */}
      <div className="px-6 pt-10 pb-8 md:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#A7A7A7]">
          {work.discipline} — {work.year}
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,5.4rem)] font-extrabold leading-[0.92] tracking-tight text-[#EAE8E3] uppercase">
          {work.title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-[#A7A7A7] md:text-xl">
          {work.subtitle}
        </p>
      </div>

      {/* 04 — Final Visuals Hero Frame */}
      <div className="px-6 md:px-10">
        <div className="relative aspect-[16/9] w-full overflow-hidden border border-[#171717] bg-[#0A0A0A]">
          <Image
            src={work.primaryImage}
            alt={`${work.title} — Final visual study (${work.statusLabel})`}
            fill
            sizes="(max-width: 1200px) 100vw, 1100px"
            className="object-cover"
          />
        </div>
      </div>

      {/* 5-Part Case Study Architecture */}
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-12 px-6 py-14 md:grid-cols-12 md:px-10">
        {/* Left Column: Concept, Creative Direction, Production Approach */}
        <div className="space-y-10 md:col-span-7">
          <div className="border-t border-[#171717] pt-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
              01 // CONCEPT
            </p>
            <p className="mt-3 text-base leading-relaxed text-[#EAE8E3]/92">
              {work.concept}
            </p>
          </div>

          <div className="border-t border-[#171717] pt-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
              02 // CREATIVE DIRECTION
            </p>
            <p className="mt-3 text-base leading-relaxed text-[#A7A7A7]">
              {work.creativeDirection}
            </p>
          </div>

          <div className="border-t border-[#171717] pt-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
              04 // FINAL VISUALS
            </p>
            <p className="mt-3 text-base leading-relaxed text-[#A7A7A7]">
              {work.finalVisuals}
            </p>
          </div>

          <div className="border-t border-[#171717] pt-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
              05 // PRODUCTION APPROACH
            </p>
            <p className="mt-3 text-base leading-relaxed text-[#A7A7A7]">
              {work.productionApproach}
            </p>
          </div>
        </div>

        {/* Right Column: Visual Exploration Frame + Deliverables */}
        <div className="space-y-8 md:col-span-5">
          <div className="border-t border-[#171717] pt-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
              03 // VISUAL EXPLORATION
            </p>
            <div className="relative mt-4 aspect-[4/3] w-full overflow-hidden border border-[#171717] bg-[#0A0A0A]">
              <Image
                src={work.secondaryImage}
                alt={`${work.title} — Secondary visual exploration`}
                fill
                sizes="(max-width: 768px) 100vw, 450px"
                className="object-cover"
              />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#A7A7A7]">
              {work.visualExploration}
            </p>
          </div>

          <div className="border-t border-[#171717] pt-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
              SPECULATIVE DELIVERABLES
            </p>
            <ul className="mt-4 space-y-2.5">
              {work.deliverables.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 font-mono text-xs text-[#EAE8E3]"
                >
                  <span className="h-1 w-1 bg-[#A7A7A7]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[#171717] pt-6">
            {onInquire ? (
              <button
                type="button"
                onClick={() => onInquire(work.title)}
                className="inline-flex w-full items-center justify-center gap-3 border border-[#EAE8E3] bg-[#EAE8E3] px-6 py-4 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#050505] transition-colors hover:bg-transparent hover:text-[#EAE8E3]"
              >
                <span>COMMISSION THIS DIRECTION</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            ) : (
              <Link
                href="/#contact"
                className="inline-flex w-full items-center justify-center gap-3 border border-[#EAE8E3] bg-[#EAE8E3] px-6 py-4 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#050505] transition-colors hover:bg-transparent hover:text-[#EAE8E3]"
              >
                <span>START A PROJECT</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
