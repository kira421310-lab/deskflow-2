import { NextResponse } from "next/server";
import { requireAgencyWorkspace } from "@/lib/auth";
import { createInvoiceSchema } from "@/lib/validation";
import { createPaddleInvoiceTransaction, isPaddleConfigured } from "@/lib/paddle";
import { generateInvoiceNumber } from "@/lib/utils";

export async function GET() {
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: projects } = await supabase
    .from("projects")
    .select("id")
    .eq("workspace_id", workspace.id);

  const projectIds = (projects ?? []).map((p) => p.id);
  if (projectIds.length === 0) {
    return NextResponse.json({ invoices: [], workspace });
  }

  const { data: invoices, error } = await supabase
    .from("invoices")
    .select(
      "*, client:clients(id, name, email, company_name), project:projects(id, title, workspace_id)"
    )
    .in("project_id", projectIds)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ invoices: invoices ?? [], workspace });
}

export async function POST(request: Request) {
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid invoice details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const {
    project_id,
    client_id,
    description,
    amount_dollars,
    currency,
    due_date,
    auto_chase_enabled,
    send_immediately,
    payment_url: customPaymentUrl,
  } = parsed.data;

  const [{ data: project }, { data: client }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, title, workspace_id")
      .eq("id", project_id)
      .eq("workspace_id", workspace.id)
      .single(),
    supabase
      .from("clients")
      .select("id, name, email, workspace_id")
      .eq("id", client_id)
      .eq("workspace_id", workspace.id)
      .single(),
  ]);

  if (!project || !client) {
    return NextResponse.json({ error: "Project or client not found." }, { status: 404 });
  }

  const amountCents = Math.round(amount_dollars * 100);
  const invoiceNumber = generateInvoiceNumber();

  const { data: invoice, error: insertError } = await supabase
    .from("invoices")
    .insert({
      project_id,
      client_id,
      invoice_number: invoiceNumber,
      description,
      amount_cents: amountCents,
      currency,
      due_date,
      status: send_immediately ? "sent" : "draft",
      auto_chase_enabled,
      payment_url: customPaymentUrl || null,
    })
    .select("*")
    .single();

  if (insertError || !invoice) {
    return NextResponse.json(
      { error: insertError?.message || "Failed to create invoice." },
      { status: 500 }
    );
  }

  // Generate a Paddle Checkout Transaction automatically if no custom link was given
  let paymentUrl: string | null = customPaymentUrl || null;
  let paddleTransactionId: string | null = null;

  if (!paymentUrl && isPaddleConfigured()) {
    try {
      const tx = await createPaddleInvoiceTransaction({
        invoiceId: invoice.id,
        invoiceNumber,
        description,
        amountCents,
        currency,
        clientEmail: client.email,
        projectId: project_id,
        workspaceName: workspace.name,
      });
      paymentUrl = tx.checkoutUrl;
      paddleTransactionId = tx.id;

      await supabase
        .from("invoices")
        .update({
          payment_url: paymentUrl,
          paddle_transaction_id: paddleTransactionId,
        })
        .eq("id", invoice.id);
    } catch (err) {
      console.error("Paddle transaction creation failed:", err);
    }
  }

  await supabase.from("activity_logs").insert({
    project_id,
    actor_name: workspace.name,
    actor_role: "agency",
    message: `Created invoice ${invoiceNumber} for $${amount_dollars.toLocaleString()}${
      auto_chase_enabled ? " (Auto-Chase enabled)" : ""
    }`,
  });

  return NextResponse.json(
    {
      invoice: {
        ...invoice,
        payment_url: paymentUrl,
        paddle_transaction_id: paddleTransactionId,
      },
      paddle_configured: isPaddleConfigured(),
    },
    { status: 201 }
  );
}
