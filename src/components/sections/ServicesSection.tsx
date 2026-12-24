"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Plus, Minus } from "lucide-react";
import { SERVICES, type ServiceItem } from "@/data/studio";
import { useCanRender3D } from "@/lib/webgl";
import {
  DirectorFigure,
  DisruptorCat,
} from "@/components/characters/StudioCharacters";

function ServiceStageFallback({ mode }: { mode: ServiceItem["mode"] }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0A0A0A] p-8">
      <div className="text-center">
        <div className="mx-auto h-36 w-36 rounded-full border border-[#353535] bg-[radial-gradient(circle_at_35%_35%,rgba(234,232,227,0.22),rgba(10,10,10,0.95)_70%)]" />
        <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#A7A7A7]">
          UNIVERSE // {mode.toUpperCase()}
        </p>
      </div>
    </div>
  );
}

const ServiceDimensionScene = dynamic(
  () =>
    import("@/scenes/ServiceDimensionScene").then((mod) => ({
      default: mod.ServiceDimensionScene,
    })),
  {
    ssr: false,
    loading: () => <ServiceStageFallback mode="ugc" />,
  }
);

interface ServicesSectionProps {
  onSelectService?: (serviceTitle: string) => void;
}

export function ServicesSection({ onSelectService }: ServicesSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedId, setExpandedId] = useState<string>(SERVICES[0].id);
  const { checked, supported, reducedMotion } = useCanRender3D();

  const activeService = SERVICES[activeIndex] ?? SERVICES[0];
  const show3D = checked && supported && !reducedMotion;

  const handleSelectPanel = (index: number, id: string) => {
    setActiveIndex(index);
    setExpandedId((prev) => (prev === id ? "" : id));
  };

  const handleCommission = (serviceTitle: string) => {
    onSelectService?.(serviceTitle);
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="services"
      className="relative border-t border-[#171717] bg-[#050505] py-28 md:py-40"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        {/* Header */}
        <div className="mb-16 flex flex-col justify-between gap-6 border-b border-[#171717] pb-8 md:flex-row md:items-end">
          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
              03 / THE SERVICE DIMENSION
            </p>
            <h2 className="font-display text-[clamp(2.2rem,5.4vw,5rem)] font-extrabold leading-[0.94] tracking-tight text-[#EAE8E3] uppercase">
              WE TURN IDEAS INTO
              <br />
              <span className="text-stroke-ivory">VISUAL CULTURE.</span>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 border border-[#141A31] bg-[#0A0A0A] px-3.5 py-2">
              <DirectorFigure height={64} interactive={false} />
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#EAE8E3]">
                  THE DIRECTOR
                </p>
                <p className="text-[11px] text-[#A7A7A7]">
                  Precision &amp; Production
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 border border-[#3A2B4C] bg-[#0A0A0A] px-3.5 py-2">
              <DisruptorCat variant="sitting" size={48} interactive={false} />
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#D99B52]">
                  THE DISRUPTOR
                </p>
                <p className="text-[11px] text-[#A7A7A7]">
                  Chaos &amp; Experimentation
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Morphing 3D Service Viewport */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div
                data-cursor="3D UNIVERSE"
                className="relative h-[320px] w-full overflow-hidden border border-[#171717] bg-[#0A0A0A] md:h-[460px]"
              >
                {show3D ? (
                  <ServiceDimensionScene mode={activeService.mode} />
                ) : (
                  <ServiceStageFallback mode={activeService.mode} />
                )}

                <div className="pointer-events-none absolute inset-x-5 top-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                  <span>{activeService.index}</span>
                  <span>{activeService.universe}</span>
                </div>

                <div className="pointer-events-none absolute inset-x-5 bottom-4 flex items-center justify-between border-t border-[#171717] pt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EAE8E3]/80">
                  <span>{activeService.telemetry}</span>
                  <span className="text-[#D99B52]">
                    {activeIndex < 2 ? "LEAD // DIRECTOR" : "LEAD // DISRUPTOR"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Full-Width Expandable Service Panels */}
          <div className="divide-y divide-[#171717] border-t border-b border-[#171717] lg:col-span-7">
            {SERVICES.map((service, idx) => {
              const isSelected = activeIndex === idx;
              const isExpanded = expandedId === service.id;

              return (
                <article
                  key={service.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`transition-colors duration-500 ${
                    isSelected ? "bg-[#0A0A0A]" : "bg-transparent hover:bg-[#0A0A0A]/55"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectPanel(idx, service.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-start justify-between gap-6 px-5 py-8 text-left transition-colors focus:outline-none md:px-7 md:py-10"
                  >
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
                        {service.index} — {service.universe}
                      </span>
                      <h3
                        className={`mt-2 font-display text-[clamp(1.45rem,4.5vw,2.25rem)] font-bold tracking-tight uppercase transition-all duration-300 ${
                          isSelected
                            ? "text-[#EAE8E3] translate-x-1"
                            : "text-[#EAE8E3]/65"
                        }`}
                      >
                        {service.title}
                      </h3>
                      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A7A7A7] md:text-base">
                        {service.description}
                      </p>
                    </div>

                    <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center border border-[#353535] text-[#EAE8E3]">
                      {isExpanded ? (
                        <Minus className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={
                          reducedMotion
                            ? false
                            : { height: 0, opacity: 0 }
                        }
                        animate={{ height: "auto", opacity: 1 }}
                        exit={
                          reducedMotion
                            ? undefined
                            : { height: 0, opacity: 0 }
                        }
                        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-[#171717] px-5 pt-6 pb-8 md:px-7">
                          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                                VISUAL DIRECTION
                              </p>
                              <p className="mt-2 text-sm leading-relaxed text-[#EAE8E3]/90">
                                {service.visualDirection}
                              </p>
                            </div>

                            <div>
                              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                                PRODUCTION SCOPE
                              </p>
                              <ul className="mt-2 space-y-1.5">
                                {service.capabilities.map((cap) => (
                                  <li
                                    key={cap}
                                    className="flex items-start gap-2 text-xs text-[#A7A7A7]"
                                  >
                                    <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#EAE8E3]/70" />
                                    <span>{cap}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#171717] pt-5">
                            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
                              {service.telemetry}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleCommission(service.title)}
                              className="inline-flex items-center gap-2 border border-[#EAE8E3] bg-[#EAE8E3] px-5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#050505] transition-colors hover:bg-transparent hover:text-[#EAE8E3]"
                            >
                              <span>COMMISSION {service.title}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
