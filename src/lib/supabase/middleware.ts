import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Allow landing page and /demo routes to work without Supabase env configured yet
  if (!url || !anonKey || url.includes("YOUR_PROJECT_REF")) {
    return supabaseResponse;
  }

  // Skip token refresh on Next.js <Link> prefetch requests to prevent concurrent
  // single-use refresh token races (AuthApiError: refresh_token_already_used).
  if (
    request.headers.get("next-router-prefetch") !== null ||
    request.headers.get("purpose") === "prefetch"
  ) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Forward custom agency subdomain header for white-label branding if applicable
  const host = request.headers.get("host") || "";
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";
  if (
    host &&
    !host.startsWith("localhost") &&
    !host.startsWith("127.0.0.1") &&
    host.endsWith(`.${rootDomain}`)
  ) {
    const subdomain = host.replace(`.${rootDomain}`, "").split(":")[0];
    if (subdomain && subdomain !== "www" && subdomain !== "app") {
      supabaseResponse.headers.set("x-deskflow-subdomain", subdomain);
    }
  }

  // Protect /admin and /portal routes when unauthenticated
  if (!user && (pathname.startsWith("/admin") || pathname.startsWith("/portal"))) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("next", pathname);
    if (pathname.startsWith("/portal")) {
      redirectUrl.searchParams.set("role", "client");
    }
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
