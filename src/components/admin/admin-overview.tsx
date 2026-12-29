"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Copy,
  Check,
  FileUp,
  Send,
  FolderKanban,
  Clock,
  DollarSign,
  AlertCircle,
  ExternalLink,
  MailCheck,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  cn,
  formatCurrency,
  formatDate,
  getInitials,
  getPortalUrl,
  getProjectStatusMeta,
} from "@/lib/utils";
import type { ClientWithProject, Deliverable, Invoice, Workspace } from "@/types/database";

interface AdminOverviewProps {
  workspace: Workspace;
  initialClients: ClientWithProject[];
  initialDeliverables: Deliverable[];
  initialInvoices: Invoice[];
  demoMode?: boolean;
}

export function AdminOverview({
  workspace,
  initialClients,
  initialDeliverables,
  initialInvoices,
  demoMode = false,
}: AdminOverviewProps) {
  const [clients, setClients] = useState<ClientWithProject[]>(initialClients);
  const [deliverables, setDeliverables] = useState<Deliverable[]>(initialDeliverables);
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Dialog states
  const [newClientOpen, setNewClientOpen] = useState(false);
  const [deliverableTarget, setDeliverableTarget] = useState<ClientWithProject | null>(null);
  const [invoiceTarget, setInvoiceTarget] = useState<ClientWithProject | null>(null);

  // Loading & form errors
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // New Client form
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [sendInviteEmail, setSendInviteEmail] = useState(true);

  // New Deliverable form
  const [delTitle, setDelTitle] = useState("");
  const [delFile, setDelFile] = useState<File | null>(null);
  const [delExternalUrl, setDelExternalUrl] = useState("");

  // New Invoice form
  const [invDesc, setInvDesc] = useState("Project Milestone Payment");
  const [invAmount, setInvAmount] = useState("2500");
  const [invDueDate, setInvDueDate] = useState(() =>
    new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
  );
  const [invAutoChase, setInvAutoChase] = useState(true);
  const [invPaymentUrl, setInvPaymentUrl] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // KPIs
  const kpis = useMemo(() => {
    const activeProjects = clients.filter(
      (c) => c.project && c.project.status !== "completed"
    ).length;

    const pendingApprovals = deliverables.filter(
      (d) => d.status === "pending_review"
    ).length;

    const now = new Date();
    const collectedMtd = invoices
      .filter((i) => {
        if (i.status !== "paid") return false;
        const paidDate = new Date(i.paid_at || i.updated_at);
        return (
          paidDate.getUTCMonth() === now.getUTCMonth() &&
          paidDate.getUTCFullYear() === now.getUTCFullYear()
        );
      })
      .reduce((sum, i) => sum + i.amount_cents, 0);

    const overdueAmount = invoices
      .filter((i) => i.status === "overdue")
      .reduce((sum, i) => sum + i.amount_cents, 0);

    const overdueCount = invoices.filter((i) => i.status === "overdue").length;

    return { activeProjects, pendingApprovals, collectedMtd, overdueAmount, overdueCount };
  }, [clients, deliverables, invoices]);

  const handleCopyMagicLink = async (client: ClientWithProject) => {
    try {
      let url = demoMode
        ? `${window.location.origin}/demo/portal?client=${client.id}`
        : client.project
        ? getPortalUrl(client.project.id, workspace.custom_subdomain)
        : window.location.origin;

      if (!demoMode) {
        const res = await fetch(`/api/clients/${client.id}/magic-link`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ send_email: false }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.magic_link_url) url = data.magic_link_url;
        }
      }

      await navigator.clipboard.writeText(url);
      setCopiedId(client.id);
      showToast(`Magic portal link copied for ${client.name}`);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast("Unable to copy link. Check browser clipboard permissions.");
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      if (demoMode) {
        const id = `demo-cli-${Date.now()}`;
        const projId = `demo-proj-${Date.now()}`;
        const newRow: ClientWithProject = {
          id,
          workspace_id: workspace.id,
          user_id: null,
          name: clientName,
          email: clientEmail,
          company_name: companyName || clientName,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          project: {
            id: projId,
            workspace_id: workspace.id,
            client_id: id,
            title: projectTitle,
            status: "on_track",
            progress_pct: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          pending_approvals: 0,
          overdue_cents: 0,
          total_invoiced_cents: 0,
          next_due_date: null,
        };
        setClients((prev) => [newRow, ...prev]);
        setNewClientOpen(false);
        setClientName("");
        setClientEmail("");
        setCompanyName("");
        setProjectTitle("");
        showToast(`Portal created for ${newRow.name} — ready to share!`);
        return;
      }

      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: clientName,
          email: clientEmail,
          company_name: companyName,
          project_title: projectTitle,
          send_magic_link: sendInviteEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not create client portal.");
        return;
      }

      const created: ClientWithProject = {
        ...data.client,
        project: data.project,
        pending_approvals: 0,
        overdue_cents: 0,
        total_invoiced_cents: 0,
        next_due_date: null,
      };
      setClients((prev) => [created, ...prev]);
      setNewClientOpen(false);
      setClientName("");
      setClientEmail("");
      setCompanyName("");
      setProjectTitle("");
      showToast(
        data.magic_link_sent
          ? `Portal created & magic link emailed to ${created.email}`
          : `Portal created for ${created.name}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverableTarget?.project) return;
    setFormError(null);
    setSubmitting(true);

    try {
      if (demoMode) {
        const newDel: Deliverable = {
          id: `demo-del-${Date.now()}`,
          project_id: deliverableTarget.project.id,
          title: delTitle,
          file_url: delExternalUrl || "https://example.com/deliverable.pdf",
          file_name: delFile?.name || "deliverable-v1.pdf",
          file_size: delFile?.size || 1_450_000,
          mime_type: delFile?.type || "application/pdf",
          version: 1,
          status: "pending_review",
          feedback_note: null,
          reviewed_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setDeliverables((prev) => [newDel, ...prev]);
        setClients((prev) =>
          prev.map((c) =>
            c.id === deliverableTarget.id
              ? {
                  ...c,
                  pending_approvals: c.pending_approvals + 1,
                  project: c.project ? { ...c.project, status: "action_needed" } : null,
                }
              : c
          )
        );
        showToast(`Uploaded "${delTitle}" for ${deliverableTarget.name}`);
        setDeliverableTarget(null);
        setDelTitle("");
        setDelFile(null);
        setDelExternalUrl("");
        return;
      }

      const formData = new FormData();
      formData.append("project_id", deliverableTarget.project.id);
      formData.append("title", delTitle);
      if (delFile) formData.append("file", delFile);
      if (delExternalUrl) formData.append("external_url", delExternalUrl);

      const res = await fetch("/api/deliverables", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to upload deliverable.");
        return;
      }

      setDeliverables((prev) => [data.deliverable, ...prev]);
      setClients((prev) =>
        prev.map((c) =>
          c.id === deliverableTarget.id
            ? {
                ...c,
                pending_approvals: c.pending_approvals + 1,
                project:
                  c.project && c.project.status !== "completed"
                    ? { ...c.project, status: "action_needed" }
                    : c.project,
              }
            : c
        )
      );
      showToast(`Uploaded "${data.deliverable.title}" (v${data.deliverable.version})`);
      setDeliverableTarget(null);
      setDelTitle("");
      setDelFile(null);
      setDelExternalUrl("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceTarget?.project) return;
    setFormError(null);
    setSubmitting(true);

    try {
      const amountCents = Math.round(Number(invAmount) * 100);
      if (demoMode) {
        const newInv: Invoice = {
          id: `demo-inv-${Date.now()}`,
          project_id: invoiceTarget.project.id,
          client_id: invoiceTarget.id,
          invoice_number: `INV-${Math.floor(1100 + Math.random() * 800)}`,
          description: invDesc,
          amount_cents: amountCents,
          currency: "usd",
          due_date: invDueDate,
          status: "sent",
          payment_url: invPaymentUrl.trim() || "https://sandbox-buy.paddle.com/demo",
          paddle_transaction_id: null,
          auto_chase_enabled: invAutoChase,
          last_reminder_sent_at: null,
          last_reminder_stage: null,
          paid_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setInvoices((prev) => [newInv, ...prev]);
        setClients((prev) =>
          prev.map((c) =>
            c.id === invoiceTarget.id
              ? {
                  ...c,
                  total_invoiced_cents: c.total_invoiced_cents + amountCents,
                  next_due_date: c.next_due_date
                    ? c.next_due_date < invDueDate
                      ? c.next_due_date
                      : invDueDate
                    : invDueDate,
                }
              : c
          )
        );
        showToast(
          `Invoice ${newInv.invoice_number} sent${invAutoChase ? " with Auto-Chase ON" : ""}`
        );
        setInvPaymentUrl("");
      setInvoiceTarget(null);
        return;
      }

      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: invoiceTarget.project.id,
          client_id: invoiceTarget.id,
          description: invDesc,
          amount_dollars: Number(invAmount),
          currency: "usd",
          due_date: invDueDate,
          auto_chase_enabled: invAutoChase,
          send_immediately: true,
          payment_url: invPaymentUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to create invoice.");
        return;
      }

      setInvoices((prev) => [data.invoice, ...prev]);
      setClients((prev) =>
        prev.map((c) =>
          c.id === invoiceTarget.id
            ? {
                ...c,
                total_invoiced_cents: c.total_invoiced_cents + data.invoice.amount_cents,
                next_due_date: c.next_due_date ?? data.invoice.due_date,
              }
            : c
        )
      );
      showToast(
        `Invoice ${data.invoice.invoice_number} created${
          invAutoChase ? " · Auto-Chase enabled" : ""
        }`
      );
      setInvPaymentUrl("");
      setInvoiceTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-xs font-medium text-white dark:text-zinc-900 shadow-lg">
          <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
          {toast}
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Overview
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Manage client portals, approvals, and automated invoice follow-ups.
          </p>
        </div>

        <Button
          onClick={() => {
            setFormError(null);
            setNewClientOpen(true);
          }}
          style={{ backgroundColor: workspace.brand_color || "#18181b" }}
          className="text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          New Client Portal
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Active Projects
            </CardTitle>
            <FolderKanban className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight tabular-nums">
              {kpis.activeProjects}
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">
              {clients.length} total client portals
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Pending Approvals
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight tabular-nums">
              {kpis.pendingApprovals}
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">
              Deliverables awaiting client sign-off
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Total Collected (MTD)
            </CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight tabular-nums">
              {formatCurrency(kpis.collectedMtd)}
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">
              Settled via Paddle Checkout
            </p>
          </CardContent>
        </Card>

        <Card className={cn(kpis.overdueAmount > 0 && "border-rose-200/80 dark:border-rose-900/60")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Overdue Amount
            </CardTitle>
            <AlertCircle
              className={cn(
                "h-4 w-4",
                kpis.overdueAmount > 0 ? "text-rose-500" : "text-zinc-400"
              )}
            />
          </CardHeader>
          <CardContent>
            <div
              className={cn(
                "text-2xl font-semibold tracking-tight tabular-nums",
                kpis.overdueAmount > 0 && "text-rose-600 dark:text-rose-400"
              )}
            >
              {formatCurrency(kpis.overdueAmount)}
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">
              {kpis.overdueCount > 0
                ? `${kpis.overdueCount} invoice${kpis.overdueCount === 1 ? "" : "s"} in Auto-Chase`
                : "All invoices current"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Clients Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Clients & Portals</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Copy a passwordless magic link or push deliverables and invoices in one click.
            </p>
          </div>
          <Link
            href={demoMode ? "/demo/invoices" : "/admin/invoices"}
            className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            View invoices <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {clients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 mb-3">
              <FolderKanban className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="text-sm font-medium">No client portals yet</p>
            <p className="mt-1 max-w-xs text-xs text-zinc-500">
              Create your first white-label portal and share the magic link in under 90 seconds.
            </p>
            <Button
              size="sm"
              className="mt-4"
              onClick={() => setNewClientOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Create first client
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Pending / Overdue</TableHead>
                <TableHead className="text-right">Quick Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => {
                const statusMeta = client.project
                  ? getProjectStatusMeta(client.project.status)
                  : null;
                return (
                  <TableRow key={client.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                          {getInitials(client.name)}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={demoMode ? "/demo/portal" : `/admin/clients/${client.id}`}
                            className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:underline"
                          >
                            {client.name}
                          </Link>
                          <p className="truncate text-xs text-zinc-500">
                            {client.company_name || client.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      {client.project ? (
                        <div className="min-w-[160px]">
                          <p className="text-sm text-zinc-800 dark:text-zinc-200 truncate max-w-[230px]">
                            {client.project.title}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${client.project.progress_pct}%`,
                                  backgroundColor: workspace.brand_color || "#18181b",
                                }}
                              />
                            </div>
                            <span className="text-[11px] text-zinc-500 tabular-nums">
                              {client.project.progress_pct}%
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-400">No project</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {statusMeta && (
                        <Badge className={statusMeta.className}>
                          <span className={cn("h-1.5 w-1.5 rounded-full", statusMeta.dot)} />
                          {statusMeta.label}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex flex-col items-end gap-0.5">
                        {client.overdue_cents > 0 ? (
                          <span className="text-xs font-medium text-rose-600 dark:text-rose-400 tabular-nums">
                            {formatCurrency(client.overdue_cents)} overdue
                          </span>
                        ) : client.next_due_date ? (
                          <span className="text-xs text-zinc-500 tabular-nums">
                            Due {formatDate(client.next_due_date)}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-400">Paid up</span>
                        )}
                        {client.pending_approvals > 0 && (
                          <span className="text-[11px] text-amber-600 dark:text-amber-400">
                            {client.pending_approvals} awaiting review
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyMagicLink(client)}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          {copiedId === client.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy Magic Link
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => {
                            setFormError(null);
                            setDeliverableTarget(client);
                          }}
                          title="Add Deliverable"
                        >
                          <FileUp className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">Add Deliverable</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => {
                            setFormError(null);
                            setInvoiceTarget(client);
                          }}
                          title="Send Invoice"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">Send Invoice</span>
                        </Button>
                        {client.project && (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                            title="Open Client Portal"
                          >
                            <Link href={demoMode ? "/demo/portal" : `/portal/${client.project.id}`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Dialog: Create Client Portal (<90s Flow) */}
      <Dialog open={newClientOpen} onOpenChange={setNewClientOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Client Portal</DialogTitle>
            <DialogDescription>
              Sets up an isolated, RLS-protected workspace with starter milestones in seconds.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateClient} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cli-name">Client name</Label>
                <Input
                  id="cli-name"
                  placeholder="Elena Vance"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cli-company">Company</Label>
                <Input
                  id="cli-company"
                  placeholder="Lumina Health"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cli-email">Client email (for Magic Link login)</Label>
              <Input
                id="cli-email"
                type="email"
                placeholder="elena@luminahealth.io"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="proj-title">First project title</Label>
              <Input
                id="proj-title"
                placeholder="Brand Identity & Web Relaunch"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                required
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900 px-3.5 py-2.5">
              <div>
                <p className="text-xs font-medium">Email magic link immediately</p>
                <p className="text-[11px] text-zinc-500">Sent via Resend with your agency branding.</p>
              </div>
              <Switch checked={sendInviteEmail} onCheckedChange={setSendInviteEmail} />
            </div>
            {formError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNewClientOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create Portal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Upload Deliverable */}
      <Dialog
        open={Boolean(deliverableTarget)}
        onOpenChange={(open) => !open && setDeliverableTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Deliverable</DialogTitle>
            <DialogDescription>
              Upload a file to private Supabase Storage (served via signed URLs) or link a preview for{" "}
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {deliverableTarget?.name}
              </span>
              .
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddDeliverable} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="del-title">Deliverable title</Label>
              <Input
                id="del-title"
                placeholder="Homepage Wireframes"
                value={delTitle}
                onChange={(e) => setDelTitle(e.target.value)}
                required
              />
              <p className="text-[11px] text-zinc-500">
                Re-using an existing title automatically increments the version tag (v2, v3…).
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="del-file">File upload (PDF, PNG, ZIP — max 50 MB)</Label>
              <Input
                id="del-file"
                type="file"
                onChange={(e) => setDelFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="del-url">Or external preview URL (Figma / Loom / Drive)</Label>
              <Input
                id="del-url"
                type="url"
                placeholder="https://figma.com/file/..."
                value={delExternalUrl}
                onChange={(e) => setDelExternalUrl(e.target.value)}
              />
            </div>
            {formError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeliverableTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Uploading..." : "Publish for Review"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Send Invoice with Auto-Chase */}
      <Dialog
        open={Boolean(invoiceTarget)}
        onOpenChange={(open) => !open && setInvoiceTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Invoice</DialogTitle>
            <DialogDescription>
              Creates a Paddle Checkout link automatically (or paste any payment link) for{" "}
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {invoiceTarget?.name}
              </span>
              .
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendInvoice} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="inv-desc">Description</Label>
              <Input
                id="inv-desc"
                value={invDesc}
                onChange={(e) => setInvDesc(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="inv-amount">Amount (USD)</Label>
                <Input
                  id="inv-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={invAmount}
                  onChange={(e) => setInvAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-due">Due date</Label>
                <Input
                  id="inv-due"
                  type="date"
                  value={invDueDate}
                  onChange={(e) => setInvDueDate(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-pay-url">Custom payment link (optional)</Label>
              <Input
                id="inv-pay-url"
                type="url"
                placeholder="Leave blank to auto-generate a Paddle Checkout link"
                value={invPaymentUrl}
                onChange={(e) => setInvPaymentUrl(e.target.value)}
              />
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MailCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-semibold">Auto-Chase Late Invoices</span>
                </div>
                <Switch checked={invAutoChase} onCheckedChange={setInvAutoChase} />
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Automatically emails polite reminders via Resend at{" "}
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  −3 days, due date, +3 days overdue, and +7 days overdue
                </span>
                . Stops the instant Paddle marks the invoice paid.
              </p>
            </div>
            {formError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInvoiceTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Sending..." : "Create & Send Invoice"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
