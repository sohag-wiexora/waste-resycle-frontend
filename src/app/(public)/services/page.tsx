import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Recycle,
  ShieldCheck,
  Truck,
  Weight,
} from "lucide-react";
import { RequestPickupCta } from "@/components/public/request-pickup-cta";
import { ServiceCategories } from "@/components/public/service-categories";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { REQUEST_STATUSES, TIME_SLOTS, TIME_SLOT_LABELS } from "@/types/api";

export const metadata: Metadata = {
  title: "Services & how it works",
  description:
    "Understand the LOOPWISE pickup journey: request, approval, scheduling, collection, payment and recycling tracking.",
};

const STATUS_DESCRIPTIONS: Record<string, string> = {
  REQUESTED: "You submitted a pickup request. It is waiting for administrator review.",
  APPROVED: "An administrator approved the request and assigned a field operator.",
  REJECTED: "The request was declined with a written reason. No pickup will take place.",
  SCHEDULED: "The assigned operator confirmed a collection date and time slot.",
  COLLECTED: "Collection was recorded with actual weights. This status is part of the collection history.",
  AWAITING_PAYMENT: "The final fee is ready. You can pay it through the secure payment gateway.",
  PAID: "Payment was verified by the server. Your operator can now record recycling.",
  COMPLETED: "Recycling records are processed and the request is closed.",
  CANCELLED: "The request was cancelled before collection. No fee is due.",
};

const JOURNEY = [
  {
    icon: ClipboardList,
    title: "1 · Request a pickup",
    body: "Sign in as a customer and choose one or more waste categories, an estimated weight for each item, an optional description and photo, plus your pickup address, service area, preferred date and time slot.",
  },
  {
    icon: ShieldCheck,
    title: "2 · Review, approval & assignment",
    body: "An administrator reviews the request, approves it and assigns a field operator. If it cannot be served, the request is rejected with a clear reason.",
  },
  {
    icon: CalendarClock,
    title: "3 · Pickup scheduling",
    body: "The assigned operator confirms the collection date and time slot. You can follow every change on the request timeline.",
  },
  {
    icon: Weight,
    title: "4 · Collection & final fee",
    body: "At pickup, the operator records the actual weight of each category and optional notes or proof. The server calculates your final fee from the recorded weights and the category prices.",
  },
  {
    icon: CreditCard,
    title: "5 · Secure payment",
    body: "When the request is awaiting payment, you start a payment session and complete it on the hosted SSLCommerz gateway. The request is marked paid only after the server verifies the transaction.",
  },
  {
    icon: Recycle,
    title: "6 · Recycling records",
    body: "Once paid, the operator records recyclable and non-recyclable weights for each category, the recycling center and processing status, then completes the request.",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="border-b border-border bg-forest py-16 text-limestone">
        <div className="container-page">
          <p className="eyebrow text-lime">Services</p>
          <h1 className="mt-3 max-w-3xl font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Doorstep collection with a transparent, tracked journey
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-limestone/85">
            LOOPWISE is built around one structured workflow. Here is exactly what happens at each step — and which
            statuses you will see in your dashboard.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <RequestPickupCta
              className="bg-lime text-base text-forest hover:bg-[#d6ec8a] focus-visible:ring-lime"
            />
            <Button asChild variant="outline" className="border-white/25 bg-transparent text-limestone hover:bg-white/10 hover:text-white">
              <Link href="/waste-categories">Check categories &amp; prices</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-forest/70">The pickup journey</p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest">Six steps from request to recycling</h2>
        </div>
        <ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {JOURNEY.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="rounded-2xl border border-border bg-white p-6">
                <div className="flex size-11 items-center justify-center rounded-xl bg-forest text-lime">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold text-forest">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="container-page py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow text-forest/70">Live waste categories</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest">
              What we collect right now
            </h2>
            <p className="mt-3 text-muted-foreground">
              These categories and per-kg prices are published by LOOPWISE administrators — they are loaded live from
              the backend, never hardcoded.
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
          <ServiceCategories />
        </div>
      </section>

      <section className="bg-[#ebe9df] py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="eyebrow text-forest/70">Request statuses</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest">Every status explained</h2>
            <ul className="mt-6 space-y-3">
              {REQUEST_STATUSES.map((status) => (
                <li key={status} className="flex flex-col gap-2 rounded-xl border border-border bg-white p-4 sm:flex-row sm:items-start sm:gap-4">
                  <div className="w-40 shrink-0">
                    <StatusBadge kind="request" status={status} />
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{STATUS_DESCRIPTIONS[status]}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-white p-6">
              <div className="flex items-center gap-2">
                <Truck className="size-5 text-forest" aria-hidden="true" />
                <h2 className="font-heading text-lg font-semibold text-forest">Pickup time slots</h2>
              </div>
              <ul className="mt-4 space-y-2.5">
                {TIME_SLOTS.map((slot) => (
                  <li key={slot} className="flex items-center justify-between rounded-lg bg-limestone px-3.5 py-2.5 text-sm">
                    <span className="font-mono text-xs font-medium uppercase tracking-wide text-forest">{slot}</span>
                    <span className="text-carbon">{TIME_SLOT_LABELS[slot]}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Preferred dates must be today or a future date within the booking window configured by the server.
                The assigned operator confirms the final schedule.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-white p-6">
              <h2 className="font-heading text-lg font-semibold text-forest">Payments & security</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                <li className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />All fees are stored in integer minor units and calculated by the server from your actual collected weights.</li>
                <li className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />Payment sessions use a unique transaction ID and are completed on the SSLCommerz hosted page.</li>
                <li className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />A payment is never trusted from the browser redirect alone — the backend validates it with the gateway first.</li>
                <li className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />Recycling weights for each category must reconcile with the collected weight before they can be processed.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16 text-center">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-forest">Ready when you are</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Create your customer account to request a pickup, or read the answers every customer asks first.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <RequestPickupCta
            label="Request Pickup"
            className="bg-forest text-limestone hover:bg-[#1e4a3f]"
          />
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/waste-categories">Browse waste categories</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
