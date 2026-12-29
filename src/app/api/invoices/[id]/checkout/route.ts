import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPaddleInvoiceTransaction, isPaddleConfigured } from "@/lib/paddle";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: invoiceId } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // RLS ensures only the invoice's client or workspace owner can fetch it
  const { data: invoice, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .single();

  if (error || !invoice) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }
  if (invoice.status === "paid") {
    return NextResponse.json({ error: "Invoice is already paid." }, { status: 400 });
  }

  // Reuse an existing custom/Paddle payment URL if saved
  const existingUrl = invoice.payment_url;
  if (existingUrl && /^https:\/\//i.test(existingUrl)) {
    return NextResponse.json({ url: existingUrl });
  }

  if (!isPaddleConfigured()) {
    return NextResponse.json(
      {
        error:
          "No payment link set yet. Add PADDLE_API_KEY to .env.local or paste a payment link on the invoice.",
      },
      { status: 503 }
    );
  }

  const [{ data: project }, { data: client }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, workspace_id")
      .eq("id", invoice.project_id)
      .single(),
    supabase
      .from("clients")
      .select("email")
      .eq("id", invoice.client_id)
      .single(),
  ]);

  if (!project || !client) {
    return NextResponse.json(
      { error: "Related project or client not found." },
      { status: 404 }
    );
  }

  const admin = process.env.SUPABASE_SERVICE_ROLE_KEY ? createAdminClient() : supabase;
  const { data: ws } = await admin
    .from("workspaces")
    .select("name")
    .eq("id", project.workspace_id)
    .single();

  try {
    const tx = await createPaddleInvoiceTransaction({
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoice_number,
      description: invoice.description,
      amountCents: invoice.amount_cents,
      currency: invoice.currency,
      clientEmail: client.email,
      projectId: project.id,
      workspaceName: ws?.name || "Deskflow Studio",
    });

    if (!tx.checkoutUrl) {
      return NextResponse.json(
        {
          error:
            "Paddle returned no checkout URL. Set your Default Payment Link in Paddle → Checkout → Checkout settings.",
        },
        { status: 502 }
      );
    }

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      await createAdminClient()
        .from("invoices")
        .update({
          payment_url: tx.checkoutUrl,
          paddle_transaction_id: tx.id,
        })
        .eq("id", invoice.id);
    }

    return NextResponse.json({ url: tx.checkoutUrl, transaction_id: tx.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create Paddle checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
