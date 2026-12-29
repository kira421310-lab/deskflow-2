import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DeskflowLogo } from "@/components/brand/deskflow-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/">
            <DeskflowLogo name="Deskflow" brandColor="#18181b" />
          </Link>
          <nav className="hidden sm:flex items-center gap-5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <Link
              href="/pricing"
              className="hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
            >
              Pricing
            </Link>
            <Link
              href="/demo/admin"
              className="hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
            >
              Live Demo
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/signup">
              Start free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <DeskflowLogo name="Deskflow" brandColor="#18181b" />
          <p className="text-xs text-zinc-500">
            © {new Date().getFullYear()} Deskflow. Payments &amp; taxes handled by Paddle (Merchant of Record).
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500">
          <Link href="/pricing" className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors">
            Pricing
          </Link>
          <Link href="/terms" className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors">
            Terms of Service
          </Link>
          <Link href="/privacy" className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors">
            Privacy Policy
          </Link>
          <Link href="/refund-policy" className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors">
            Refund Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export function LegalPageShell({
  title,
  lastUpdated,
  summary,
  children,
}: {
  title: string;
  lastUpdated: string;
  summary: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50">
      <PublicHeader />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-8 mb-10">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Legal · Last updated {lastUpdated}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            {summary}
          </p>
        </div>
        <article className="space-y-8 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-zinc-950 [&_h2]:dark:text-zinc-50 [&_h2]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:underline [&_a]:underline-offset-2">
          {children}
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
