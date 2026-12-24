import { ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/config/site";
import { CHARACTER_DIALOGUES } from "@/data/characters";
import { StudioEmblem } from "./StudioEmblem";
import {
  CharacterSceneFrame,
  DirectorFigure,
  DisruptorCat,
} from "@/components/characters/StudioCharacters";

export function Footer() {
  return (
    <footer className="border-t border-[#171717] bg-[#050505] pt-20 pb-12">
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        {/* Closing Character Composition Banner */}
        <div className="mb-14 grid grid-cols-1 items-center gap-8 border border-[#171717] bg-[radial-gradient(ellipse_at_top_right,rgba(58,43,76,0.28),rgba(10,10,10,0.96)_60%)] p-6 md:grid-cols-12 md:p-10">
          <div className="md:col-span-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#D99B52]">
              THE DIRECTOR × THE DISRUPTOR
            </p>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,4vw,3.4rem)] font-extrabold leading-[0.96] tracking-tight text-[#EAE8E3] uppercase">
              {CHARACTER_DIALOGUES.footerLine}
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#A7A7A7]">
              Two contrasting minds behind every frame—balancing midnight
              creative precision with untamed experimentation.
            </p>
          </div>

          <div className="flex items-end justify-center gap-6 md:col-span-5 md:justify-end">
            <div className="flex items-end gap-2">
              <DirectorFigure height={164} interactive={false} />
              <DisruptorCat variant="sitting" size={68} interactive={false} />
            </div>
            <div className="hidden sm:block w-32 overflow-hidden border border-[#3A2B4C]/70 bg-[#050505]">
              <CharacterSceneFrame
                src="/characters/scene-fridge.jpg"
                alt="The Director and The Disruptor together in midnight-blue light"
                aspectClass="aspect-[4/5]"
                vignette={false}
              />
            </div>
          </div>
        </div>

        {/* Wordmark, Statement & Animated Chrome Emblem */}
        <div className="flex flex-col justify-between gap-10 border-b border-[#171717] pb-14 lg:flex-row lg:items-end">
          <div className="flex items-start gap-6">
            <div className="hidden sm:flex h-16 w-16 shrink-0 items-center justify-center border border-[#171717] bg-[#0A0A0A]">
              <StudioEmblem className="h-10 w-10" animated />
            </div>

            <div>
              <p className="font-display text-[clamp(1.85rem,6.5vw,3.75rem)] font-extrabold tracking-tight text-[#EAE8E3] uppercase">
                {siteConfig.name}
                <sup className="ml-1 font-mono text-base text-[#A7A7A7]">®</sup>
              </p>
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.28em] text-[#A7A7A7]">
                &ldquo;{siteConfig.tagline}&rdquo;
              </p>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 gap-x-10 gap-y-5 sm:flex sm:flex-wrap sm:items-center sm:gap-9"
          >
            {siteConfig.contact.instagramUrl ? (
              <a
                href={siteConfig.contact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
              >
                <span>Instagram</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <span
                title="Instagram channel managed via studio configuration"
                className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A7A7]/45"
              >
                Instagram (Pending)
              </span>
            )}

            {siteConfig.contact.email ? (
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
              >
                <span>Email</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <a
                href="#contact"
                className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
              >
                Email Inquiry
              </a>
            )}

            <a
              href="#work"
              className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
            >
              Work
            </a>

            <a
              href="#services"
              className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
            >
              Services
            </a>

            <a
              href="#contact"
              className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A7A7] transition-colors hover:text-[#EAE8E3]"
            >
              Contact
            </a>
          </nav>
        </div>

        {/* Bottom Copyright Row */}
        <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/70">
            {siteConfig.copyright}
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/60">
            {siteConfig.estLabel}
          </p>
        </div>
      </div>
    </footer>
  );
}
