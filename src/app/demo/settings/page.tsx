import { AdminShell } from "@/components/admin/admin-shell";
import { BrandSettings } from "@/components/admin/brand-settings";
import { DEMO_WORKSPACE } from "@/lib/demo-data";

export default function DemoSettingsPage() {
  return (
    <AdminShell workspace={DEMO_WORKSPACE} demoMode>
      <BrandSettings initialWorkspace={DEMO_WORKSPACE} demoMode />
    </AdminShell>
  );
}
