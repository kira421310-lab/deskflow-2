import { NextResponse } from "next/server";
import { verifyPaddleWebhookSignature } from "@/lib/paddle";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatCurrency } from "@/lib/utils";

export const runtime = "nodejs";

interface PaddleWebhookEvent {
  event_id?: string;
  event_type: string;
  occurred_at?: string;
  data?: {
    id?: string;
    status?: string;
    customer_id?: string;
    subscription_id?: string | null;
    custom_data?: Record<string, unknown> | null;
  };
}

export async function POST(request: Request) {
  const signature = request.headers.get("paddle-signature");
  const webhookSecret = process.env.PADDLE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Missing Paddle-Signature header or PADDLE_WEBHOOK_SECRET." },
      { status: 400 }
    );
  }

  const rawBody = await request.text();

  const valid = verifyPaddleWebhookSignature(rawBody, signature, webhookSecret);
  if (!valid) {
    return NextResponse.json(
      { error: "Paddle webhook signature verification failed." },
      { status: 400 }
    );
  }

  let event: PaddleWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PaddleWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const admin = createAdminClient();
  const data = event.data ?? {};
  const custom = (data.custom_data ?? {}) as Record<string, unknown>;

  try {
    switch (event.event_type) {
      case "transaction.completed":
      case "transaction.paid": {
        const type = String(custom.deskflow_type ?? "");
        const invoiceId = typeof custom.deskflow_invoice_id === "string" ? custom.deskflow_invoice_id : null;

        // 1. Client Invoice Paid -> mark paid & STOP Auto-Chase immediately
        if (type === "client_invoice" || invoiceId) {
          if (invoiceId) {
            const { data: invoice } = await admin
              .from("invoices")
              .update({
                status: "paid",
                auto_chase_enabled: false,
                paid_at: new Date().toISOString(),
                paddle_transaction_id: data.id ?? null,
              })
              .eq("id", invoiceId)
              .select("id, project_id, invoice_number, amount_cents, currency")
              .single();

            if (invoice) {
              await admin.from("activity_logs").insert({
                project_id: invoice.project_id,
                actor_name: "Paddle",
                actor_role: "system",
                message: `Payment received for ${invoice.invoice_number} (${formatCurrency(
                  invoice.amount_cents,
                  invoice.currency
                )}). Auto-Chase stopped.`,
              });
            }
          }
        }

        // 2. Agency SaaS Subscription transaction completed
        if (type === "saas_subscription" && typeof custom.deskflow_workspace_id === "string") {
          const planTier = custom.deskflow_plan_tier === "agency" ? "agency" : "solo";
          await admin
            .from("workspaces")
            .update({
              paddle_customer_id: data.customer_id ?? null,
              paddle_subscription_id: data.subscription_id ?? null,
              plan_tier: planTier,
            })
            .eq("id", custom.deskflow_workspace_id);
        }
        break;
      }

      case "subscription.activated":
      case "subscription.updated": {
        const workspaceId =
          typeof custom.deskflow_workspace_id === "string" ? custom.deskflow_workspace_id : null;
        const planTier = custom.deskflow_plan_tier === "agency" ? "agency" : "solo";
        const isActive = data.status === "active" || data.status === "trialing";

        if (workspaceId) {
          await admin
            .from("workspaces")
            .update({
              paddle_customer_id: data.customer_id ?? null,
              paddle_subscription_id: data.id ?? null,
              ...(isActive ? { plan_tier: planTier } : {}),
            })
            .eq("id", workspaceId);
        } else if (data.id && !isActive && data.status === "canceled") {
          await admin
            .from("workspaces")
            .update({ plan_tier: "free", paddle_subscription_id: null })
            .eq("paddle_subscription_id", data.id);
        }
        break;
      }

      case "subscription.canceled": {
        if (data.id) {
          await admin
            .from("workspaces")
            .update({ plan_tier: "free", paddle_subscription_id: null })
            .eq("paddle_subscription_id", data.id);
        }
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error("Error processing Paddle webhook:", err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true, event_type: event.event_type });
}
