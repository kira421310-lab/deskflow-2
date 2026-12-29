import { redirect } from "next/navigation";
import { InvoicesManager } from "@/components/admin/invoices-manager";
import { requireAgencyWorkspace } from "@/lib/auth";
import type { InvoiceWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage() {
  const { supabase, workspace } = await requireAgencyWorkspace();
  if (!workspace) redirect("/login");

  const { data: projects } = await supabase
    .from("projects")
    .select("id")
    .eq("workspace_id", workspace.id);

  const projectIds = (projects ?? []).map((p) => p.id);

  const { data: invoices } = projectIds.length
    ? await supabase
        .from("invoices")
        .select(
          "*, client:clients(id, name, email, company_name), project:projects(id, title, workspace_id)"
        )
        .in("project_id", projectIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <InvoicesManager initialInvoices={(invoices ?? []) as unknown as InvoiceWithRelations[]} />
  );
}
