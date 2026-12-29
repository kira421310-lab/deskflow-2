import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAgencyWorkspace } from "@/lib/auth";

const patchInvoiceSchema = z.object({
  auto_chase_enabled: z.boolean().optional(),
  status: z.enum(["draft", "sent", "paid", "overdue"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: invoiceId } = await context.params;
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const updates: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "paid") {
    updates.auto_chase_enabled = false;
    updates.paid_at = new Date().toISOString();
  }

  const { data: invoice, error } = await supabase
    .from("invoices")
    .update(updates)
    .eq("id", invoiceId)
    .select("*")
    .single();

  if (error || !invoice) {
    return NextResponse.json({ error: error?.message || "Invoice not found." }, { status: 404 });
  }

  if (parsed.data.status === "paid") {
    await supabase.from("activity_logs").insert({
      project_id: invoice.project_id,
      actor_name: workspace.name,
      actor_role: "agency",
      message: `Marked ${invoice.invoice_number} as Paid. Auto-Chase stopped.`,
    });
  }

  return NextResponse.json({ invoice });
}
