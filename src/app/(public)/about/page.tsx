import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeartHandshake, Leaf, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about LOOPWISE — a doorstep recyclable waste collection service built around transparent pricing, verified operations and traceable recycling.",
};

const VALUES = [
  {
    title: "Clarity first",
    description:
      "Every request shows its exact status, every fee is calculated by the backend, and every payment is verified server-side before a request is marked paid.",
    icon: Sparkles,
  },
  {
    title: "Accountable operations",
    description:
      "Administrators approve requests and assign field operators. Operators only see and act on the requests assigned to them.",
    icon: ShieldCheck,
  },
  {
    title: "Responsible recycling",
    description:
      "Collected waste is recorded by category with recyclable and non-recyclable weights, recycling center and processing status.",
    icon: Leaf,
  },
  {
    title: "Respect for every neighbourhood",
    description:
      "Service areas are published and maintained by LOOPWISE so pickup promises match where operators can actually collect.",
    icon: HeartHandshake,
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-border bg-forest py-16 text-limestone sm:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="eyebrow text-lime">About LOOPWISE</p>
            <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              A simpler loop from your doorstep back to useful materials
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-limestone/85">
              LOOPWISE is a waste collection and recycling coordination platform. Customers request pickups,
              administrators approve and assign them to field operators, and operators collect, record and route
              recyclable materials — while every step is tracked in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="bg-lime text-forest hover:bg-[#d6ec8a]">
                <Link href="/services">
                  How the service works
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-white/25 bg-transparent text-limestone hover:bg-white/10 hover:text-white">
                <Link href="/waste-categories">See accepted categories</Link>
              </Button>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
            <Image
              src="/images/recycling-warehouse.jpg"
              alt="A large sorting warehouse with rows of shelving and yellow collection bins filled with packages"
              fill
              sizes="(max-width: 1024px) 100vw, 540px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border">
            <Image
              src="/images/ocean-plastic-pollution.jpg"
              alt="Plastic bags and debris floating underwater among small fish"
              fill
              sizes="(max-width: 1024px) 100vw, 480px"
              className="object-cover"
            />
          </div>
          <div>
            <p className="eyebrow text-forest/70">Why we exist</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
              Recycling works when collection is reliable and measurable
            </h2>
            <div className="mt-4 space-y-4 text-muted-foreground">
              <p>
                A lot of recyclable material never reaches a recycling stream because collection is inconvenient,
                prices are unclear, or nobody can say what happened after pickup.
              </p>
              <p>
                LOOPWISE closes those gaps with a structured workflow: published category prices, approval and
                assignment before any pickup, confirmed schedules, weighed collection, server-verified payment and
                recorded recycling outcomes.
              </p>
              <p>
                The platform serves exactly three roles — customers, field operators and administrators — each with a
                focused workspace and permissions enforced by the backend.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#ebe9df] py-16 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow text-forest/70">What we stand for</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-forest sm:text-4xl">
              Principles behind every pickup
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <div key={value.title} className="rounded-2xl border border-border bg-white p-6">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-forest text-lime">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-forest">{value.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{value.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-page py-16 text-center sm:py-20">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-forest">Join the loop</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Start with a customer account, or sign in if your LOOPWISE operator or administrator account has been
          created for you.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
            <Link href="/register">Create customer account</Link>
          </Button>
          <Button asChild variant="outline" className="border-border bg-white text-forest">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
