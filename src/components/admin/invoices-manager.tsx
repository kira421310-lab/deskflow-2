"use client";

import { useState } from "react";
import { MailCheck, Check, Clock, Zap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CHASE_CADENCE_STEPS } from "@/lib/invoice-chaser";
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  getInvoiceStatusMeta,
  getReminderStageLabel,
} from "@/lib/utils";
import type { InvoiceWithRelations } from "@/types/database";

interface InvoicesManagerProps {
  initialInvoices: InvoiceWithRelations[];
  demoMode?: boolean;
}

export function InvoicesManager({ initialInvoices, demoMode = false }: InvoicesManagerProps) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [filter, setFilter] = useState<"all" | "open" | "overdue" | "paid">("all");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const filtered = invoices.filter((inv) => {
    if (filter === "open") return inv.status === "sent" || inv.status === "overdue";
    if (filter === "overdue") return inv.status === "overdue";
    if (filter === "paid") return inv.status === "paid";
    return true;
  });

  const toggleAutoChase = async (inv: InvoiceWithRelations, next: boolean) => {
    setInvoices((prev) =>
      prev.map((row) => (row.id === inv.id ? { ...row, auto_chase_enabled: next } : row))
    );
    if (!demoMode) {
      await fetch(`/api/invoices/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auto_chase_enabled: next }),
      });
    }
    showToast(
      next
        ? `Auto-Chase enabled for ${inv.invoice_number}`
        : `Auto-Chase paused for ${inv.invoice_number}`
    );
  };

  const markPaid = async (inv: InvoiceWithRelations) => {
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
    if (!demoMode) {
      await fetch(`/api/invoices/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid" }),
      });
    }
    showToast(`${inv.invoice_number} marked paid — Auto-Chase stopped.`);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-xs font-medium text-white dark:text-zinc-900 shadow-lg">
          <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Invoices & Auto-Chase
        </h1>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Daily cron (<code className="font-mono text-[11px]">/api/cron/invoice-chaser</code>) sends escalating Resend reminders and stops immediately on Paddle payment.
        </p>
      </div>

      {/* 4-Stage Auto-Chase Cadence Strip */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Automated Follow-Up Cadence
          </CardTitle>
          <CardDescription>
            Every invoice with Auto-Chase toggled ON follows this polite escalation sequence until paid.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CHASE_CADENCE_STEPS.map((step, idx) => (
              <div
                key={step.stage}
                className="relative rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-medium text-zinc-500">
                    Stage {idx + 1}
                  </span>
                  <Badge variant={idx >= 2 ? "danger" : idx === 1 ? "warning" : "default"}>
                    {step.dayOffset}
                  </Badge>
                </div>
                <p className="mt-2 text-sm font-medium">{step.label}</p>
                <p className="mt-0.5 text-[11px] text-zinc-500">{step.tone}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filter Tabs + Table */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 px-5 py-3.5">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5">
            {(["all", "open", "overdue", "paid"] as const).map((key) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  filter === key
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-subtle"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                {key}
              </button>
            ))}
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">
            {filtered.length} invoice{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Auto-Chase</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((inv) => {
              const statusMeta = getInvoiceStatusMeta(inv.status);
              return (
                <TableRow key={inv.id}>
                  <TableCell>
                    <p className="font-mono text-xs font-medium">{inv.invoice_number}</p>
                    <p className="text-xs text-zinc-500 truncate max-w-[200px]">
                      {inv.description}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">
                      {inv.client?.name || "Client"}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {inv.client?.email || ""}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                    {formatDate(inv.due_date)}
                  </TableCell>
                  <TableCell className="text-sm font-medium tabular-nums">
                    {formatCurrency(inv.amount_cents, inv.currency)}
                  </TableCell>
                  <TableCell>
                    <Badge className={statusMeta.className}>{statusMeta.label}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Switch
                        checked={inv.auto_chase_enabled}
                        disabled={inv.status === "paid" || inv.status === "draft"}
                        onCheckedChange={(v) => toggleAutoChase(inv, v)}
                      />
                      <div className="text-[11px] leading-tight">
                        {inv.status === "paid" ? (
                          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <MailCheck className="h-3 w-3" /> Stopped
                          </span>
                        ) : inv.last_reminder_stage ? (
                          <span className="text-zinc-500">
                            {getReminderStageLabel(inv.last_reminder_stage)}
                            {inv.last_reminder_sent_at && (
                              <span className="block text-[10px] text-zinc-400">
                                {formatRelativeTime(inv.last_reminder_sent_at)}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-zinc-400 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {inv.auto_chase_enabled ? "Scheduled" : "Off"}
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {inv.status !== "paid" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => markPaid(inv)}
                      >
                        Mark Paid
                      </Button>
                    ) : (
                      <span className="text-[11px] text-zinc-400">
                        Paid {inv.paid_at ? formatDate(inv.paid_at) : ""}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
