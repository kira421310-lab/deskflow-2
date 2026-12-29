"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  ExternalLink,
  Plus,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  cn,
  formatCurrency,
  formatDate,
  formatRelativeTime,
  getDeliverableStatusMeta,
  getInvoiceStatusMeta,
  getPortalUrl,
  getProjectStatusMeta,
} from "@/lib/utils";
import type {
  ActivityLog,
  Client,
  Deliverable,
  Invoice,
  Milestone,
  Project,
  Workspace,
} from "@/types/database";

interface ClientDetailProps {
  workspace: Workspace;
  client: Client;
  project: Project;
  initialMilestones: Milestone[];
  deliverables: Deliverable[];
  invoices: Invoice[];
  activityLogs: ActivityLog[];
}

export function ClientDetail({
  workspace,
  client,
  project: initialProject,
  initialMilestones,
  deliverables,
  invoices,
  activityLogs,
}: ClientDetailProps) {
  const [project, setProject] = useState(initialProject);
  const [milestones, setMilestones] = useState(initialMilestones);
  const [newMilestone, setNewMilestone] = useState("");
  const [copied, setCopied] = useState(false);

  const statusMeta = getProjectStatusMeta(project.status);

  const handleToggleMilestone = async (ms: Milestone) => {
    const next = !ms.is_completed;
    const optimistic = milestones.map((m) =>
      m.id === ms.id ? { ...m, is_completed: next } : m
    );
    setMilestones(optimistic);
    const doneCount = optimistic.filter((m) => m.is_completed).length;
    setProject((p) => ({
      ...p,
      progress_pct: optimistic.length
        ? Math.round((doneCount / optimistic.length) * 100)
        : 0,
    }));

    const res = await fetch(`/api/projects/${project.id}/milestones`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ms.id, is_completed: next }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.project) {
        setProject((p) => ({
          ...p,
          progress_pct: data.project.progress_pct,
          status: data.project.status,
        }));
      }
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestone.trim()) return;
    const res = await fetch(`/api/projects/${project.id}/milestones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newMilestone.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setMilestones((prev) => [...prev, data.milestone]);
      if (data.project) {
        setProject((p) => ({
          ...p,
          progress_pct: data.project.progress_pct,
          status: data.project.status,
        }));
      }
      setNewMilestone("");
    }
  };

  const copyLink = async () => {
    let url = getPortalUrl(project.id, workspace.custom_subdomain);
    const res = await fetch(`/api/clients/${client.id}/magic-link`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ send_email: false }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.magic_link_url) url = data.magic_link_url;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight">{project.title}</h1>
            <Badge className={statusMeta.className}>
              <span className={cn("h-1.5 w-1.5 rounded-full", statusMeta.dot)} />
              {statusMeta.label}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">
            {client.name} · {client.email}
            {client.company_name ? ` · ${client.company_name}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={copyLink}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy Magic Link"}
          </Button>
          <Button asChild size="sm">
            <Link href={`/portal/${project.id}`} target="_blank">
              <ExternalLink className="h-3.5 w-3.5" />
              Open Portal
            </Link>
          </Button>
        </div>
      </div>

      {/* Milestones */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle>Project Milestones</CardTitle>
          <span className="text-sm font-semibold tabular-nums">{project.progress_pct}%</span>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress
            value={project.progress_pct}
            indicatorStyle={{ backgroundColor: workspace.brand_color || "#18181b" }}
          />
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {milestones.map((ms) => (
              <li key={ms.id} className="flex items-center justify-between py-2.5">
                <button
                  type="button"
                  onClick={() => handleToggleMilestone(ms)}
                  className="flex items-center gap-2.5 text-left text-sm hover:opacity-80"
                >
                  {ms.is_completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-zinc-300 dark:text-zinc-600 shrink-0" />
                  )}
                  <span
                    className={cn(
                      ms.is_completed && "line-through text-zinc-400 dark:text-zinc-500"
                    )}
                  >
                    {ms.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={handleAddMilestone} className="flex items-center gap-2 pt-1">
            <Input
              placeholder="Add a milestone..."
              value={newMilestone}
              onChange={(e) => setNewMilestone(e.target.value)}
            />
            <Button type="submit" variant="outline" size="sm" className="h-9 shrink-0">
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Deliverables ({deliverables.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {deliverables.length === 0 ? (
              <p className="text-xs text-zinc-500">No deliverables uploaded yet.</p>
            ) : (
              deliverables.map((d) => {
                const meta = getDeliverableStatusMeta(d.status);
                return (
                  <div
                    key={d.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 p-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 text-zinc-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">
                          {d.title}{" "}
                          <span className="font-mono text-zinc-400">v{d.version}</span>
                        </p>
                        {d.feedback_note && (
                          <p className="mt-1 text-[11px] text-zinc-500 italic">
                            &ldquo;{d.feedback_note}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge className={meta.className}>{meta.label}</Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Invoices ({invoices.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {invoices.length === 0 ? (
                <p className="text-xs text-zinc-500">No invoices sent yet.</p>
              ) : (
                invoices.map((inv) => {
                  const meta = getInvoiceStatusMeta(inv.status);
                  return (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 p-3"
                    >
                      <div>
                        <p className="font-mono text-xs font-medium">{inv.invoice_number}</p>
                        <p className="text-[11px] text-zinc-500">
                          Due {formatDate(inv.due_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-semibold tabular-nums">
                          {formatCurrency(inv.amount_cents, inv.currency)}
                        </span>
                        <Badge className={meta.className}>{meta.label}</Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {activityLogs.slice(0, 6).map((log) => (
                  <li key={log.id} className="text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{log.actor_name}</span>
                      <span className="text-[10px] text-zinc-400">
                        {formatRelativeTime(log.created_at)}
                      </span>
                    </div>
                    <p className="text-zinc-500 mt-0.5">{log.message}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
