"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CHARACTER_DIALOGUES,
  CHARACTER_PROFILES,
} from "@/data/characters";
import { usePrefersReducedMotion } from "@/lib/webgl";
import {
  CharacterSceneFrame,
  DirectorFigure,
  DisruptorCat,
} from "@/components/characters/StudioCharacters";

export function CharactersIntroSection() {
  const [hoveredChar, setHoveredChar] = useState<
    "director" | "disruptor" | null
  >(null);
  const [runningStudio, setRunningStudio] = useState<"director" | "disruptor">(
    "director"
  );
  const reducedMotion = usePrefersReducedMotion();

  const director = CHARACTER_PROFILES.director;
  const disruptor = CHARACTER_PROFILES.disruptor;
  const activeRunner =
    runningStudio === "director" ? director : disruptor;

  return (
    <section
      id="characters"
      className="relative overflow-hidden border-t border-[#171717] bg-[#050505] py-28 md:py-40"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(20,26,49,0.42),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(58,43,76,0.34),transparent_58%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="mb-16 flex flex-col justify-between gap-6 border-b border-[#171717] pb-8 md:flex-row md:items-end">
          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
              THE DIRECTOR × THE DISRUPTOR
            </p>
            <h2 className="font-display text-[clamp(2rem,5.4vw,4.9rem)] font-extrabold leading-[0.94] tracking-tight text-[#EAE8E3] uppercase">
              MEET OUR LITTLE
              <br />
              <span className="text-stroke-ivory">NIGHTMARES.</span>
            </h2>
          </div>

          <div className="max-w-md space-y-2 md:text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#D99B52]">
              {CHARACTER_DIALOGUES.finalStatement}
            </p>
            <p className="text-sm leading-relaxed text-[#A7A7A7]">
              Original Studiozoic personalities. One obsessed with discipline
              and precision—the other trying to derail the plan into something
              better.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* LEFT — THE DIRECTOR */}
          <article
            onMouseEnter={() => setHoveredChar("director")}
            onMouseLeave={() => setHoveredChar(null)}
            className={`group relative border p-6 transition-all duration-500 md:p-8 lg:col-span-6 ${
              hoveredChar === "director"
                ? "border-[#EAE8E3]/45 bg-[#141A31]/35"
                : "border-[#171717] bg-[#0A0A0A]/90"
            }`}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_45%_25%,rgba(234,232,227,0.12),rgba(20,26,49,0.28)_50%,transparent_75%)] transition-opacity duration-500 ${
                hoveredChar === "director" ? "opacity-100" : "opacity-30"
              }`}
            />

            <div className="relative z-10">
              <div className="mb-5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em]">
                <span className="text-[#EAE8E3]">{director.code}</span>
                <span className="text-[#A7A7A7]">{director.archetype}</span>
              </div>

              <div className="relative border border-[#171717] bg-[#050505]">
                <CharacterSceneFrame
                  src={director.artwork}
                  alt={director.alt}
                  aspectClass="aspect-[4/5]"
                  showDeskBlink
                />
                <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between bg-[#050505]/78 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[#EAE8E3] backdrop-blur-sm">
                  <span>CONTROL // DEADPAN</span>
                  <span>
                    {hoveredChar === "director"
                      ? "DIRECTOR: OBSERVING."
                      : "ORIGINAL ARTWORK"}
                  </span>
                </div>
              </div>

              <div className="mt-7">
                <h3
                  className={`font-display text-3xl font-extrabold tracking-tight uppercase transition-all duration-300 md:text-4xl ${
                    hoveredChar === "director"
                      ? "translate-x-1 text-[#EAE8E3]"
                      : "text-[#EAE8E3]/90"
                  }`}
                >
                  {director.name}
                </h3>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#D99B52]/90">
                  {director.introHeadline}
                </p>

                <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#A7A7A7] md:text-base">
                  {director.paragraphs.map((p) => (
                    <p key={p} className="text-[#EAE8E3]/90">
                      {p}
                    </p>
                  ))}
                  <p className="border-l border-[#3A2B4C] pl-3 text-xs italic text-[#A7A7A7]">
                    {director.wittyFootnote}
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* RIGHT — THE DISRUPTOR */}
          <article
            onMouseEnter={() => setHoveredChar("disruptor")}
            onMouseLeave={() => setHoveredChar(null)}
            className={`group relative border p-6 transition-all duration-500 md:p-8 lg:col-span-6 ${
              hoveredChar === "disruptor"
                ? "border-[#D99B52]/55 bg-[#3A2B4C]/28"
                : "border-[#171717] bg-[#0A0A0A]/90"
            }`}
          >
            <div className="pointer-events-none absolute -top-9 right-8 z-30">
              <DisruptorCat
                variant="perched"
                size={132}
                interactive={false}
              />
            </div>

            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_75%,rgba(217,155,82,0.12),rgba(58,43,76,0.28)_48%,transparent_75%)] transition-opacity duration-500 ${
                hoveredChar === "disruptor" ? "opacity-100" : "opacity-30"
              }`}
            />

            <div className="relative z-10">
              <div className="mb-5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em]">
                <span className="text-[#EAE8E3]">{disruptor.code}</span>
                <span className="text-[#A7A7A7]">{disruptor.archetype}</span>
              </div>

              <div className="relative border border-[#171717] bg-[#050505]">
                <CharacterSceneFrame
                  src={disruptor.artwork}
                  alt={disruptor.alt}
                  aspectClass="aspect-[4/5]"
                />
                <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between bg-[#050505]/78 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[#EAE8E3] backdrop-blur-sm">
                  <span>CHAOS // CURIOUS</span>
                  <span>
                    {hoveredChar === "disruptor"
                      ? "DISRUPTOR: *TWITCHES TAIL*"
                      : "ORIGINAL ARTWORK"}
                  </span>
                </div>
              </div>

              <div className="mt-7">
                <h3
                  className={`font-display text-3xl font-extrabold tracking-tight uppercase transition-all duration-300 md:text-4xl ${
                    hoveredChar === "disruptor"
                      ? "-rotate-1 text-[#EAE8E3]"
                      : "text-[#EAE8E3]/90"
                  }`}
                >
                  {disruptor.name}
                </h3>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#D99B52]/90">
                  {disruptor.introHeadline}
                </p>

                <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#A7A7A7] md:text-base">
                  {disruptor.paragraphs.map((p) => (
                    <p key={p} className="text-[#EAE8E3]/90">
                      {p}
                    </p>
                  ))}
                  <p className="border-l border-[#D99B52]/55 pl-3 text-xs italic text-[#A7A7A7]">
                    {disruptor.wittyFootnote}
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>

        {/* Interactive Exhibition Experience: "WHO'S RUNNING THIS STUDIO?" */}
        <div className="mt-16 border border-[#171717] bg-[#0A0A0A]">
          <div className="flex flex-col justify-between gap-4 border-b border-[#171717] px-6 py-6 md:flex-row md:items-center md:px-10">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#A7A7A7]">
                INTERACTIVE CHARACTER EXHIBITION
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#EAE8E3] uppercase md:text-3xl">
                {CHARACTER_DIALOGUES.interactivePrompt}
              </h3>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setRunningStudio("director")}
                className={`border px-5 py-3 font-mono text-[11px] uppercase tracking-[0.22em] transition-all ${
                  runningStudio === "director"
                    ? "border-[#EAE8E3] bg-[#EAE8E3] text-[#050505]"
                    : "border-[#353535] bg-[#050505] text-[#A7A7A7] hover:border-[#EAE8E3] hover:text-[#EAE8E3]"
                }`}
              >
                THE DIRECTOR
              </button>
              <button
                type="button"
                onClick={() => setRunningStudio("disruptor")}
                className={`border px-5 py-3 font-mono text-[11px] uppercase tracking-[0.22em] transition-all ${
                  runningStudio === "disruptor"
                    ? "border-[#D99B52] bg-[#3A2B4C] text-[#EAE8E3]"
                    : "border-[#353535] bg-[#050505] text-[#A7A7A7] hover:border-[#D99B52] hover:text-[#EAE8E3]"
                }`}
              >
                THE DISRUPTOR
              </button>
            </div>
          </div>

          <div
            className={`relative grid grid-cols-1 items-center gap-8 overflow-hidden px-6 py-10 transition-colors duration-700 md:px-10 lg:grid-cols-12 ${
              runningStudio === "director"
                ? "bg-[radial-gradient(circle_at_25%_50%,rgba(20,26,49,0.48),#0A0A0A_70%)]"
                : "bg-[radial-gradient(circle_at_75%_50%,rgba(58,43,76,0.45),#0A0A0A_70%)]"
            }`}
          >
            <div className="lg:col-span-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={runningStudio}
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#D99B52]">
                    {activeRunner.code} — ACTIVE STUDIO CONTROL
                  </p>
                  <p className="mt-4 font-display text-[clamp(1.6rem,3.8vw,3.3rem)] font-extrabold leading-[1.02] tracking-tight text-[#EAE8E3] uppercase">
                    &ldquo;{activeRunner.mantra}&rdquo;
                  </p>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A7A7A7]">
                    {activeRunner.paragraphs.join(" ")}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {activeRunner.traits.map((trait) => (
                      <span
                        key={trait}
                        className="border border-[#171717] bg-[#050505]/80 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EAE8E3]/80"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="relative flex min-h-[250px] items-center justify-center lg:col-span-4">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-6 rounded-full blur-2xl ${
                  runningStudio === "director"
                    ? "bg-[radial-gradient(circle,rgba(36,46,84,0.65),transparent_70%)]"
                    : "bg-[radial-gradient(circle,rgba(78,52,102,0.58),transparent_70%)]"
                }`}
              />
              {runningStudio === "director" ? (
                <DirectorFigure height={255} label="PRECISION LOCKED" />
              ) : (
                <DisruptorCat
                  variant="sitting"
                  size={150}
                  label="RULES IGNORED"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
