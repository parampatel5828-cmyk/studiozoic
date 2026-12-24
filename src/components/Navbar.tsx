"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { siteConfig } from "@/config/site";
import { StudioEmblem } from "./StudioEmblem";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 36);
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const ids = ["work", "services", "studio", "contact"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollPercent = Math.round(progress * 100)
    .toString()
    .padStart(2, "0");

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? "bg-[#050505]/82 backdrop-blur-xl border-b border-[#171717]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 md:px-12">
          {/* Left: Emblem + Wordmark */}
          <a
            href="#top"
            className="group flex items-center gap-3 text-[#EAE8E3]"
          >
            <StudioEmblem
              className="h-6 w-6 transition-transform duration-500 group-hover:rotate-45"
            />
            <span className="font-display text-sm font-bold tracking-[0.24em]">
              {siteConfig.name}
            </span>
          </a>

          {/* Center-Right Floating Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-9 md:flex"
          >
            {siteConfig.nav.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`group relative py-1 font-mono text-[11px] uppercase tracking-[0.24em] transition-colors duration-300 ${
                    isActive
                      ? "text-[#EAE8E3]"
                      : "text-[#A7A7A7] hover:text-[#EAE8E3]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute right-0 bottom-0 left-0 h-[1px] origin-left bg-[#EAE8E3] transition-transform duration-300 ${
                      isActive
                        ? "scale-x-100"
                        : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Right: Animated Status Indicator + Telemetry */}
          <div className="hidden lg:flex items-center gap-5">
            <a
              href="#contact"
              className="flex items-center gap-2.5 border border-[#171717] bg-[#0A0A0A]/80 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7] transition-colors hover:border-[#353535] hover:text-[#EAE8E3]"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EAE8E3] opacity-55" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#EAE8E3]" />
              </span>
              <span>{siteConfig.availabilityStatus}</span>
            </a>

            <span className="w-10 text-right font-mono text-[10px] tracking-[0.18em] text-[#A7A7A7]/70">
              {scrollPercent}%
            </span>
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 items-center justify-center border border-[#171717] bg-[#0A0A0A]/90 text-[#EAE8E3] md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Scroll Progress Hairline */}
        <div aria-hidden="true" className="h-[1px] w-full bg-transparent">
          <div
            className="h-full origin-left bg-[#EAE8E3]/60 transition-transform duration-75"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </header>

      {/* Full-Screen Mobile Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-[#050505]/98 px-6 pt-24 pb-10 backdrop-blur-2xl md:hidden"
          >
            <div>
              <div className="mb-8 flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                <span className="h-2 w-2 rounded-full bg-[#EAE8E3]" />
                <span>{siteConfig.availabilityStatus}</span>
              </div>

              <nav aria-label="Mobile navigation" className="flex flex-col">
                {siteConfig.nav.map((item, idx) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-baseline justify-between border-b border-[#171717] py-5 font-display text-4xl font-bold tracking-tight text-[#EAE8E3] uppercase"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-xs text-[#A7A7A7]">
                      0{idx + 1}
                    </span>
                  </a>
                ))}
              </nav>
            </div>

            <div className="space-y-4 border-t border-[#171717] pt-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                {siteConfig.estLabel}
              </p>
              <a
                href="#contact"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center justify-center border border-[#EAE8E3] bg-[#EAE8E3] py-4 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#050505]"
              >
                START A PROJECT
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
