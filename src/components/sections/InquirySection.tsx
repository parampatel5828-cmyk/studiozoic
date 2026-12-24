"use client";

import dynamic from "next/dynamic";
import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowUpRight, Check } from "lucide-react";
import { siteConfig } from "@/config/site";
import { BUDGET_OPTIONS, SERVICE_OPTIONS } from "@/data/studio";
import { useCanRender3D } from "@/lib/webgl";
import {
  validateContactPayload,
  type ContactValidationErrors,
} from "@/lib/validation";
import { CharacterSceneFrame } from "@/components/characters/StudioCharacters";

const InquiryArchitectureScene = dynamic(
  () =>
    import("@/scenes/InquiryArchitectureScene").then((mod) => ({
      default: mod.InquiryArchitectureScene,
    })),
  { ssr: false }
);

interface InquirySectionProps {
  service: string;
  onServiceChange: (value: string) => void;
  requirements: string;
  onRequirementsChange: (value: string) => void;
}

type SubmissionState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "unconfigured"; message: string }
  | { status: "error"; message: string };

export function InquirySection({
  service,
  onServiceChange,
  requirements,
  onRequirementsChange,
}: InquirySectionProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [budget, setBudget] = useState<string>(BUDGET_OPTIONS[0]);
  const [website, setWebsite] = useState(""); // Honeypot
  const [errors, setErrors] = useState<ContactValidationErrors>({});
  const [submission, setSubmission] = useState<SubmissionState>({
    status: "idle",
  });

  const { checked, supported, reducedMotion } = useCanRender3D();
  const show3D = checked && supported && !reducedMotion;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmission({ status: "idle" });

    const validation = validateContactPayload({
      name,
      email,
      company,
      service,
      requirements,
      budget,
      website,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setSubmission({
        status: "error",
        message: "Please review the highlighted fields before transmitting.",
      });
      return;
    }

    setErrors({});
    setSubmission({ status: "submitting" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        message?: string;
        errors?: ContactValidationErrors;
      };

      if (response.ok && body.ok) {
        setSubmission({
          status: "success",
          message:
            body.message ||
            "Your inquiry has been transmitted to Studiozoic.",
        });
        setName("");
        setEmail("");
        setCompany("");
        setBudget(BUDGET_OPTIONS[0]);
        onRequirementsChange("");
        return;
      }

      if (body.errors) {
        setErrors(body.errors);
      }

      if (body.code === "TRANSPORT_UNCONFIGURED") {
        setSubmission({
          status: "unconfigured",
          message:
            body.message ||
            "Your brief passed validation, but server email delivery is not configured yet.",
        });
        return;
      }

      setSubmission({
        status: "error",
        message:
          body.message ||
          "Unable to send your inquiry right now. Please try again.",
      });
    } catch {
      setSubmission({
        status: "error",
        message:
          "Network error reaching /api/contact. Please verify your connection and retry.",
      });
    }
  };

  const hasDirectEmail = Boolean(siteConfig.contact.email);
  const hasInstagram = Boolean(siteConfig.contact.instagramUrl);

  return (
    <section
      id="contact"
      className="relative overflow-hidden border-t border-[#171717] bg-[#050505] py-28 md:py-44"
    >
      {/* Dark Architectural 3D Background */}
      {show3D && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-75"
        >
          <InquiryArchitectureScene />
        </div>
      )}

      {/* Atmospheric contrast veil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#050505]/85 via-[#050505]/70 to-[#050505]/95"
      />

      <div className="relative z-20 mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-20">
          {/* Left Editorial Statement */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
                07 / PROJECT INQUIRY
              </p>
              <h2 className="font-display text-[clamp(2.4rem,5.2vw,4.9rem)] font-extrabold leading-[0.94] tracking-tight text-[#EAE8E3] uppercase">
                WHAT SHOULD
                <br />
                WE CREATE
                <br />
                <span className="text-stroke-ivory">NEXT?</span>
              </h2>
              <div className="mt-8 max-w-md space-y-3 text-base leading-relaxed text-[#A7A7A7] md:text-lg">
                <p>
                  Have an ambitious idea, a product, or a vision worth bringing
                  to life?
                </p>
                <p className="text-[#EAE8E3]">
                  Let&apos;s make something unexpected.
                </p>
              </div>
            </div>

            <div className="mt-10 border border-[#171717] bg-[#0A0A0A]/85 p-4">
              <div className="flex items-center gap-5">
                <div className="w-24 shrink-0 overflow-hidden border border-[#171717]">
                  <CharacterSceneFrame
                    src="/characters/scene-desk.jpg"
                    alt="The Director and The Disruptor working together at the studio desk"
                    aspectClass="aspect-[4/5]"
                    vignette={false}
                  />
                </div>
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#D99B52]">
                    CONTROL × CHAOS // INBOX OPEN
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A7A7A7]">
                    Send your brief. The Director reviews every detail; The
                    Disruptor immediately looks for a rule to bend.
                  </p>
                </div>
              </div>
            </div>

            {/* Configured Direct Channels Only (Never Fabricated) */}
            <div className="mt-8 border-t border-[#171717] pt-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
                DIRECT CHANNELS
              </p>

              {hasDirectEmail || hasInstagram ? (
                <div className="mt-4 space-y-4">
                  {siteConfig.contact.email && (
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
                        EMAIL
                      </span>
                      <a
                        href={`mailto:${siteConfig.contact.email}`}
                        className="mt-1 inline-flex items-center gap-2 text-base text-[#EAE8E3] transition-colors hover:text-[#A7A7A7]"
                      >
                        <span>{siteConfig.contact.email}</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </div>
                  )}

                  {siteConfig.contact.instagramUrl && (
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
                        INSTAGRAM
                      </span>
                      <a
                        href={siteConfig.contact.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-2 text-base text-[#EAE8E3] transition-colors hover:text-[#A7A7A7]"
                      >
                        <span>
                          {siteConfig.contact.instagramHandle || "Instagram"}
                        </span>
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A7A7A7]">
                  Direct email and social links are managed through central
                  studio configuration. Submit your brief here to initiate a
                  project conversation.
                </p>
              )}
            </div>
          </div>

          {/* Right Inquiry Console */}
          <div className="lg:col-span-7">
            <div className="border border-[#171717] bg-[#0A0A0A]/92 p-6 backdrop-blur-md sm:p-10 md:p-12">
              <div className="mb-8 flex items-center justify-between border-b border-[#171717] pb-5">
                <span className="font-mono text-xs uppercase tracking-[0.26em] text-[#EAE8E3]">
                  START A PROJECT
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]">
                  COMMISSION BRIEF
                </span>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-7">
                {/* Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="inquiry-website">Website</label>
                  <input
                    id="inquiry-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="inquiry-name"
                      className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]"
                    >
                      Name *
                    </label>
                    <input
                      id="inquiry-name"
                      name="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) {
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder="Your name"
                      aria-invalid={Boolean(errors.name)}
                      className="mt-2.5 w-full border-b border-[#171717] bg-transparent py-3 text-sm text-[#EAE8E3] placeholder:text-[#A7A7A7]/40 transition-colors focus:border-[#EAE8E3] focus:outline-none"
                    />
                    {errors.name && (
                      <p className="mt-2 font-mono text-[11px] text-[#EAE8E3]/80">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-email"
                      className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]"
                    >
                      Email *
                    </label>
                    <input
                      id="inquiry-email"
                      name="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) {
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      placeholder="you@brand.com"
                      aria-invalid={Boolean(errors.email)}
                      className="mt-2.5 w-full border-b border-[#171717] bg-transparent py-3 text-sm text-[#EAE8E3] placeholder:text-[#A7A7A7]/40 transition-colors focus:border-[#EAE8E3] focus:outline-none"
                    />
                    {errors.email && (
                      <p className="mt-2 font-mono text-[11px] text-[#EAE8E3]/80">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="inquiry-company"
                      className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]"
                    >
                      Brand / Company *
                    </label>
                    <input
                      id="inquiry-company"
                      name="company"
                      type="text"
                      required
                      value={company}
                      onChange={(e) => {
                        setCompany(e.target.value);
                        if (errors.company) {
                          setErrors((prev) => ({ ...prev, company: undefined }));
                        }
                      }}
                      placeholder="Brand or studio name"
                      aria-invalid={Boolean(errors.company)}
                      className="mt-2.5 w-full border-b border-[#171717] bg-transparent py-3 text-sm text-[#EAE8E3] placeholder:text-[#A7A7A7]/40 transition-colors focus:border-[#EAE8E3] focus:outline-none"
                    />
                    {errors.company && (
                      <p className="mt-2 font-mono text-[11px] text-[#EAE8E3]/80">
                        {errors.company}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-budget"
                      className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]"
                    >
                      Estimated Budget (Optional)
                    </label>
                    <select
                      id="inquiry-budget"
                      name="budget"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="mt-2.5 w-full border-b border-[#171717] bg-[#0A0A0A] py-3 text-sm text-[#EAE8E3] transition-colors focus:border-[#EAE8E3] focus:outline-none"
                    >
                      {BUDGET_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-[#0A0A0A]">
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Service Required Selector */}
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                    Service Required *
                  </span>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SERVICE_OPTIONS.map((option) => {
                      const active = service === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => {
                            onServiceChange(option);
                            if (errors.service) {
                              setErrors((prev) => ({
                                ...prev,
                                service: undefined,
                              }));
                            }
                          }}
                          className={`border px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors ${
                            active
                              ? "border-[#EAE8E3] bg-[#EAE8E3] text-[#050505]"
                              : "border-[#171717] bg-[#050505] text-[#A7A7A7] hover:border-[#353535] hover:text-[#EAE8E3]"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  {errors.service && (
                    <p className="mt-2 font-mono text-[11px] text-[#EAE8E3]/80">
                      {errors.service}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-requirements"
                    className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]"
                  >
                    Project Description *
                  </label>
                  <textarea
                    id="inquiry-requirements"
                    name="requirements"
                    rows={5}
                    required
                    value={requirements}
                    onChange={(e) => {
                      onRequirementsChange(e.target.value);
                      if (errors.requirements) {
                        setErrors((prev) => ({
                          ...prev,
                          requirements: undefined,
                        }));
                      }
                    }}
                    placeholder="Share your product, visual direction ambition, target platforms, and timeline."
                    aria-invalid={Boolean(errors.requirements)}
                    className="mt-2.5 w-full resize-y border-b border-[#171717] bg-transparent py-3 text-sm leading-relaxed text-[#EAE8E3] placeholder:text-[#A7A7A7]/40 transition-colors focus:border-[#EAE8E3] focus:outline-none"
                  />
                  {errors.requirements && (
                    <p className="mt-2 font-mono text-[11px] text-[#EAE8E3]/80">
                      {errors.requirements}
                    </p>
                  )}
                </div>

                {/* Status Notification Banner */}
                {submission.status !== "idle" &&
                  submission.status !== "submitting" && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex items-start gap-3 border border-[#353535] bg-[#050505] p-4 text-xs leading-relaxed text-[#EAE8E3]"
                    >
                      {submission.status === "success" ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#EAE8E3]" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A7A7A7]" />
                      )}
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]">
                          {submission.status === "success"
                            ? "TRANSMISSION CONFIRMED"
                            : submission.status === "unconfigured"
                            ? "VALIDATED // DELIVERY NOT CONFIGURED"
                            : "SUBMISSION ATTENTION"}
                        </p>
                        <p className="mt-1">{submission.message}</p>
                      </div>
                    </div>
                  )}

                <div className="flex flex-col justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
                    SERVER VALIDATED // /API/CONTACT
                  </span>

                  <button
                    type="submit"
                    disabled={submission.status === "submitting"}
                    data-cursor="TRANSMIT"
                    className="group inline-flex items-center justify-center gap-3 border border-[#EAE8E3] bg-[#EAE8E3] px-8 py-4 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[#050505] transition-all duration-300 hover:bg-transparent hover:text-[#EAE8E3] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>
                      {submission.status === "submitting"
                        ? "TRANSMITTING..."
                        : "START A PROJECT"}
                    </span>
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
