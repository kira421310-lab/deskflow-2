import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  MailCheck,
  Palette,
  Clock,
} from "lucide-react";
import { DeskflowLogo } from "@/components/brand/deskflow-logo";
import { PublicFooter, PublicHeader } from "@/components/marketing/public-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50">
      <PublicHeader />

      {/* Hero */}
      <section className="mx-auto max-w-4xl px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1 text-xs text-zinc-600 dark:text-zinc-300 mb-6">
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          Built for solo freelancers &amp; studios (1–10 people)
        </div>

        <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl sm:leading-[1.08]">
          One calm client portal.
          <br />
          Zero awkward invoice emails.
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-500 dark:text-zinc-400">
          Give every client a white-label Magic Link to approve deliverables and pay
          via Paddle Checkout. Deskflow chases late invoices politely until they&apos;re paid.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/demo/admin">
              Explore Live Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
            <Link href="/demo/portal">Preview Client Portal</Link>
          </Button>
        </div>

        <p className="mt-4 text-xs text-zinc-400">
          Launch your first branded client portal in under 90 seconds.
        </p>
      </section>

      {/* Product Preview Frame */}
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-2 sm:p-3 shadow-card">
          <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 px-5 py-3">
              <DeskflowLogo name="Northstar Studio" brandColor="#2563eb" />
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:block h-1.5 w-24 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div className="h-full w-2/3 rounded-full bg-blue-600" />
                </div>
                <span className="hidden sm:inline text-xs text-zinc-500 tabular-nums">67%</span>
                <Badge variant="warning">Action Needed</Badge>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5 sm:p-6">
              <div className="md:col-span-7 space-y-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Deliverables Queue
                </p>
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">Homepage &amp; Pricing Wireframes</span>
                      <Badge variant="outline" className="font-mono text-[10px]">v2</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">lumina-wireframes-v2.pdf · Signed URL</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-zinc-200 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      Revise
                    </span>
                    <span className="rounded-md bg-blue-600 px-3 py-1 text-[11px] font-medium text-white">
                      Approve
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">Primary Logo Suite</span>
                      <Badge variant="outline" className="font-mono text-[10px]">v2</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">Approved by Elena Vance</p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
              </div>
              <div className="md:col-span-5 space-y-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Invoices · Auto-Chase ON
                </p>
                <div className="rounded-lg border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium">INV-1048</span>
                    <Badge variant="danger">Overdue</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold tabular-nums">$3,200</span>
                    <span className="rounded-md bg-blue-600 px-3 py-1.5 text-[11px] font-medium text-white">
                      Pay Now
                    </span>
                  </div>
                  <p className="text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                    <Clock className="h-3 w-3" />
                    Polite +3d reminder sent automatically · Stops on payment
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6">
              <Palette className="h-5 w-5 text-zinc-700 dark:text-zinc-300 mb-3" />
              <h3 className="text-sm font-semibold">White-Label by Default</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Upload your logo, pick your hex accent color, and claim your custom subdomain so clients feel like they&apos;re inside your own app.
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6">
              <ShieldCheck className="h-5 w-5 text-zinc-700 dark:text-zinc-300 mb-3" />
              <h3 className="text-sm font-semibold">Strict RLS Isolation</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Clients log in passwordlessly via Magic Link. PostgreSQL Row Level Security guarantees zero cross-client visibility—plus private signed file URLs.
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6">
              <MailCheck className="h-5 w-5 text-zinc-700 dark:text-zinc-300 mb-3" />
              <h3 className="text-sm font-semibold">Automated Late-Invoice Chaser</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Escalating Resend reminders at −3 days, due date, +3 days overdue, and +7 days overdue. Instantly halted when Paddle webhooks confirm payment.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
