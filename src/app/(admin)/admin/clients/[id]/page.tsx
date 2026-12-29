import { notFound, redirect } from "next/navigation";
import { ClientDetail } from "@/components/admin/client-detail";
import { requireAgencyWorkspace } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: clientId } = await params;
  const { supabase, workspace } = await requireAgencyWorkspace();
  if (!workspace) redirect("/login");

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .eq("workspace_id", workspace.id)
    .single();

  if (!client) notFound();

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("client_id", client.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!project) notFound();

  const [milestonesRes, deliverablesRes, invoicesRes, logsRes] = await Promise.all([
    supabase
      .from("milestones")
      .select("*")
      .eq("project_id", project.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("deliverables")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return (
    <ClientDetail
      workspace={workspace}
      client={client}
      project={project}
      initialMilestones={milestonesRes.data ?? []}
      deliverables={deliverablesRes.data ?? []}
      invoices={invoicesRes.data ?? []}
      activityLogs={logsRes.data ?? []}
    />
  );
}
