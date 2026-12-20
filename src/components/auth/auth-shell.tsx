import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, KeyRound, ShieldCheck, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand";

export interface AuthHighlight {
  label: string;
  text: string;
}

const DEFAULT_HIGHLIGHTS: AuthHighlight[] = [
  { label: "Transparent pricing", text: "Per-kg category prices set by LOOPWISE administrators." },
  { label: "Live request tracking", text: "Follow every pickup from approval to recycling." },
  { label: "Server-verified payments", text: "Fees are calculated and confirmed by the backend — never the browser." },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  highlights = DEFAULT_HIGHLIGHTS,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  highlights?: AuthHighlight[];
}) {
  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[2rem] border border-border bg-white shadow-[0_24px_70px_-30px_rgba(22,59,50,0.35)] lg:grid-cols-[0.98fr_1.02fr]">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-forest p-10 text-limestone lg:flex">
          <Image
            src="/images/seedling-in-hands.jpg"
            alt=""
            aria-hidden="true"
            fill
            loading="eager"
            sizes="460px"
            className="object-cover opacity-30"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-forest/80 via-forest/90 to-[#0f2c25]"
            aria-hidden="true"
          />
          <div className="absolute inset-0 bg-grid-forest opacity-70" aria-hidden="true" />
          <div
            className="absolute -right-24 top-24 size-64 rounded-full bg-lime/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <Link href="/" className="inline-block rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-lime">
              <BrandLogo tone="light" />
            </Link>
            <p className="mt-12 inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-lime">
              <Sparkles className="size-3" aria-hidden="true" />
              One account · role-aware access
            </p>
            <p className="mt-5 font-heading text-[2.15rem] font-bold leading-[1.1] tracking-tight text-white xl:text-[2.5rem]">
              Waste picked up.
              <br />
              Recycling <span className="text-lime">tracked</span>.
            </p>
            <ul className="mt-8 space-y-4">
              {highlights.map((point) => (
                <li key={point.label} className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-white">{point.label}</span>
                    <span className="mt-0.5 block leading-relaxed text-limestone/75">{point.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mt-10 flex items-center gap-4 border-t border-white/10 pt-5 text-[11px] text-limestone/60">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-lime" aria-hidden="true" />
              Better Auth session
            </span>
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="size-3.5 text-lime" aria-hidden="true" />
              Short-lived access tokens
            </span>
          </div>
        </div>

        <div className="relative p-6 sm:p-10">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-forest via-lime to-forest lg:hidden"
            aria-hidden="true"
          />
          <div className="mb-6 lg:hidden">
            <Link href="/" className="inline-block rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <BrandLogo />
            </Link>
          </div>
          <p className="eyebrow text-forest/65">Secure access</p>
          <h1 className="mt-2 font-heading text-[1.75rem] font-bold tracking-tight text-forest sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <div className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">{footer}</div>
        </div>
      </div>
    </div>
  );
}
