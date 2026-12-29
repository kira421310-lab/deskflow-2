import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { determineReminderStage, getCalendarDaysFromDue } from "@/lib/invoice-chaser";
import { isResendConfigured, sendInvoiceReminderEmail } from "@/lib/resend";
import { getPortalUrl, getReminderStageLabel } from "@/lib/utils";
import type { ReminderStage } from "@/types/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorizedCron(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = request.headers.get("authorization");
  if (authHeader === `Bearer ${secret}`) return true;
  const customHeader = request.headers.get("x-cron-secret");
  return customHeader === secret;
}

async function runInvoiceChaser(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized cron invocation" }, { status: 401 });
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Missing SUPABASE_SERVICE_ROLE_KEY" },
      { status: 500 }
    );
  }

  const admin = createAdminClient();
  const now = new Date();
  const resendReady = isResendConfigured();

  // Fetch all unpaid invoices (both sent & overdue)
  const { data: invoices, error } = await admin
    .from("invoices")
    .select(`
      id,
      project_id,
      client_id,
      invoice_number,
      amount_cents,
      currency,
      due_date,
      status,
      payment_url,
      auto_chase_enabled,
      last_reminder_sent_at,
      client:clients(id, name, email),
      project:projects(id, title, workspace_id, workspace:workspaces(name, brand_color, custom_subdomain))
    `)
    .in("status", ["sent", "overdue"]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const summary = {
    checked: invoices?.length ?? 0,
    marked_overdue: 0,
    reminders_sent: 0,
    reminders_skipped_no_resend: 0,
    errors: [] as string[],
    details: [] as { invoice_number: string; stage: ReminderStage; sent_to: string }[],
  };

  if (!invoices || invoices.length === 0) {
    return NextResponse.json({ ok: true, ...summary });
  }

  // Load already-sent stages in bulk for strict idempotency
  const { data: existingLogs } = await admin
    .from("invoice_reminder_logs")
    .select("invoice_id, stage")
    .in(
      "invoice_id",
      invoices.map((i) => i.id)
    );

  const sentMap = new Map<string, Set<ReminderStage>>();
  for (const row of existingLogs ?? []) {
    const set = sentMap.get(row.invoice_id) ?? new Set<ReminderStage>();
    set.add(row.stage as ReminderStage);
    sentMap.set(row.invoice_id, set);
  }

  for (const inv of invoices) {
    // 1. Automatically transition past-due 'sent' invoices to 'overdue'
    const daysFromDue = getCalendarDaysFromDue(inv.due_date, now);
    if (daysFromDue > 0 && inv.status === "sent") {
      await admin.from("invoices").update({ status: "overdue" }).eq("id", inv.id);
      summary.marked_overdue += 1;
    }

    // 2. Evaluate Auto-Chase cadence (-3d, 0d, +3d, +7d)
    const alreadySent = sentMap.get(inv.id) ?? new Set<ReminderStage>();
    const stage = determineReminderStage({
      dueDate: inv.due_date,
      status: daysFromDue > 0 ? "overdue" : inv.status,
      autoChaseEnabled: inv.auto_chase_enabled,
      alreadySentStages: alreadySent,
      now,
    });

    if (!stage) continue;

    const client = Array.isArray(inv.client) ? inv.client[0] : inv.client;
    const project = Array.isArray(inv.project) ? inv.project[0] : inv.project;
    const workspace = project
      ? Array.isArray(project.workspace)
        ? project.workspace[0]
        : project.workspace
      : null;

    if (!client?.email || !workspace) continue;

    if (!resendReady) {
      summary.reminders_skipped_no_resend += 1;
      continue;
    }

    const paymentUrl =
      inv.payment_url ||
      getPortalUrl(inv.project_id, workspace.custom_subdomain);

    try {
      const emailRes = await sendInvoiceReminderEmail({
        to: client.email,
        stage,
        clientName: client.name,
        invoiceNumber: inv.invoice_number,
        amountCents: inv.amount_cents,
        currency: inv.currency,
        dueDate: inv.due_date,
        workspaceName: workspace.name,
        brandColor: workspace.brand_color || "#18181b",
        paymentUrl,
      });

      const resendEmailId = emailRes.data?.id ?? null;

      await admin.from("invoice_reminder_logs").insert({
        invoice_id: inv.id,
        stage,
        sent_to: client.email,
        resend_email_id: resendEmailId,
      });

      await admin
        .from("invoices")
        .update({
          last_reminder_sent_at: now.toISOString(),
          last_reminder_stage: stage,
        })
        .eq("id", inv.id);

      await admin.from("activity_logs").insert({
        project_id: inv.project_id,
        actor_name: "Deskflow Auto-Chase",
        actor_role: "system",
        message: `Sent "${getReminderStageLabel(stage)}" reminder for ${inv.invoice_number} to ${client.email}`,
      });

      summary.reminders_sent += 1;
      summary.details.push({
        invoice_number: inv.invoice_number,
        stage,
        sent_to: client.email,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown email error";
      summary.errors.push(`${inv.invoice_number}: ${msg}`);
    }
  }

  return NextResponse.json({ ok: true, timestamp: now.toISOString(), ...summary });
}

export async function GET(request: Request) {
  return runInvoiceChaser(request);
}

export async function POST(request: Request) {
  return runInvoiceChaser(request);
}
