import { AdminShell } from "@/components/admin/admin-shell";
import { InvoicesManager } from "@/components/admin/invoices-manager";
import {
  DEMO_CLIENTS,
  DEMO_INVOICES,
  DEMO_PROJECTS,
  DEMO_WORKSPACE,
} from "@/lib/demo-data";
import type { InvoiceWithRelations } from "@/types/database";

export default function DemoInvoicesPage() {
  const enriched: InvoiceWithRelations[] = DEMO_INVOICES.map((inv) => {
    const client = DEMO_CLIENTS.find((c) => c.id === inv.client_id);
    const project = DEMO_PROJECTS.find((p) => p.id === inv.project_id);
    return {
      ...inv,
      client: client
        ? { id: client.id, name: client.name, email: client.email, company_name: client.company_name }
        : null,
      project: project
        ? { id: project.id, title: project.title, workspace_id: project.workspace_id }
        : null,
    };
  });

  return (
    <AdminShell workspace={DEMO_WORKSPACE} demoMode>
      <InvoicesManager initialInvoices={enriched} demoMode />
    </AdminShell>
  );
}
