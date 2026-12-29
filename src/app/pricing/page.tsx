import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/marketing/public-shell";
import { PricingCards } from "@/components/marketing/pricing-cards";

export const metadata: Metadata = {
  title: "Pricing — Deskflow",
  description:
    "Simple, predictable pricing for white-label client portals and automated invoice chasing. Monthly and annual plans with clear usage limits.",
};

const FAQS = [
  {
    q: "Do you charge per automated reminder email run?",
    a: "No per-email surprise fees. Every plan includes a generous monthly quota of automated reminder emails (25 on Starter, 250 on Solo, 2,000 on Agency). If you approach your quota, reminders pause gracefully until the next billing cycle or you upgrade.",
  },
  {
    q: "What happens when a client pays an invoice?",
    a: "When Paddle confirms payment via webhook, Deskflow immediately marks the invoice as Paid and stops all future Auto-Chase reminders for that invoice.",
  },
  {
    q: "Can I switch between monthly and annual billing or cancel anytime?",
    a: "Yes. You can upgrade, downgrade, or cancel anytime through the Paddle Customer Portal linked inside Brand & Billing.",
  },
  {
    q: "Do you offer refunds?",
    a: "Yes—all first-time paid subscriptions are covered by a 14-day money-back guarantee. See our full Refund Policy for details.",
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 space-y-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Simple Pricing
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight">
            Predictable plans for client delivery
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-500 dark:text-zinc-400 leading-relaxed">
            No per-client surcharges on Agency. Clear monthly quotas for automated invoice
            reminders and private file storage.
          </p>
        </div>

        <PricingCards />

        {/* FAQ */}
        <section className="max-w-3xl mx-auto space-y-6">
          <h2 className="text-xl font-semibold tracking-tight text-center">
            Frequently asked questions
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-5"
              >
                <h3 className="text-sm font-semibold">{item.q}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-zinc-500">
            Review our{" "}
            <Link href="/terms" className="underline underline-offset-2">
              Terms of Service
            </Link>
            ,{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy Policy
            </Link>
            , and{" "}
            <Link href="/refund-policy" className="underline underline-offset-2">
              Refund Policy
            </Link>
            .
          </p>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
