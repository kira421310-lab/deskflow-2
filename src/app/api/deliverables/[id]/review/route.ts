import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deliverableReviewSchema } from "@/lib/validation";
import { isResendConfigured, sendDeliverableReviewNotification } from "@/lib/resend";
import { getAppUrl } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: deliverableId } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = deliverableReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review payload." },
      { status: 400 }
    );
  }

  // RLS ensures clients can only fetch and update deliverables on their own project
  const { data: deliverable, error: fetchError } = await supabase
    .from("deliverables")
    .select("*")
    .eq("id", deliverableId)
    .single();

  if (fetchError || !deliverable) {
    return NextResponse.json({ error: "Deliverable not found or forbidden." }, { status: 404 });
  }

  const { data: updated, error: updateError } = await supabase
    .from("deliverables")
    .update({
      status: parsed.data.status,
      feedback_note: parsed.data.feedback_note || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", deliverableId)
    .select("*")
    .single();

  if (updateError || !updated) {
    return NextResponse.json({ error: updateError?.message || "Update failed." }, { status: 403 });
  }

  // Look up actor name & project details
  const { data: project } = await supabase
    .from("projects")
    .select("id, title, workspace_id, client_id")
    .eq("id", deliverable.project_id)
    .single();

  const { data: client } = project
    ? await supabase.from("clients").select("name, email").eq("id", project.client_id).single()
    : { data: null };

  const actorName = client?.name || user.email || "Client";
  const message =
    parsed.data.status === "approved"
      ? `Approved "${deliverable.title}" (v${deliverable.version})${
          parsed.data.feedback_note ? ` — "${parsed.data.feedback_note}"` : ""
        }`
      : `Requested revision on "${deliverable.title}" (v${deliverable.version}): "${parsed.data.feedback_note}"`;

  await supabase.from("activity_logs").insert({
    project_id: deliverable.project_id,
    actor_name: actorName,
    actor_role: "client",
    message,
  });

  // Notify agency owner via Resend
  if (project && isResendConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { data: ws } = await admin
        .from("workspaces")
        .select("owner_id, name, brand_color")
        .eq("id", project.workspace_id)
        .single();

      if (ws?.owner_id) {
        const { data: ownerUser } = await admin.auth.admin.getUserById(ws.owner_id);
        const ownerEmail = ownerUser?.user?.email;
        if (ownerEmail) {
          await sendDeliverableReviewNotification({
            to: ownerEmail,
            workspaceName: ws.name,
            brandColor: ws.brand_color,
            clientName: actorName,
            projectTitle: project.title,
            deliverableTitle: deliverable.title,
            version: deliverable.version,
            status: parsed.data.status,
            feedbackNote: parsed.data.feedback_note,
            adminUrl: `${getAppUrl()}/admin/clients/${project.client_id}`,
          });
        }
      }
    } catch {
      // Do not fail client approval if notification email temporarily fails
    }
  }

  return NextResponse.json({ deliverable: updated });
}
