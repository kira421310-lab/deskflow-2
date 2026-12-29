import { AdminShell } from "@/components/admin/admin-shell";
import { AdminOverview } from "@/components/admin/admin-overview";
import {
  DEMO_CLIENTS,
  DEMO_DELIVERABLES,
  DEMO_INVOICES,
  DEMO_PROJECTS,
  DEMO_WORKSPACE,
} from "@/lib/demo-data";
import type { ClientWithProject } from "@/types/database";

export default function DemoAdminPage() {
  const clients: ClientWithProject[] = DEMO_CLIENTS.map((client) => {
    const project = DEMO_PROJECTS.find((p) => p.client_id === client.id) ?? null;
    const invs = DEMO_INVOICES.filter((i) => i.client_id === client.id);
    return {
      ...client,
      project,
      pending_approvals: project
        ? DEMO_DELIVERABLES.filter(
            (d) => d.project_id === project.id && d.status === "pending_review"
          ).length
        : 0,
      overdue_cents: invs
        .filter((i) => i.status === "overdue")
        .reduce((s, i) => s + i.amount_cents, 0),
      total_invoiced_cents: invs.reduce((s, i) => s + i.amount_cents, 0),
      next_due_date:
        invs
          .filter((i) => i.status === "sent" || i.status === "overdue")
          .map((i) => i.due_date)
          .sort()[0] ?? null,
    };
  });

  return (
    <AdminShell workspace={DEMO_WORKSPACE} demoMode>
      <AdminOverview
        workspace={DEMO_WORKSPACE}
        initialClients={clients}
        initialDeliverables={DEMO_DELIVERABLES}
        initialInvoices={DEMO_INVOICES}
        demoMode
      />
    </AdminShell>
  );
}
