import { NextResponse } from "next/server";
import { requireAgencyWorkspace } from "@/lib/auth";
import { createClientSchema } from "@/lib/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { isResendConfigured, sendMagicLinkEmail } from "@/lib/resend";
import { getAppUrl, getPortalUrl } from "@/lib/utils";

export async function GET() {
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [clientsRes, projectsRes, deliverablesRes, invoicesRes] = await Promise.all([
    supabase.from("clients").select("*").eq("workspace_id", workspace.id).order("created_at", { ascending: false }),
    supabase.from("projects").select("*").eq("workspace_id", workspace.id),
    supabase.from("deliverables").select("id, project_id, status"),
    supabase.from("invoices").select("id, project_id, client_id, amount_cents, status, due_date"),
  ]);

  if (clientsRes.error) {
    return NextResponse.json({ error: clientsRes.error.message }, { status: 500 });
  }

  const projectsByClient = new Map((projectsRes.data ?? []).map((p) => [p.client_id, p]));
  const deliverables = deliverablesRes.data ?? [];
  const invoices = invoicesRes.data ?? [];

  const enriched = (clientsRes.data ?? []).map((client) => {
    const project = projectsByClient.get(client.id) ?? null;
    const pending_approvals = project
      ? deliverables.filter((d) => d.project_id === project.id && d.status === "pending_review").length
      : 0;
    const clientInvoices = invoices.filter((i) => i.client_id === client.id);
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

  return NextResponse.json({ clients: enriched, workspace });
}

export async function POST(request: Request) {
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, email, company_name, project_title, initial_milestones, send_magic_link } =
    parsed.data;

  // 1. Create client
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .insert({
      workspace_id: workspace.id,
      name,
      email,
      company_name,
    })
    .select("*")
    .single();

  if (clientError || !client) {
    const isDuplicate = clientError?.code === "23505";
    return NextResponse.json(
      { error: isDuplicate ? "A client with this email already exists in your workspace." : clientError?.message || "Failed to create client." },
      { status: isDuplicate ? 409 : 500 }
    );
  }

  // 2. Auto-create first project for <90s portal onboarding
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspace.id,
      client_id: client.id,
      title: project_title,
      status: "on_track",
      progress_pct: 0,
    })
    .select("*")
    .single();

  if (projectError || !project) {
    return NextResponse.json({ error: projectError?.message || "Failed to create project." }, { status: 500 });
  }

  // 3. Seed starter milestones
  const milestones =
    initial_milestones && initial_milestones.length > 0
      ? initial_milestones
      : ["Kickoff & Discovery", "First Draft Review", "Final Delivery & Handoff"];

  await supabase.from("milestones").insert(
    milestones.map((title, idx) => ({
      project_id: project.id,
      title,
      is_completed: false,
      sort_order: idx + 1,
    }))
  );

  // 4. Activity log entry
  await supabase.from("activity_logs").insert({
    project_id: project.id,
    actor_name: workspace.name,
    actor_role: "agency",
    message: `Created client portal for ${name} (${project_title})`,
  });

  // 5. Optional immediate Magic Link dispatch via Resend
  let magicLinkUrl = getPortalUrl(project.id, workspace.custom_subdomain);
  let emailSent = false;

  if (send_magic_link && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { data: linkData } = await admin.auth.admin.generateLink({
        type: "magiclink",
        email,
        options: {
          redirectTo: `${getAppUrl()}/auth/callback?next=/portal/${project.id}`,
        },
      });
      if (linkData?.properties?.action_link) {
        magicLinkUrl = linkData.properties.action_link;
        if (isResendConfigured()) {
          await sendMagicLinkEmail({
            to: email,
            clientName: name,
            workspaceName: workspace.name,
            brandColor: workspace.brand_color,
            projectTitle: project_title,
            magicLinkUrl,
          });
          emailSent = true;
        }
      }
    } catch {
      // Non-fatal: client portal is already created and can be shared manually
    }
  }

  return NextResponse.json(
    {
      client,
      project,
      portal_url: getPortalUrl(project.id, workspace.custom_subdomain),
      magic_link_sent: emailSent,
    },
    { status: 201 }
  );
}
