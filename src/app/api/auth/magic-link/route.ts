import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { magicLinkRequestSchema } from "@/lib/validation";
import { isResendConfigured, sendMagicLinkEmail } from "@/lib/resend";
import { getAppUrl } from "@/lib/utils";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = magicLinkRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const email = parsed.data.email;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Auth service is not configured yet. Set Supabase environment variables." },
      { status: 503 }
    );
  }

  const admin = createAdminClient();

  // Look up client record (never leak whether an email exists to unauthenticated attackers)
  const { data: client } = await admin
    .from("clients")
    .select("id, name, email, workspace_id, workspace:workspaces(name, brand_color)")
    .ilike("email", email)
    .limit(1)
    .maybeSingle();

  if (client) {
    const { data: project } = await admin
      .from("projects")
      .select("id, title")
      .eq("client_id", client.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    const nextPath = project ? `/portal/${project.id}` : "/login?role=client";
    const { data: linkData } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: client.email,
      options: {
        redirectTo: `${getAppUrl()}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });

    const workspace = Array.isArray(client.workspace) ? client.workspace[0] : client.workspace;
    if (linkData?.properties?.action_link && isResendConfigured()) {
      await sendMagicLinkEmail({
        to: client.email,
        clientName: client.name,
        workspaceName: workspace?.name || "Deskflow",
        brandColor: workspace?.brand_color || "#18181b",
        projectTitle: project?.title || "Client Portal",
        magicLinkUrl: linkData.properties.action_link,
      });
    }
  }

  return NextResponse.json({
    ok: true,
    message: "If a client portal exists for that email, a magic sign-in link is on its way.",
  });
}
