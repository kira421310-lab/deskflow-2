import { ClientPortal } from "@/components/portal/client-portal";
import {
  DEMO_ACTIVITY_LOGS,
  DEMO_CLIENTS,
  DEMO_DELIVERABLES,
  DEMO_INVOICES,
  DEMO_MILESTONES,
  DEMO_PROJECTS,
  DEMO_WORKSPACE,
} from "@/lib/demo-data";
import type { PortalBundle } from "@/types/database";

export default function DemoPortalPage() {
  const project = DEMO_PROJECTS[0];
  const client = DEMO_CLIENTS[0];

  const bundle: PortalBundle = {
    workspace: DEMO_WORKSPACE,
    client,
    project,
    milestones: DEMO_MILESTONES.filter((m) => m.project_id === project.id),
    deliverables: DEMO_DELIVERABLES.filter((d) => d.project_id === project.id),
    invoices: DEMO_INVOICES.filter((i) => i.project_id === project.id),
    activity_logs: DEMO_ACTIVITY_LOGS.filter((l) => l.project_id === project.id),
  };

  return <ClientPortal bundle={bundle} demoMode />;
}
