"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Clock, Mail, MapPin, Phone, Recycle, ShieldCheck, Truck } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand";
import { FacebookIcon, InstagramIcon, XLogoIcon } from "@/components/shared/social-icons";
import { listPublicCategories } from "@/lib/api";
import { env } from "@/lib/env";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Waste Categories" },
  { href: "/notifications", label: "Notifications" },
];

const LEGAL_LINKS = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
];

const linkClass =
  "text-limestone/80 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime rounded";

export function SiteFooter() {
  const categoriesQuery = useQuery({
    queryKey: ["public", "categories", "footer"],
    queryFn: () => listPublicCategories({ page: 1, limit: 6 }),
    staleTime: 60_000,
  });

  return (
    <footer className="border-t border-white/10 bg-forest text-limestone">
      <div className="container-wide grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Link href="/" aria-label="LOOPWISE home" className="inline-block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime">
            <BrandLogo tone="light" />
          </Link>
          <p className="max-w-sm text-sm leading-relaxed text-limestone/75">
            Doorstep recyclable waste collection with transparent pricing, verified operators and a traced path to
            recycling.
          </p>
          <ul className="space-y-2 text-sm text-limestone/80">
            <li className="flex items-center gap-2">
              <Truck className="size-4 text-lime" aria-hidden="true" />
              Doorstep pickup across active service areas
            </li>
            <li className="flex items-center gap-2">
              <Recycle className="size-4 text-lime" aria-hidden="true" />
              Recycling tracking on every paid request
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-lime" aria-hidden="true" />
              Payments verified securely by the server
            </li>
          </ul>
          <div className="flex items-center gap-2 pt-1">
            <span className="sr-only">Follow LOOPWISE on social media</span>
            <a
              href={env.socialXUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LOOPWISE on X (formerly Twitter)"
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-limestone transition-colors hover:bg-lime hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              <XLogoIcon className="size-4" />
            </a>
            <a
              href={env.socialFacebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LOOPWISE on Facebook"
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-limestone transition-colors hover:bg-lime hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              <FacebookIcon className="size-4" />
            </a>
            <a
              href={env.socialInstagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LOOPWISE on Instagram"
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-limestone transition-colors hover:bg-lime hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              <InstagramIcon className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-lime">Quick links</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-lime">Waste categories</h2>
          {categoriesQuery.isPending ? (
            <ul className="mt-4 space-y-2.5" aria-label="Loading waste categories">
              {Array.from({ length: 4 }).map((_, index) => (
                <li key={index} className="h-4 w-32 animate-pulse rounded bg-white/15" />
              ))}
            </ul>
          ) : categoriesQuery.isError || categoriesQuery.data.items.length === 0 ? (
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/waste-categories" className={linkClass}>
                  Browse waste categories &amp; prices
                </Link>
              </li>
            </ul>
          ) : (
            <ul className="mt-4 space-y-2.5 text-sm">
              {categoriesQuery.data.items.map((category) => (
                <li key={category.id}>
                  <Link href={`/waste-categories?category=${encodeURIComponent(category.id)}`} className={linkClass}>
                    {category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/waste-categories" className={`${linkClass} font-medium text-lime`}>
                  View all categories
                </Link>
              </li>
            </ul>
          )}
        </div>

        <div>
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-lime">Contact &amp; legal</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-limestone/80">
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
              <a href={`mailto:${env.contactEmail}`} className={linkClass}>
                {env.contactEmail}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
              <a href={`tel:${env.contactPhone.replace(/[^+\d]/g, "")}`} className={linkClass}>
                {env.contactPhone}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
              Dhaka, Bangladesh
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
              Support: Sat–Thu, 09:00–18:00 (BST)
            </li>
          </ul>
          <ul className="mt-5 space-y-2.5 text-sm">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-wide flex flex-col items-start justify-between gap-2 py-5 text-xs text-limestone/65 sm:flex-row sm:items-center">
          <p>© LOOPWISE. All rights reserved.</p>
          <p>Built for cleaner neighbourhoods and a circular economy.</p>
        </div>
      </div>
    </footer>
  );
}
