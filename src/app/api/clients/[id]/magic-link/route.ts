import { NextResponse } from "next/server";
import { requireAgencyWorkspace } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isResendConfigured, sendMagicLinkEmail } from "@/lib/resend";
import { getAppUrl, getPortalUrl } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: clientId } = await context.params;
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const sendEmail = Boolean(body?.send_email);

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .eq("workspace_id", workspace.id)
    .single();

  if (clientError || !client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id, title")
    .eq("client_id", client.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const targetPath = project ? `/portal/${project.id}` : "/login?role=client";
  const portalUrl = project
    ? getPortalUrl(project.id, workspace.custom_subdomain)
    : `${getAppUrl()}/login?role=client`;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        magic_link_url: portalUrl,
        email_sent: false,
        note: "Set SUPABASE_SERVICE_ROLE_KEY to mint one-click Supabase magic links.",
      },
      { status: 200 }
    );
  }

  const admin = createAdminClient();
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: client.email,
    options: {
      redirectTo: `${getAppUrl()}/auth/callback?next=${encodeURIComponent(targetPath)}`,
    },
  });

  if (linkError || !linkData?.properties?.action_link) {
    return NextResponse.json(
      { error: linkError?.message || "Failed to generate magic link." },
      { status: 500 }
    );
  }

  const magicLinkUrl = linkData.properties.action_link;
  let emailSent = false;

  if (sendEmail && isResendConfigured()) {
    await sendMagicLinkEmail({
      to: client.email,
      clientName: client.name,
      workspaceName: workspace.name,
      brandColor: workspace.brand_color,
      projectTitle: project?.title || `${workspace.name} Portal`,
      magicLinkUrl,
    });
    emailSent = true;

    if (project) {
      await supabase.from("activity_logs").insert({
        project_id: project.id,
        actor_name: workspace.name,
        actor_role: "agency",
        message: `Sent a magic login link to ${client.email}`,
      });
    }
  }

  return NextResponse.json({
    magic_link_url: magicLinkUrl,
    portal_url: portalUrl,
    email_sent: emailSent,
  });
}
