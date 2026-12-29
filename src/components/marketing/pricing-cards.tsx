"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PricingTier {
  id: "free" | "solo" | "agency";
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  ctaLabel: string;
  ctaHref: string;
  highlighted?: boolean;
  limits: {
    portals: string;
    reminders: string;
    storage: string;
    seats: string;
  };
  features: string[];
}

const TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Starter",
    tagline: "Try Deskflow with your first client before upgrading.",
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    ctaLabel: "Start Free",
    ctaHref: "/signup",
    limits: {
      portals: "1 active client portal",
      reminders: "Up to 25 automated reminder emails / mo",
      storage: "500 MB private deliverable storage",
      seats: "1 team seat",
    },
    features: [
      "Passwordless client Magic Link login",
      "Deliverable approval & revision queue (v1, v2)",
      "Project milestone progress tracking",
      "Private file storage with signed URLs",
      "Basic invoice list & payment link button",
    ],
  },
  {
    id: "solo",
    name: "Solo",
    tagline: "Built for independent freelancers running active retainers.",
    monthlyPrice: 19,
    annualMonthlyPrice: 15,
    ctaLabel: "Start Solo",
    ctaHref: "/signup?plan=solo",
    highlighted: true,
    limits: {
      portals: "Up to 5 active client portals",
      reminders: "Up to 250 automated reminder emails / mo",
      storage: "10 GB private deliverable storage",
      seats: "1 team seat",
    },
    features: [
      "Everything in Starter",
      "Full 4-stage Auto-Chase invoice reminders (-3d, due, +3d, +7d)",
      "Auto-stop chasing on Paddle webhook payment confirmation",
      "White-label logo & primary brand hex color",
      "Branded transactional email templates",
      "14-day money-back guarantee",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    tagline: "For small studios and agencies (1–10 people) scaling delivery.",
    monthlyPrice: 49,
    annualMonthlyPrice: 39,
    ctaLabel: "Start Agency",
    ctaHref: "/signup?plan=agency",
    limits: {
      portals: "Unlimited active client portals",
      reminders: "Up to 2,000 automated reminder emails / mo",
      storage: "100 GB private deliverable storage",
      seats: "Up to 10 team seats",
    },
    features: [
      "Everything in Solo",
      "Custom agency subdomain (studio.deskflow.app)",
      "Multi-project activity logs & approval audit trail",
      "Priority email support",
      "Custom payment link routing per invoice",
      "14-day money-back guarantee",
    ],
  },
];

export function PricingCards() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="space-y-10">
      {/* Billing Cycle Toggle */}
      <div className="flex items-center justify-center gap-3">
        <span
          className={cn(
            "text-xs font-medium transition-colors",
            !annual ? "text-zinc-950 dark:text-zinc-50" : "text-zinc-500"
          )}
        >
          Monthly
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={annual}
          onClick={() => setAnnual((v) => !v)}
          className={cn(
            "relative inline-flex h-6 w-11 items-center rounded-full border transition-colors",
            annual
              ? "bg-zinc-900 border-zinc-900 dark:bg-zinc-100 dark:border-zinc-100"
              : "bg-zinc-200 border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700"
          )}
        >
          <span
            className={cn(
              "inline-block h-4 w-4 transform rounded-full bg-white dark:bg-zinc-950 transition-transform",
              annual ? "translate-x-6" : "translate-x-1"
            )}
          />
        </button>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
            annual ? "text-zinc-950 dark:text-zinc-50" : "text-zinc-500"
          )}
        >
          Annual
          <Badge variant="success" className="px-2 py-0 text-[10px]">
            Save 20%
          </Badge>
        </span>
      </div>

      {/* Pricing Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {TIERS.map((tier) => {
          const price = annual ? tier.annualMonthlyPrice : tier.monthlyPrice;
          const annualTotal = tier.annualMonthlyPrice * 12;

          return (
            <div
              key={tier.id}
              className={cn(
                "flex flex-col rounded-xl border bg-white dark:bg-zinc-900/60 p-6 shadow-subtle",
                tier.highlighted
                  ? "border-zinc-900 dark:border-zinc-300 ring-1 ring-zinc-900/10 dark:ring-zinc-300/20"
                  : "border-zinc-200 dark:border-zinc-800"
              )}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold tracking-tight">{tier.name}</h2>
                {tier.highlighted && (
                  <Badge className="bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900">
                    <Sparkles className="h-3 w-3" />
                    Most Popular
                  </Badge>
                )}
              </div>

              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 min-h-[32px]">
                {tier.tagline}
              </p>

              <div className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-semibold tracking-tight tabular-nums">
                  ${price}
                </span>
                <span className="text-xs text-zinc-500">/ month</span>
              </div>
              <p className="mt-1 text-[11px] text-zinc-500 min-h-[16px]">
                {price === 0
                  ? "Free forever · No card required"
                  : annual
                  ? `Billed annually ($${annualTotal}/year)`
                  : "Billed monthly · Cancel anytime"}
              </p>

              <Button
                asChild
                variant={tier.highlighted ? "default" : "outline"}
                className="mt-5 w-full"
              >
                <Link href={tier.ctaHref}>{tier.ctaLabel}</Link>
              </Button>

              {/* Usage limits box */}
              <div className="mt-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3.5 space-y-1.5 text-[11px]">
                <p className="font-semibold uppercase tracking-wider text-zinc-400 text-[10px] mb-1">
                  Usage Limits
                </p>
                <p className="text-zinc-700 dark:text-zinc-300">• {tier.limits.portals}</p>
                <p className="text-zinc-700 dark:text-zinc-300">• {tier.limits.reminders}</p>
                <p className="text-zinc-700 dark:text-zinc-300">• {tier.limits.storage}</p>
                <p className="text-zinc-700 dark:text-zinc-300">• {tier.limits.seats}</p>
              </div>

              {/* Included features */}
              <ul className="mt-5 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300 flex-1">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Transparency note for Paddle compliance */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 px-5 py-4 text-xs text-zinc-600 dark:text-zinc-400 text-center leading-relaxed">
        All prices are shown in USD before applicable local VAT or sales tax.
        Payments, tax invoicing, and subscription management are processed securely by{" "}
        <strong className="text-zinc-900 dark:text-zinc-100">Paddle</strong> as our Merchant of Record.
        All paid plans include our{" "}
        <Link href="/refund-policy" className="font-medium underline underline-offset-2 text-zinc-900 dark:text-zinc-100">
          14-day Refund Policy
        </Link>
        . Need more than 2,000 automated reminder emails per month? Contact{" "}
        <a href="mailto:support@deskflow.app" className="font-medium underline underline-offset-2 text-zinc-900 dark:text-zinc-100">
          support@deskflow.app
        </a>
        .
      </div>
    </div>
  );
}
