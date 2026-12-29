import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/admin";

  // Ensure redirect stays internal (prevent open redirect)
  const safeNext = next.startsWith("/") ? next : "/admin";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // If user landed on default /admin, check if they are strictly a client
      if (safeNext === "/admin") {
        const { data: ws } = await supabase
          .from("workspaces")
          .select("id")
          .eq("owner_id", data.user.id)
          .limit(1)
          .maybeSingle();

        if (!ws) {
          const { data: clientRow } = await supabase
            .from("clients")
            .select("id")
            .or(`user_id.eq.${data.user.id},email.ilike.${data.user.email ?? ""}`)
            .limit(1)
            .maybeSingle();

          if (clientRow) {
            const { data: project } = await supabase
              .from("projects")
              .select("id")
              .eq("client_id", clientRow.id)
              .limit(1)
              .maybeSingle();
            if (project) {
              return NextResponse.redirect(`${getAppUrl()}/portal/${project.id}`);
            }
          }
        }
      }

      return NextResponse.redirect(`${getAppUrl()}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${getAppUrl()}/login?error=auth_callback_failed`);
}
