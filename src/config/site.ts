export interface SiteConfig {
  readonly name: string;
  readonly title: string;
  readonly estLabel: string;
  readonly tagline: string;
  readonly heroHeadline: string;
  readonly altStatement: string;
  readonly manifestoPillars: string;
  readonly availabilityStatus: string;
  readonly description: string;
  readonly url: string;
  readonly contact: {
    readonly email: string | null;
    readonly instagramUrl: string | null;
    readonly instagramHandle: string | null;
  };
  readonly nav: ReadonlyArray<{
    readonly id: string;
    readonly label: string;
    readonly href: string;
  }>;
  readonly copyright: string;
}

function cleanEnvValue(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function resolveSiteUrl(): string {
  const explicit = cleanEnvValue(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit.replace(/\/$/, "");

  const vercelProd = cleanEnvValue(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (vercelProd) return `https://${vercelProd}`;

  const vercelUrl = cleanEnvValue(process.env.VERCEL_URL);
  if (vercelUrl) return `https://${vercelUrl}`;

  return "https://studiozoic.com";
}

export const siteConfig: SiteConfig = {
  name: "STUDIOZOIC",
  title: "STUDIOZOIC® — Independent AI Creative Studio",
  estLabel: "INDEPENDENT CREATIVE TECHNOLOGY STUDIO / EST. 2026",
  tagline: "CREATIVITY WITHOUT CONVENTION.",
  heroHeadline: "WE CREATE WHAT DOESN'T EXIST YET.",
  altStatement: "REALITY IS JUST THE STARTING POINT.",
  manifestoPillars: "WE DON'T FOLLOW VISUAL LANGUAGE. WE INVENT IT.",
  availabilityStatus: "AVAILABLE FOR SELECT PROJECTS",
  description:
    "An independent AI-powered creative studio creating unconventional visual advertising, cinematic product films, and next-generation creative experiences.",
  url: resolveSiteUrl(),
  contact: {
    email: cleanEnvValue(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
    instagramUrl: cleanEnvValue(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
    instagramHandle: cleanEnvValue(process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE),
  },
  nav: [
    { id: "work", label: "WORK", href: "#work" },
    { id: "services", label: "SERVICES", href: "#services" },
    { id: "studio", label: "STUDIO", href: "#studio" },
    { id: "contact", label: "CONTACT", href: "#contact" },
  ],
  copyright: "© 2026 STUDIOZOIC. ALL RIGHTS RESERVED.",
};
