"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  CreditCard,
  MessageSquare,
  RotateCcw,
  Check,
  Sparkles,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { DeskflowLogo } from "@/components/brand/deskflow-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  cn,
  formatCurrency,
  formatDate,
  formatFileSize,
  formatRelativeTime,
  getContrastTextColor,
  getDeliverableStatusMeta,
  getInvoiceStatusMeta,
  getProjectStatusMeta,
} from "@/lib/utils";
import type { Deliverable, Invoice, PortalBundle } from "@/types/database";

interface ClientPortalProps {
  bundle: PortalBundle;
  demoMode?: boolean;
  paymentBanner?: "success" | "cancelled" | null;
}

export function ClientPortal({
  bundle,
  demoMode = false,
  paymentBanner = null,
}: ClientPortalProps) {
  const { workspace, client, project, milestones } = bundle;
  const [deliverables, setDeliverables] = useState<Deliverable[]>(bundle.deliverables);
  const [invoices, setInvoices] = useState<Invoice[]>(bundle.invoices);
  const [logs, setLogs] = useState(bundle.activity_logs);

  const [revisionOpenId, setRevisionOpenId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const brandColor = workspace.brand_color || "#18181b";
  const brandText = getContrastTextColor(brandColor);
  const statusMeta = getProjectStatusMeta(project.status);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const handlePreviewOrDownload = async (del: Deliverable, download = false) => {
    if (demoMode) {
      window.open(del.file_url, "_blank", "noopener,noreferrer");
      return;
    }
    const res = await fetch(
      `/api/deliverables/${del.id}/signed-url${download ? "?download=1" : ""}`
    );
    const data = await res.json();
    if (!res.ok || !data.url) {
      showToast(data.error || "Unable to open deliverable link.");
      return;
    }
    window.open(data.url, "_blank", "noopener,noreferrer");
  };

  const handleApprove = async (del: Deliverable) => {
    setBusyId(del.id);
    try {
      if (demoMode) {
        setDeliverables((prev) =>
          prev.map((d) =>
            d.id === del.id
              ? { ...d, status: "approved", reviewed_at: new Date().toISOString() }
              : d
          )
        );
        setLogs((prev) => [
          {
            id: `demo-log-${Date.now()}`,
            project_id: project.id,
            actor_name: client.name,
            actor_role: "client",
            message: `Approved "${del.title}" (v${del.version})`,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        showToast(`Approved "${del.title}" (v${del.version})!`);
        return;
      }

      const res = await fetch(`/api/deliverables/${del.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved", feedback_note: "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not approve deliverable.");
        return;
      }
      setDeliverables((prev) => prev.map((d) => (d.id === del.id ? data.deliverable : d)));
      setLogs((prev) => [
        {
          id: `local-${Date.now()}`,
          project_id: project.id,
          actor_name: client.name,
          actor_role: "client",
          message: `Approved "${del.title}" (v${del.version})`,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(`Approved! ${workspace.name} has been notified.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitRevision = async (del: Deliverable) => {
    if (!revisionNote.trim()) {
      showToast("Please enter a short note describing your revision request.");
      return;
    }
    setBusyId(del.id);
    try {
      if (demoMode) {
        setDeliverables((prev) =>
          prev.map((d) =>
            d.id === del.id
              ? {
                  ...d,
                  status: "revision_requested",
                  feedback_note: revisionNote.trim(),
                  reviewed_at: new Date().toISOString(),
                }
              : d
          )
        );
        setLogs((prev) => [
          {
            id: `demo-log-${Date.now()}`,
            project_id: project.id,
            actor_name: client.name,
            actor_role: "client",
            message: `Requested revision on "${del.title}" (v${del.version}): "${revisionNote.trim()}"`,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setRevisionOpenId(null);
        setRevisionNote("");
        showToast("Revision request sent to studio.");
        return;
      }

      const res = await fetch(`/api/deliverables/${del.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "revision_requested",
          feedback_note: revisionNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to send revision note.");
        return;
      }
      setDeliverables((prev) => prev.map((d) => (d.id === del.id ? data.deliverable : d)));
      setLogs((prev) => [
        {
          id: `local-${Date.now()}`,
          project_id: project.id,
          actor_name: client.name,
          actor_role: "client",
          message: `Requested revision on "${del.title}" (v${del.version}): "${revisionNote.trim()}"`,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setRevisionOpenId(null);
      setRevisionNote("");
      showToast(`Revision sent to ${workspace.name}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handlePayNow = async (inv: Invoice) => {
    if (demoMode) {
      setInvoices((prev) =>
        prev.map((row) =>
          row.id === inv.id
            ? {
                ...row,
                status: "paid",
                auto_chase_enabled: false,
                paid_at: new Date().toISOString(),
              }
            : row
        )
      );
      setLogs((prev) => [
        {
          id: `demo-log-${Date.now()}`,
          project_id: project.id,
          actor_name: "Paddle",
          actor_role: "system",
          message: `Demo payment received for ${inv.invoice_number} (${formatCurrency(
            inv.amount_cents,
            inv.currency
          )}). Auto-Chase stopped.`,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(`${inv.invoice_number} paid! Auto-Chase stopped automatically.`);
      return;
    }

    const directUrl = inv.payment_url;
    if (directUrl && /^https:\/\//i.test(directUrl) && !directUrl.includes("/demo")) {
      window.location.href = directUrl;
      return;
    }

    setBusyId(inv.id);
    try {
      const res = await fetch(`/api/invoices/${inv.id}/checkout`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        showToast(data.error || "Unable to launch checkout.");
        return;
      }
      window.location.href = data.url;
    } finally {
      setBusyId(null);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login?role=client";
  };

  const completedCount = milestones.filter((m) => m.is_completed).length;

  return (
    <div
      className="min-h-screen bg-zinc-50/70 dark:bg-zinc-950"
      style={{ ["--brand-color" as string]: brandColor }}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-xs font-medium text-white dark:text-zinc-900 shadow-lg">
          <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
          {toast}
        </div>
      )}

      {demoMode && (
        <div className="flex items-center justify-center gap-2 border-b border-amber-200/80 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-1.5 text-xs text-amber-900 dark:text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Interactive Client Portal Demo — try approving deliverables or clicking Pay Now.</span>
          <Link href="/demo/admin" className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 ml-1">
            <ArrowLeft className="h-3 w-3" /> Back to Admin
          </Link>
        </div>
      )}

      {/* White-Label Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <DeskflowLogo
              name={workspace.name}
              logoUrl={workspace.logo_url}
              brandColor={brandColor}
            />
            <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">/</span>
            <span className="hidden sm:inline truncate text-sm text-zinc-600 dark:text-zinc-300">
              {project.title}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2.5">
              <Progress
                value={project.progress_pct}
                className="w-24 h-1.5"
                indicatorStyle={{ backgroundColor: brandColor }}
              />
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 tabular-nums">
                {project.progress_pct}%
              </span>
            </div>
            <Badge className={statusMeta.className}>
              <span className={cn("h-1.5 w-1.5 rounded-full", statusMeta.dot)} />
              {statusMeta.label}
            </Badge>
            <ThemeToggle />
            {!demoMode && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-zinc-500"
                onClick={handleSignOut}
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Single-Screen Portal Layout */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {paymentBanner === "success" && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Payment received! Thank you — automated invoice reminders have been stopped.
          </div>
        )}
        {paymentBanner === "cancelled" && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            Checkout was cancelled. Your invoice remains open whenever you&apos;re ready.
          </div>
        )}

        {/* Project Summary & Milestone Bar */}
        <Card>
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Welcome back, {client.name}
                  {client.company_name ? ` · ${client.company_name}` : ""}
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {project.title}
                </h1>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-zinc-500">Overall progress</p>
                <p className="text-2xl font-semibold tabular-nums tracking-tight">
                  {project.progress_pct}%
                </p>
              </div>
            </div>

            <Progress
              value={project.progress_pct}
              className="mt-4 h-2"
              indicatorStyle={{ backgroundColor: brandColor }}
            />

            {milestones.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {milestones.map((ms) => (
                  <span
                    key={ms.id}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
                      ms.is_completed
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-400"
                        : "border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                    )}
                  >
                    {ms.is_completed ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Circle className="h-3 w-3 text-zinc-300 dark:text-zinc-600" />
                    )}
                    {ms.title}
                  </span>
                ))}
                <span className="ml-auto text-[11px] text-zinc-400 tabular-nums">
                  {completedCount}/{milestones.length} milestones complete
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Two-Column Content Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Deliverables Queue (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                Deliverables Queue
              </h2>
              <span className="text-xs text-zinc-500 tabular-nums">
                {deliverables.filter((d) => d.status === "pending_review").length} awaiting review
              </span>
            </div>

            {deliverables.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="mx-auto h-6 w-6 text-zinc-300 mb-2" />
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    No deliverables uploaded yet
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {workspace.name} will post files here when they&apos;re ready for your sign-off.
                  </p>
                </CardContent>
              </Card>
            ) : (
              deliverables.map((del) => {
                const delMeta = getDeliverableStatusMeta(del.status);
                const isRevisionOpen = revisionOpenId === del.id;
                return (
                  <Card key={del.id} className="overflow-hidden">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                            <FileText className="h-4 w-4 text-zinc-500" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                                {del.title}
                              </h3>
                              <Badge variant="outline" className="font-mono text-[10px] px-1.5 py-0">
                                v{del.version}
                              </Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-zinc-500 truncate">
                              {del.file_name || "External preview link"}
                              {del.file_size ? ` · ${formatFileSize(del.file_size)}` : ""} ·{" "}
                              {formatRelativeTime(del.created_at)}
                            </p>
                          </div>
                        </div>

                        <Badge className={delMeta.className}>{delMeta.label}</Badge>
                      </div>

                      {del.feedback_note && (
                        <div
                          className={cn(
                            "rounded-md border px-3 py-2 text-xs leading-relaxed",
                            del.status === "revision_requested"
                              ? "border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-300"
                              : "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-300"
                          )}
                        >
                          <span className="font-medium">Note: </span>
                          {del.feedback_note}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-zinc-600 dark:text-zinc-300"
                            onClick={() => handlePreviewOrDownload(del, false)}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Preview
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-zinc-600 dark:text-zinc-300"
                            onClick={() => handlePreviewOrDownload(del, true)}
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </Button>
                        </div>

                        <div className="flex items-center gap-2">
                          {del.status !== "approved" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => {
                                  setRevisionOpenId(isRevisionOpen ? null : del.id);
                                  setRevisionNote("");
                                }}
                                disabled={busyId === del.id}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Request Revision
                              </Button>
                              <Button
                                size="sm"
                                className="h-8 text-xs hover:opacity-90"
                                style={{ backgroundColor: brandColor, color: brandText }}
                                onClick={() => handleApprove(del)}
                                disabled={busyId === del.id}
                              >
                                <Check className="h-3.5 w-3.5" />
                                {busyId === del.id ? "Saving..." : "Approve"}
                              </Button>
                            </>
                          )}
                          {del.status === "approved" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Signed off
                            </span>
                          )}
                        </div>
                      </div>

                      {isRevisionOpen && (
                        <div className="space-y-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900 p-3">
                          <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            <MessageSquare className="h-3.5 w-3.5" />
                            What should we revise?
                          </label>
                          <Textarea
                            placeholder="e.g. Could we tighten the hero spacing and test a slightly bolder headline weight?"
                            value={revisionNote}
                            onChange={(e) => setRevisionNote(e.target.value)}
                            autoFocus
                          />
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRevisionOpenId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleSubmitRevision(del)}
                              disabled={busyId === del.id}
                            >
                              Send Revision Note
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* Right: Invoices + Activity Feed (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Invoices Card */}
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <CreditCard className="h-4 w-4 text-zinc-400" />
                  Invoices
                </CardTitle>
                <span className="text-[11px] text-zinc-500">
                  Secure Paddle Checkout
                </span>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {invoices.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">
                    No invoices issued yet.
                  </p>
                ) : (
                  invoices.map((inv) => {
                    const invMeta = getInvoiceStatusMeta(inv.status);
                    return (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-medium">
                              {inv.invoice_number}
                            </span>
                            <Badge className={invMeta.className}>{invMeta.label}</Badge>
                          </div>
                          <p className="mt-1 text-sm font-semibold tabular-nums">
                            {formatCurrency(inv.amount_cents, inv.currency)}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {inv.status === "paid"
                              ? `Paid ${inv.paid_at ? formatDate(inv.paid_at) : ""}`
                              : `Due ${formatDate(inv.due_date)}`}
                          </p>
                        </div>

                        {inv.status !== "paid" ? (
                          <Button
                            size="sm"
                            className="h-8 text-xs shrink-0 hover:opacity-90"
                            style={{ backgroundColor: brandColor, color: brandText }}
                            onClick={() => handlePayNow(inv)}
                            disabled={busyId === inv.id}
                          >
                            {busyId === inv.id ? "Opening..." : "Pay Now"}
                          </Button>
                        ) : (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                        )}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {/* Quick Activity Feed */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Activity Feed</CardTitle>
              </CardHeader>
              <CardContent>
                {logs.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">No updates yet.</p>
                ) : (
                  <ol className="relative space-y-4 border-l border-zinc-200 dark:border-zinc-800 pl-4 ml-1">
                    {logs.map((entry) => (
                      <li key={entry.id} className="relative">
                        <span
                          className={cn(
                            "absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ring-4 ring-white dark:ring-zinc-900",
                            entry.actor_role === "client"
                              ? "bg-emerald-500"
                              : entry.actor_role === "agency"
                              ? "bg-zinc-900 dark:bg-zinc-200"
                              : "bg-blue-500"
                          )}
                        />
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {entry.actor_name}
                          </span>
                          <span className="text-[10px] text-zinc-400 shrink-0">
                            {formatRelativeTime(entry.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                          {entry.message}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
