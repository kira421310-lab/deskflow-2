import { redirect } from "next/navigation";
import { AdminOverview } from "@/components/admin/admin-overview";
import { requireAgencyWorkspace } from "@/lib/auth";
import type { ClientWithProject, Deliverable, Invoice } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const { supabase, workspace } = await requireAgencyWorkspace();
  if (!workspace) redirect("/login");

  const [clientsRes, projectsRes] = await Promise.all([
    supabase
      .from("clients")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false }),
    supabase.from("projects").select("*").eq("workspace_id", workspace.id),
  ]);

  const projects = projectsRes.data ?? [];
  const projectIds = projects.map((p) => p.id);

  const [deliverablesRes, invoicesRes] = projectIds.length
    ? await Promise.all([
        supabase
          .from("deliverables")
          .select("*")
          .in("project_id", projectIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("invoices")
          .select("*")
          .in("project_id", projectIds)
          .order("created_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];

  const deliverables = (deliverablesRes.data ?? []) as Deliverable[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];
  const projectsByClient = new Map(projects.map((p) => [p.client_id, p]));

  const clients: ClientWithProject[] = (clientsRes.data ?? []).map((client) => {
    const project = projectsByClient.get(client.id) ?? null;
    const clientInvoices = invoices.filter((i) => i.client_id === client.id);
    const pending_approvals = project
      ? deliverables.filter(
          (d) => d.project_id === project.id && d.status === "pending_review"
        ).length
      : 0;
    const overdue_cents = clientInvoices
      .filter((i) => i.status === "overdue")
      .reduce((sum, i) => sum + i.amount_cents, 0);
    const total_invoiced_cents = clientInvoices.reduce((sum, i) => sum + i.amount_cents, 0);
    const openDueDates = clientInvoices
      .filter((i) => i.status === "sent" || i.status === "overdue")
      .map((i) => i.due_date)
      .sort();

    return {
      ...client,
      project,
      pending_approvals,
      overdue_cents,
      total_invoiced_cents,
      next_due_date: openDueDates[0] ?? null,
    };
  });

  return (
    <AdminOverview
      workspace={workspace}
      initialClients={clients}
      initialDeliverables={deliverables}
      initialInvoices={invoices}
    />
  );
}
