import { NextResponse } from "next/server";
import { requireAgencyWorkspace } from "@/lib/auth";

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(request: Request) {
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const projectId = String(formData.get("project_id") || "");
  const title = String(formData.get("title") || "").trim();
  const externalUrl = String(formData.get("external_url") || "").trim();
  const file = formData.get("file");

  if (!projectId || !title) {
    return NextResponse.json(
      { error: "Project and deliverable title are required." },
      { status: 400 }
    );
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id, workspace_id, title")
    .eq("id", projectId)
    .eq("workspace_id", workspace.id)
    .single();

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  // Auto-increment version if deliverable title already exists on this project
  const { data: existing } = await supabase
    .from("deliverables")
    .select("version")
    .eq("project_id", projectId)
    .ilike("title", title)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextVersion = (existing?.version ?? 0) + 1;

  let fileUrl = externalUrl;
  let fileName: string | null = null;
  let fileSize: number | null = null;
  let mimeType: string | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File exceeds 50 MB limit." }, { status: 400 });
    }
    const bucket = process.env.SUPABASE_DELIVERABLES_BUCKET || "deliverables";
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${workspace.id}/${projectId}/${Date.now()}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(objectPath, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    fileUrl = objectPath;
    fileName = file.name;
    fileSize = file.size;
    mimeType = file.type || "application/octet-stream";
  } else if (!externalUrl) {
    return NextResponse.json(
      { error: "Upload a file or provide an external preview URL (e.g. Figma/Loom)." },
      { status: 400 }
    );
  }

  const { data: deliverable, error: insertError } = await supabase
    .from("deliverables")
    .insert({
      project_id: projectId,
      title,
      file_url: fileUrl,
      file_name: fileName,
      file_size: fileSize,
      mime_type: mimeType,
      version: nextVersion,
      status: "pending_review",
    })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // Flag project as Action Needed for the client
  await supabase
    .from("projects")
    .update({ status: "action_needed" })
    .eq("id", projectId)
    .neq("status", "completed");

  await supabase.from("activity_logs").insert({
    project_id: projectId,
    actor_name: workspace.name,
    actor_role: "agency",
    message: `Uploaded "${title}" (v${nextVersion}) for client review`,
  });

  return NextResponse.json({ deliverable }, { status: 201 });
}
