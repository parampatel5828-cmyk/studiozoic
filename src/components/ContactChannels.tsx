import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";

export function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export function LeadershipMinimalList() {
  return (
    <div className="mt-8 border-t border-[#171717] pt-6">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
        LEADERSHIP
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {siteConfig.leadership.map((member) => (
          <div key={member.name} className="border-l border-[#353535] pl-4">
            <p className="font-display text-lg font-bold tracking-tight text-[#EAE8E3] uppercase">
              {member.name}
            </p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
              {member.role}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DirectChannelsPanel() {
  return (
    <div className="mt-12 border-t border-[#171717] pt-8">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A7A7A7]">
        DIRECT CHANNELS
      </p>

      {/* Prominent Official Business Email */}
      <div className="mt-4">
        <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
          OFFICIAL EMAIL
        </span>
        <a
          href={`mailto:${siteConfig.contact.email}`}
          className="group mt-1.5 inline-flex min-h-[44px] items-center gap-2.5 text-lg font-medium tracking-tight text-[#EAE8E3] transition-colors hover:text-[#A7A7A7] break-all sm:text-xl"
        >
          <Mail className="h-4 w-4 shrink-0 text-[#A7A7A7] transition-colors group-hover:text-[#EAE8E3]" />
          <span>{siteConfig.contact.email}</span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#A7A7A7] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#EAE8E3]" />
        </a>
      </div>

      {/* Founder & Co-Founder Direct Lines */}
      <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#171717] pt-6 sm:grid-cols-2">
        {siteConfig.leadership.map((member) => (
          <div key={member.name}>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
              {member.role} — {member.name}
            </span>
            <a
              href={member.phoneHref}
              className="group mt-1 inline-flex min-h-[44px] items-center gap-2 font-mono text-sm tracking-[0.06em] text-[#EAE8E3] transition-colors hover:text-[#A7A7A7]"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#A7A7A7] transition-colors group-hover:text-[#EAE8E3]" />
              <span>{member.phone}</span>
            </a>
          </div>
        ))}
      </div>

      {/* Official Instagram */}
      <div className="mt-4 border-t border-[#171717] pt-5">
        <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/70">
          INSTAGRAM
        </span>
        <a
          href={siteConfig.contact.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-1 inline-flex min-h-[44px] items-center gap-2.5 font-mono text-xs uppercase tracking-[0.2em] text-[#EAE8E3] transition-colors hover:text-[#A7A7A7]"
        >
          <InstagramIcon className="h-4 w-4 shrink-0 text-[#A7A7A7] transition-colors group-hover:text-[#EAE8E3]" />
          <span>{siteConfig.contact.instagramHandle}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#A7A7A7] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#EAE8E3]" />
        </a>
      </div>
    </div>
  );
}

export function FooterContactAccess() {
  return (
    <div className="mt-10 grid grid-cols-1 gap-8 border-b border-[#171717] pb-10 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/70">
          EMAIL
        </span>
        <a
          href={`mailto:${siteConfig.contact.email}`}
          className="mt-2 inline-flex min-h-[44px] items-center gap-2 font-mono text-xs tracking-[0.08em] text-[#EAE8E3] transition-colors hover:text-[#A7A7A7] break-all"
        >
          <span>{siteConfig.contact.email}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </a>
      </div>

      {siteConfig.leadership.map((member) => (
        <div key={member.name}>
          <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/70">
            {member.name} — {member.role}
          </span>
          <a
            href={member.phoneHref}
            className="mt-2 inline-flex min-h-[44px] items-center gap-2 font-mono text-xs tracking-[0.08em] text-[#EAE8E3] transition-colors hover:text-[#A7A7A7]"
          >
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#A7A7A7]" />
            <span>{member.phone}</span>
          </a>
        </div>
      ))}

      <div>
        <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]/70">
          SOCIAL
        </span>
        <a
          href={siteConfig.contact.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-[44px] items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-[#EAE8E3] transition-colors hover:text-[#A7A7A7]"
        >
          <InstagramIcon className="h-4 w-4 shrink-0" />
          <span>{siteConfig.contact.instagramHandle}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </a>
      </div>
    </div>
  );
}
