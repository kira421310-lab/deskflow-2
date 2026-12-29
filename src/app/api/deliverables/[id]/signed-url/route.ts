import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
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

  // RLS enforces that only the workspace owner or assigned client can read this row
  const { data: deliverable, error } = await supabase
    .from("deliverables")
    .select("id, file_url, file_name")
    .eq("id", deliverableId)
    .single();

  if (error || !deliverable) {
    return NextResponse.json({ error: "Deliverable not found or forbidden." }, { status: 404 });
  }

  // If external preview URL (Figma, Loom, Drive), redirect/return directly
  if (/^https?:\/\//i.test(deliverable.file_url)) {
    return NextResponse.json({ url: deliverable.file_url, external: true });
  }

  const bucket = process.env.SUPABASE_DELIVERABLES_BUCKET || "deliverables";
  const urlObj = new URL(request.url);
  const download = urlObj.searchParams.get("download") === "1";

  const signer = process.env.SUPABASE_SERVICE_ROLE_KEY ? createAdminClient() : supabase;
  const { data: signed, error: signError } = await signer.storage
    .from(bucket)
    .createSignedUrl(deliverable.file_url, 60 * 15, {
      download: download ? deliverable.file_name || true : false,
    });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signError?.message || "Could not create signed URL." },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: signed.signedUrl, expires_in: 900, external: false });
}
