import { NextResponse } from "next/server";
import { requireAgencyWorkspace } from "@/lib/auth";
import { milestoneCreateSchema, milestonePatchSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = milestoneCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Milestone title is required." }, { status: 400 });
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("workspace_id", workspace.id)
    .single();

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const { count } = await supabase
    .from("milestones")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId);

  const { data: milestone, error } = await supabase
    .from("milestones")
    .insert({
      project_id: projectId,
      title: parsed.data.title,
      is_completed: false,
      sort_order: (count ?? 0) + 1,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: refreshedProject } = await supabase
    .from("projects")
    .select("progress_pct, status")
    .eq("id", projectId)
    .single();

  return NextResponse.json({ milestone, project: refreshedProject }, { status: 201 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = milestonePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid milestone update." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.is_completed !== undefined) updates.is_completed = parsed.data.is_completed;
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;

  const { data: milestone, error } = await supabase
    .from("milestones")
    .update(updates)
    .eq("id", parsed.data.id)
    .eq("project_id", projectId)
    .select("*")
    .single();

  if (error || !milestone) {
    return NextResponse.json({ error: error?.message || "Milestone not found." }, { status: 404 });
  }

  if (parsed.data.is_completed !== undefined) {
    await supabase.from("activity_logs").insert({
      project_id: projectId,
      actor_name: workspace.name,
      actor_role: "agency",
      message: `${parsed.data.is_completed ? "Completed" : "Reopened"} milestone "${milestone.title}"`,
    });
  }

  const { data: refreshedProject } = await supabase
    .from("projects")
    .select("progress_pct, status")
    .eq("id", projectId)
    .single();

  return NextResponse.json({ milestone, project: refreshedProject });
}
