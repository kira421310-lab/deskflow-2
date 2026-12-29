import { notFound, redirect } from "next/navigation";
import { ClientPortal } from "@/components/portal/client-portal";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type { PortalBundle } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ClientPortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/demo/portal");
  }

  const { projectId } = await params;
  const { payment } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?role=client&next=${encodeURIComponent(`/portal/${projectId}`)}`);
  }

  // Strict RLS guarantees a client can ONLY read their own project and never another client's
  const { data: project, error: projError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  if (projError || !project) {
    notFound();
  }

  const [wsRes, clientRes, milestonesRes, deliverablesRes, invoicesRes, logsRes] =
    await Promise.all([
      supabase
        .from("workspaces")
        .select("id, name, logo_url, brand_color, custom_subdomain")
        .eq("id", project.workspace_id)
        .single(),
      supabase
        .from("clients")
        .select("id, name, email, company_name")
        .eq("id", project.client_id)
        .single(),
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
        .neq("status", "draft")
        .order("due_date", { ascending: true }),
      supabase
        .from("activity_logs")
        .select("*")
        .eq("project_id", project.id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

  if (!wsRes.data || !clientRes.data) {
    notFound();
  }

  const bundle: PortalBundle = {
    workspace: wsRes.data,
    client: clientRes.data,
    project,
    milestones: milestonesRes.data ?? [],
    deliverables: deliverablesRes.data ?? [],
    invoices: invoicesRes.data ?? [],
    activity_logs: logsRes.data ?? [],
  };

  return (
    <ClientPortal
      bundle={bundle}
      paymentBanner={
        payment === "success" ? "success" : payment === "cancelled" ? "cancelled" : null
      }
    />
  );
}
