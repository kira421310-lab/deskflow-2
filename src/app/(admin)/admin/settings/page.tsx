import { redirect } from "next/navigation";
import { BrandSettings } from "@/components/admin/brand-settings";
import { requireAgencyWorkspace } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { workspace } = await requireAgencyWorkspace();
  if (!workspace) redirect("/login");
  return <BrandSettings initialWorkspace={workspace} />;
}
