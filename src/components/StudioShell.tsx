"use client";

import { useState } from "react";
import { SERVICE_OPTIONS } from "@/data/studio";
import { CustomCursor } from "./CustomCursor";
import { GrainOverlay } from "./GrainOverlay";
import { Navbar } from "./Navbar";
import { HeroSection } from "./hero/HeroSection";
import { CharactersIntroSection } from "./sections/CharactersIntroSection";
import { ManifestoSection } from "./sections/ManifestoSection";
import { WorkGallerySection } from "./sections/WorkGallerySection";
import { ServicesSection } from "./sections/ServicesSection";
import { LabSection } from "./sections/LabSection";
import { ProcessSection } from "./sections/ProcessSection";
import { StudioIdentitySection } from "./sections/StudioIdentitySection";
import { InquirySection } from "./sections/InquirySection";
import { Footer } from "./Footer";
import { CharacterEdgeObserver } from "./characters/CharacterEdgeObserver";

export function StudioShell() {
  const [selectedService, setSelectedService] = useState<string>(
    SERVICE_OPTIONS[0]
  );
  const [requirements, setRequirements] = useState("");

  const handleSelectService = (serviceTitle: string) => {
    const matched = SERVICE_OPTIONS.find(
      (opt) => opt.toLowerCase() === serviceTitle.toLowerCase()
    );
    if (matched) {
      setSelectedService(matched);
    }
    setRequirements((prev) => {
      const prefix = `[Service: ${serviceTitle}]`;
      if (prev.includes(prefix)) return prev;
      return prev.trim() ? `${prefix}\n\n${prev}` : `${prefix} — `;
    });
  };

  const handleInquireWork = (workContext: string) => {
    setRequirements((prev) => {
      const prefix = `[${workContext}]`;
      if (prev.includes(prefix)) return prev;
      return prev.trim() ? `${prefix}\n\n${prev}` : `${prefix} — `;
    });
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#050505] text-[#EAE8E3]">
      <CustomCursor />
      <GrainOverlay />
      <Navbar />
      <CharacterEdgeObserver />
      <main>
        <HeroSection />
        <CharactersIntroSection />
        <ManifestoSection />
        <WorkGallerySection onInquireWork={handleInquireWork} />
        <ServicesSection onSelectService={handleSelectService} />
        <LabSection />
        <ProcessSection />
        <StudioIdentitySection />
        <InquirySection
          service={selectedService}
          onServiceChange={setSelectedService}
          requirements={requirements}
          onRequirementsChange={setRequirements}
        />
      </main>
      <Footer />
    </div>
  );
}
