import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAgencyWorkspace } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/demo/admin");
  }

  const { supabase, user, workspace } = await requireAgencyWorkspace();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!workspace) {
    // User is a client, not an agency admin — redirect strictly to their own portal
    const { data: client } = await supabase
      .from("clients")
      .select("id")
      .or(`user_id.eq.${user.id},email.ilike.${user.email ?? ""}`)
      .limit(1)
      .maybeSingle();

    if (client) {
      const { data: project } = await supabase
        .from("projects")
        .select("id")
        .eq("client_id", client.id)
        .limit(1)
        .maybeSingle();
      if (project) redirect(`/portal/${project.id}`);
    }

    redirect("/login?role=client");
  }

  return (
    <AdminShell workspace={workspace} userEmail={user.email}>
      {children}
    </AdminShell>
  );
}
