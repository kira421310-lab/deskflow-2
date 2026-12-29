import { NextResponse } from "next/server";
import { requireAgencyWorkspace } from "@/lib/auth";
import { workspacePatchSchema } from "@/lib/validation";

export async function GET() {
  const { user, workspace } = await requireAgencyWorkspace();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }
  return NextResponse.json({ workspace });
}

export async function PATCH(request: Request) {
  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = workspacePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workspace settings", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updates: Record<string, string | null> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.brand_color !== undefined) updates.brand_color = parsed.data.brand_color;
  if (parsed.data.logo_url !== undefined) updates.logo_url = parsed.data.logo_url;
  if (parsed.data.custom_subdomain !== undefined) {
    updates.custom_subdomain = parsed.data.custom_subdomain === "" ? null : parsed.data.custom_subdomain;
  }

  const { data, error } = await supabase
    .from("workspaces")
    .update(updates)
    .eq("id", workspace.id)
    .select("*")
    .single();

  if (error) {
    const isUnique = error.code === "23505";
    return NextResponse.json(
      { error: isUnique ? "That subdomain is already taken." : error.message },
      { status: isUnique ? 409 : 500 }
    );
  }

  return NextResponse.json({ workspace: data });
}
