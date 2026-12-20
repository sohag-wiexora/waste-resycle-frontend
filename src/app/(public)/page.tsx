import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Leaf,
  Recycle,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { CoverageAreas, FeaturedCategories } from "@/components/public/home-sections";
import { RequestPickupCta } from "@/components/public/request-pickup-cta";
import { Button } from "@/components/ui/button";
import { fadeDelayClass } from "@/lib/animation";

/** The five-step homepage "How It Works" outline. */
const STEPS = [
  {
    title: "Request a pickup",
    description:
      "Choose your recyclable waste categories, estimated weights, pickup address, preferred date and time slot.",
    icon: ClipboardCheck,
  },
  {
    title: "Approval & operator assignment",
    description:
      "An administrator reviews your request, approves it and assigns a field operator for your service area.",
    icon: BadgeCheck,
  },
  {
    title: "Pickup scheduled",
    description:
      "Your assigned operator confirms the collection date and time slot, and every change appears on your timeline.",
    icon: CalendarClock,
  },
  {
    title: "Collection & final fee",
    description:
      "At pickup the operator records actual weights for each category. The server recalculates your final fee from those weights.",
    icon: Scale,
  },
  {
    title: "Secure payment & tracked recycling",
    description:
      "Pay online through the hosted payment gateway. Once verified, your operator logs recycling weights and completes the request.",
    icon: Recycle,
  },
];

const FEATURES = [
  {
    title: "Transparent per-kg pricing",
    description:
      "Every published category shows its price per kilogram. The fee is calculated by the server from actual collected weights.",
    image: "/images/sorted-waste-bins.jpg",
    alt: "Three labelled bins for compost, waste and recycling standing outdoors",
  },
  {
    title: "A clear chain of custody",
    description:
      "Requests move through tracked statuses — requested, approved, scheduled, collected, awaiting payment, paid and completed.",
    image: "/images/seedling-in-hands.jpg",
    alt: "Two cupped hands holding soil and a small green seedling",
  },
  {
    title: "Recycling you can follow",
    description:
      "After payment, your operator records how much of each category was recyclable, where it was sent and its processing status.",
    image: "/images/recycling-symbol-bin.jpg",
    alt: "Close-up of a blue bin marked with a white recycling symbol",
  },
];

const AWARENESS_TIPS = [
  {
    title: "Rinse and dry containers",
    description: "Empty food and drink residue keeps recyclables clean, odour-free and easier to process.",
  },
  {
    title: "Keep categories separate",
    description: "Sorting paper, plastic, glass, metal and organic waste before pickup raises recovery rates.",
  },
  {
    title: "Know what is recyclable",
    description: "Each category lists accepted examples so you only hand over materials that can be recycled.",
  },
];

const HERO_STEPS = [{ label: "Request" }, { label: "Collect" }, { label: "Pay" }, { label: "Recycle" }];

const HERO_TRUST = [
  { icon: Scale, label: "Server-calculated fees" },
  { icon: ShieldCheck, label: "Server-verified payments" },
  { icon: Recycle, label: "Tracked recycling" },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-forest text-limestone">
        <div className="absolute inset-0 bg-grid-forest opacity-60" aria-hidden="true" />
        <div className="absolute -left-32 top-1/3 size-[28rem] rounded-full bg-lime/10 blur-3xl" aria-hidden="true" />
        <div className="absolute -right-24 -top-24 size-[30rem] rounded-full bg-[#2a6b5b]/40 blur-3xl" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-lime/40 to-transparent" aria-hidden="true" />
        <div className="container-wide relative grid items-center gap-14 py-16 sm:py-20 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:py-28">
          <div className="animate-fade-up">
            <p className="eyebrow mb-5 inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3.5 py-1.5 text-lime">
              <span className="relative flex size-1.5" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime/70 motion-reduce:hidden" />
                <span className="relative inline-flex size-1.5 rounded-full bg-lime" />
              </span>
              Doorstep recycling · tracked end to end
            </p>
            <h1 className="font-heading text-[2.6rem] font-extrabold leading-[1.03] tracking-[-0.03em] text-white sm:text-6xl lg:text-[4.15rem]">
              Recyclable waste, picked up from your{" "}
              <span className="relative inline-block text-lime">
                doorstep
                <svg
                  className="absolute -bottom-1.5 left-0 h-2.5 w-full text-lime/70 sm:-bottom-2.5"
                  viewBox="0 0 220 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M3 8.5C48 3.5 128 2.5 217 6.5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
              .
            </h1>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-limestone/85 sm:text-lg">
              LOOPWISE connects households and businesses with verified field operators who collect, weigh and route
              recyclable waste responsibly — with a clear status trail from request to recycling.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <RequestPickupCta
                label="Request Waste Pickup"
                size="lg"
                className="h-12 bg-lime px-6 text-base font-semibold text-forest shadow-[0_14px_34px_-12px_rgba(199,227,107,0.6)] hover:bg-[#d6ec8a] focus-visible:ring-lime"
              />
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/25 bg-white/5 px-6 text-base text-limestone backdrop-blur hover:bg-white/10 hover:text-white"
              >
                <Link href="/services">
                  Explore Services
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <ul className="mt-10 flex max-w-xl flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-sm text-limestone/85">
              {HERO_TRUST.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label} className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-lg bg-white/10" aria-hidden="true">
                      <Icon className="size-3.5 text-lime" />
                    </span>
                    {item.label}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="relative animate-fade-up animate-delay-2">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-lime/20 via-transparent to-white/5 blur-2xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#102d26] shadow-[0_40px_90px_-35px_rgba(0,0,0,0.65)]">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src="/images/hero-collection-bins.jpg"
                  alt="Four colourful wheelie bins — yellow, blue, red and green — lined up against a wall"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#102d26] via-[#102d26]/10 to-transparent"
                  aria-hidden="true"
                />
                <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-forest/70 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-limestone backdrop-blur sm:left-5 sm:top-5">
                  <Recycle className="size-3 text-lime" aria-hidden="true" />
                  Sort · Collect · Recycle
                </span>
              </div>
              <div className="relative -mt-10 mx-4 mb-4 rounded-2xl border border-border bg-white p-4 text-carbon shadow-xl sm:mx-6 sm:mb-6 sm:p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  The LOOPWISE journey
                </p>
                <ol className="mt-3 grid grid-cols-4 gap-2 text-center">
                  {HERO_STEPS.map((step, index) => (
                    <li key={step.label} className="relative">
                      <span className="mx-auto flex size-7 items-center justify-center rounded-lg bg-forest font-mono text-[11px] font-semibold text-lime">
                        {index + 1}
                      </span>
                      <span className="mt-1.5 block text-[11px] font-semibold leading-tight text-forest sm:text-xs">
                        {step.label}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works — 5 steps */}
      <section id="how-it-works" className="container-page scroll-mt-20 py-20 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-forest/70">How it works</p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
            From doorstep to recycling in five clear steps
          </h2>
          <p className="mt-3 text-muted-foreground">
            Every step updates a visible request timeline, so you always know what happens next.
          </p>
        </div>
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className={`relative rounded-3xl border border-border bg-white p-5 shadow-[0_1px_2px_rgba(22,59,50,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgba(22,59,50,0.45)] animate-fade-up ${fadeDelayClass(index)}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-forest/45">0{index + 1}</span>
                  <span className="mx-3 h-px flex-1 bg-border" aria-hidden="true" />
                </div>
                <div className="mt-4 flex size-11 items-center justify-center rounded-2xl bg-forest text-lime shadow-[0_8px_18px_-8px_rgba(22,59,50,0.7)]">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-heading text-base font-semibold leading-snug text-forest">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Live categories */}
      <section className="border-y border-border bg-[#ebe9df] py-20 sm:py-24">
        <div className="container-page">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow text-forest/70">Active categories</p>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
                Waste categories &amp; per-kg prices
              </h2>
              <p className="mt-3 text-muted-foreground">
                These categories are loaded directly from the LOOPWISE backend — prices and availability are always
                current.
              </p>
            </div>
            <Link
              href="/waste-categories"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              View all categories
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8">
            <FeaturedCategories />
          </div>
        </div>
      </section>

      {/* Why LOOPWISE */}
      <section className="container-page py-20 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-forest/70">Why choose LOOPWISE</p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
            Built for trust at every handover
          </h2>
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <article
              key={feature.title}
              className={`group overflow-hidden rounded-3xl border border-border bg-white shadow-[0_1px_2px_rgba(22,59,50,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_50px_-28px_rgba(22,59,50,0.5)] animate-fade-up ${fadeDelayClass(index)}`}
            >
              <div className="relative h-52 overflow-hidden">
                <Image
                  src={feature.image}
                  alt={feature.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 380px"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest/35 via-transparent to-transparent" aria-hidden="true" />
              </div>
              <div className="p-6">
                <h3 className="font-heading text-lg font-semibold text-forest">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Recycling awareness */}
      <section className="border-y border-border bg-[#e7ecd9] py-20 sm:py-24">
        <div className="container-wide grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
          <div className="relative animate-fade-up">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-forest/10 shadow-lg">
              <Image
                src="/images/ocean-plastic-pollution.jpg"
                alt="Plastic waste collected along a shoreline, highlighting why recycling and separation matter"
                fill
                sizes="(max-width: 1024px) 100vw, 520px"
                className="object-cover"
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-forest/10 bg-white p-4">
                <p className="font-heading text-2xl font-bold text-forest">Recyclable</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Clean, separated materials that can return to the production cycle.
                </p>
              </div>
              <div className="rounded-2xl border border-forest/10 bg-white p-4">
                <p className="font-heading text-2xl font-bold text-forest">Non-recyclable</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Recorded separately so you can see exactly how much of your waste was diverted.
                </p>
              </div>
            </div>
          </div>
          <div className="animate-fade-up animate-delay-2">
            <p className="eyebrow text-forest/70">Recycling awareness</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
              Small habits at home create measurable impact
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              Recycling works best when materials arrive clean, sorted and in the right category. LOOPWISE shows you
              accepted examples for every category and records recyclable versus non-recyclable weights after payment,
              so the impact of your habits is visible.
            </p>
            <ul className="mt-7 space-y-4">
              {AWARENESS_TIPS.map((tip) => (
                <li key={tip.title} className="flex gap-3 rounded-2xl border border-forest/10 bg-white p-4">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-forest text-lime">
                    <Leaf className="size-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-semibold text-forest">{tip.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{tip.description}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                <Link href="/waste-categories">
                  See accepted categories
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <RequestPickupCta
                label="Request Pickup"
                variant="outline"
                className="border-forest/25 bg-white text-forest hover:bg-limestone"
                showArrow={false}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Coverage */}
      <section className="relative overflow-hidden bg-forest py-16 text-limestone sm:py-20">
        <div className="absolute inset-0 bg-grid-forest opacity-50" aria-hidden="true" />
        <div className="absolute -right-24 top-1/2 size-72 -translate-y-1/2 rounded-full bg-lime/10 blur-3xl" aria-hidden="true" />
        <div className="container-wide relative grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="eyebrow text-lime">Service coverage</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-white">
              Pickup areas currently served
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-limestone/80">
              Service areas are managed by LOOPWISE administrators. If your area is listed, choose it when you request
              a pickup.
            </p>
          </div>
          <div>
            <CoverageAreas />
            <div className="mt-5">
              <Button asChild variant="outline" className="border-white/25 bg-transparent text-limestone hover:bg-white/10 hover:text-white">
                <Link href="/services">
                  <CalendarClock className="size-4" aria-hidden="true" />
                  Read how pickup scheduling works
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-20 sm:py-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-forest px-6 py-14 text-center text-limestone shadow-[0_30px_70px_-38px_rgba(22,59,50,0.85)] sm:px-12">
          <div className="absolute inset-0 bg-grid-forest opacity-50" aria-hidden="true" />
          <div className="absolute -left-16 -top-16 size-56 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
          <div className="absolute -bottom-24 -right-10 size-64 rounded-full bg-[#2a6b5b]/50 blur-3xl" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-lime/30 bg-lime/10 text-lime">
              <CreditCard className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to recycle without the hassle?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-limestone/80">
              Create a customer account, request your first pickup and follow it from approval to recycling.
            </p>
            <ul className="mx-auto mt-7 grid max-w-2xl gap-2 text-left text-sm text-limestone/85 sm:grid-cols-3">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
                Request pickups from your dashboard
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
                Track status from approval to recycling
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden="true" />
                Pay securely after collection is weighed
              </li>
            </ul>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className="h-12 bg-lime px-6 text-base font-semibold text-forest hover:bg-[#d6ec8a]">
                <Link href="/register">
                  Create customer account
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/25 bg-white/5 px-6 text-base text-limestone hover:bg-white/10 hover:text-white"
              >
                <Link href="/login">I already have an account</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
