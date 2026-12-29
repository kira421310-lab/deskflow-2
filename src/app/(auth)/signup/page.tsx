"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { DeskflowLogo } from "@/components/brand/deskflow-logo";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/utils";

export default function SignupPage() {
  const router = useRouter();
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured()) {
      setError("Supabase env vars are not configured yet. Follow README.md or try /demo/admin.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signupError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/admin`,
          data: { workspace_name: workspaceName.trim() || "My Studio" },
        },
      });

      if (signupError) {
        setError(signupError.message);
        return;
      }

      if (data.session) {
        router.push("/admin");
        router.refresh();
      } else {
        setNeedsConfirm(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50/70 dark:bg-zinc-950 px-4 py-12">
      <Link href="/" className="mb-6">
        <DeskflowLogo name="Deskflow" brandColor="#18181b" />
      </Link>

      <Card className="w-full max-w-sm">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-lg">Create your workspace</CardTitle>
          <CardDescription>
            Launch your first white-label client portal in under 90 seconds.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {needsConfirm ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30 p-4 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500" />
              <p className="text-sm font-medium">Confirm your email</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                We sent a confirmation link to <strong>{email}</strong>. Click it to enter your Deskflow dashboard.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <OAuthButtons
                nextPath="/admin"
                onError={(msg) => setError(msg || null)}
              />

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase">
                  <span className="bg-white dark:bg-zinc-900 px-2 text-zinc-400">or</span>
                </div>
              </div>

              <form onSubmit={handleSignup} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="ws-name">Agency / studio name</Label>
                <Input
                  id="ws-name"
                  placeholder="Northstar Studio"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Work email</Label>
                <Input
                  id="signup-email"
                  type="email"
                  placeholder="you@agency.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-pass">Password</Label>
                <Input
                  id="signup-pass"
                  type="password"
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Creating workspace..." : "Create Workspace"}
              </Button>
              <p className="text-center text-xs text-zinc-500">
                Already have an account?{" "}
                <Link href="/login" className="font-medium text-zinc-900 dark:text-zinc-100 underline underline-offset-2">
                  Sign in
                </Link>
              </p>
            </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
