"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Mail, ArrowRight } from "lucide-react";
import { DeskflowLogo } from "@/components/brand/deskflow-logo";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/utils";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get("role") === "client" ? "client" : "agency";
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") ? "Authentication link expired or failed. Please try again." : null
  );
  const [magicSent, setMagicSent] = useState(false);

  const configured = isSupabaseConfigured();

  const handleAgencyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError("Supabase env vars are not configured yet. Try Live Demo below or check README.md.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        setError(authError.message);
        return;
      }
      router.push(nextPath.startsWith("/") ? nextPath : "/admin");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: clientEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send magic link.");
        return;
      }
      setMagicSent(true);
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
          <CardTitle className="text-lg">Sign in to Deskflow</CardTitle>
          <CardDescription>
            Agency workspace or passwordless client portal access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={defaultRole}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="agency">Agency Admin</TabsTrigger>
              <TabsTrigger value="client">Client Portal</TabsTrigger>
            </TabsList>

            <TabsContent value="agency" className="space-y-4">
              <OAuthButtons
                nextPath={nextPath}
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

              <form onSubmit={handleAgencyLogin} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="admin-email">Email</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    placeholder="you@agency.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="admin-pass">Password</Label>
                  <Input
                    id="admin-pass"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </form>

              <p className="text-center text-xs text-zinc-500">
                New agency?{" "}
                <Link href="/signup" className="font-medium text-zinc-900 dark:text-zinc-100 underline underline-offset-2">
                  Create a workspace
                </Link>
              </p>
            </TabsContent>

            <TabsContent value="client" className="space-y-4">
              {magicSent ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30 p-4 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500" />
                  <p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    Check your inbox
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    We sent a one-click sign-in link to <strong>{clientEmail}</strong> if a client portal is linked to it.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleMagicLink} className="space-y-3">
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    No password needed. Enter the email your agency invited and we&apos;ll send a secure one-click Magic Link.
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="client-email">Your email</Label>
                    <Input
                      id="client-email"
                      type="email"
                      placeholder="elena@company.com"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      required
                    />
                  </div>
                  {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
                  <Button type="submit" className="w-full" disabled={loading}>
                    <Mail className="h-4 w-4" />
                    {loading ? "Sending link..." : "Send Magic Link"}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Link
        href="/demo/admin"
        className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
      >
        Skip setup and explore Live Demo <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-50 dark:bg-zinc-950" />}>
      <LoginFormInner />
    </Suspense>
  );
}
