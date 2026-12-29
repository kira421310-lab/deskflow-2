"use client";

import { useState } from "react";
import { Check, Upload, Globe, CreditCard, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { DeskflowLogo } from "@/components/brand/deskflow-logo";
import { cn, getContrastTextColor } from "@/lib/utils";
import type { Workspace } from "@/types/database";

const BRAND_PRESETS = [
  "#18181b",
  "#2563eb",
  "#4f46e5",
  "#059669",
  "#d97706",
  "#e11d48",
];

interface BrandSettingsProps {
  initialWorkspace: Workspace;
  demoMode?: boolean;
}

export function BrandSettings({ initialWorkspace, demoMode = false }: BrandSettingsProps) {
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const [name, setName] = useState(initialWorkspace.name);
  const [brandColor, setBrandColor] = useState(initialWorkspace.brand_color || "#18181b");
  const [subdomain, setSubdomain] = useState(initialWorkspace.custom_subdomain || "");
  const [logoUrl, setLogoUrl] = useState<string | null>(initialWorkspace.logo_url);

  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogoUpload = async (file: File) => {
    setErrorMessage(null);
    if (demoMode) {
      const preview = URL.createObjectURL(file);
      setLogoUrl(preview);
      setStatusMessage("Logo updated in live preview.");
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/workspaces/logo", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to upload logo.");
        return;
      }
      setLogoUrl(data.logo_url);
      setWorkspace(data.workspace);
      setStatusMessage("Logo uploaded and applied to client portals.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      if (demoMode) {
        setWorkspace({
          ...workspace,
          name,
          brand_color: brandColor,
          custom_subdomain: subdomain || null,
          logo_url: logoUrl,
        });
        setStatusMessage("Brand settings updated in demo preview.");
        return;
      }

      const res = await fetch("/api/workspaces", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          brand_color: brandColor,
          custom_subdomain: subdomain.trim() || null,
          logo_url: logoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Could not save workspace settings.");
        return;
      }
      setWorkspace(data.workspace);
      setStatusMessage("Saved! Client portals reflect your new branding immediately.");
    } finally {
      setSaving(false);
    }
  };

  const handleBilling = async (action: "checkout" | "portal", plan?: "solo" | "agency") => {
    if (demoMode) {
      setStatusMessage("Connect Paddle keys in .env.local to launch real subscription billing.");
      return;
    }
    const res = await fetch("/api/paddle/billing-portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, plan }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || "Unable to open Paddle billing.");
      return;
    }
    if (data.url) window.location.href = data.url;
  };

  const contrastText = getContrastTextColor(brandColor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Brand & Billing
        </h1>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          White-label your client portals so every link feels like your agency&apos;s own product.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>White-Label Workspace Settings</CardTitle>
              <CardDescription>
                Applied across Client Portals, magic-link emails, and Auto-Chase reminders.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-5">
                {/* Logo Upload */}
                <div className="space-y-2">
                  <Label>Agency Logo</Label>
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 overflow-hidden">
                      {logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoUrl}
                          alt="Agency logo"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span
                          className="h-6 w-6 rounded-md"
                          style={{ backgroundColor: brandColor }}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor="logo-upload"
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingLogo ? "Uploading..." : "Upload logo"}
                      </Label>
                      <input
                        id="logo-upload"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleLogoUpload(file);
                        }}
                      />
                      {logoUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 text-xs text-zinc-500"
                          onClick={() => setLogoUrl(null)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Workspace Name */}
                <div className="space-y-1.5">
                  <Label htmlFor="ws-name">Workspace name</Label>
                  <Input
                    id="ws-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Northstar Studio"
                    required
                  />
                </div>

                {/* Brand Color */}
                <div className="space-y-2">
                  <Label htmlFor="ws-color">Primary accent color</Label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="color"
                      aria-label="Color picker"
                      value={/^#[0-9A-Fa-f]{6}$/.test(brandColor) ? brandColor : "#18181b"}
                      onChange={(e) => setBrandColor(e.target.value)}
                      className="h-9 w-11 cursor-pointer rounded-md border border-zinc-200 dark:border-zinc-800 bg-transparent p-0.5"
                    />
                    <Input
                      id="ws-color"
                      value={brandColor}
                      onChange={(e) => setBrandColor(e.target.value)}
                      className="w-28 font-mono text-xs"
                      maxLength={7}
                    />
                    <div className="flex items-center gap-1.5">
                      {BRAND_PRESETS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setBrandColor(hex)}
                          className={cn(
                            "h-6 w-6 rounded-full border transition-transform hover:scale-105",
                            brandColor.toLowerCase() === hex
                              ? "ring-2 ring-offset-2 ring-zinc-400 dark:ring-offset-zinc-950"
                              : "border-zinc-200 dark:border-zinc-700"
                          )}
                          style={{ backgroundColor: hex }}
                          aria-label={`Preset color ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Custom Subdomain */}
                <div className="space-y-1.5">
                  <Label htmlFor="ws-subdomain">Custom subdomain</Label>
                  <div className="flex items-center">
                    <div className="relative flex-1">
                      <Globe className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                      <Input
                        id="ws-subdomain"
                        value={subdomain}
                        onChange={(e) =>
                          setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                        }
                        placeholder="northstar"
                        className="rounded-r-none pl-9 font-mono text-xs"
                      />
                    </div>
                    <span className="inline-flex h-9 items-center rounded-r-md border border-l-0 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 text-xs text-zinc-500 font-mono">
                      .deskflow.app
                    </span>
                  </div>
                </div>

                {errorMessage && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{errorMessage}</p>
                )}
                {statusMessage && (
                  <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    {statusMessage}
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Branding"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* SaaS Subscription Card */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-zinc-500" />
                  Deskflow Plan &amp; Paddle Billing
                </CardTitle>
                <CardDescription>
                  Manage your agency subscription via Paddle (global taxes handled automatically).
                </CardDescription>
              </div>
              <Badge variant={workspace.plan_tier === "agency" ? "success" : "default"} className="capitalize">
                {workspace.plan_tier}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Solo</p>
                    <span className="text-sm font-semibold tabular-nums">$19/mo</span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    Up to 5 active client portals, white-label branding & Auto-Chase.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => handleBilling("checkout", "solo")}
                    disabled={workspace.plan_tier === "solo"}
                  >
                    {workspace.plan_tier === "solo" ? "Current Plan" : "Choose Solo"}
                  </Button>
                </div>
                <div className="rounded-lg border border-zinc-900/15 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-900 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold flex items-center gap-1">
                      Agency <Sparkles className="h-3 w-3 text-amber-500" />
                    </p>
                    <span className="text-sm font-semibold tabular-nums">$49/mo</span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    Unlimited portals, custom subdomain &amp; priority support.
                  </p>
                  <Button
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => handleBilling("checkout", "agency")}
                    disabled={workspace.plan_tier === "agency"}
                  >
                    {workspace.plan_tier === "agency" ? "Current Plan" : "Upgrade to Agency"}
                  </Button>
                </div>
              </div>
              {workspace.paddle_customer_id && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBilling("portal")}
                >
                  Open Paddle Customer Portal
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live White-Label Preview Column */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Live Client Portal Preview
            </p>
            <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-card">
              {/* Mock browser chrome */}
              <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2">
                <div className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                </div>
                <div className="flex-1 truncate rounded bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 px-2 py-0.5 text-[10px] font-mono text-zinc-500">
                  {subdomain ? `${subdomain}.deskflow.app` : "app.deskflow.app"}/portal
                </div>
              </div>

              {/* Preview header */}
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 px-4 py-3">
                <DeskflowLogo name={name || "Your Studio"} logoUrl={logoUrl} brandColor={brandColor} />
                <Badge variant="success">On Track</Badge>
              </div>

              {/* Preview body */}
              <div className="p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium">Brand & Web Relaunch</span>
                    <span className="text-zinc-500 tabular-nums">67%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full w-2/3 transition-colors"
                      style={{ backgroundColor: brandColor }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">Homepage Wireframes</span>
                    <Badge>v2</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="flex-1 rounded-md py-1.5 text-center text-[11px] font-medium transition-colors"
                      style={{ backgroundColor: brandColor, color: contrastText }}
                    >
                      Approve
                    </div>
                    <div className="flex-1 rounded-md border border-zinc-200 dark:border-zinc-700 py-1.5 text-center text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      Request Revision
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
                  <div>
                    <p className="text-xs font-medium">INV-1048</p>
                    <p className="text-[11px] text-zinc-500">$3,200 · Due soon</p>
                  </div>
                  <span
                    className="rounded-md px-3 py-1 text-[11px] font-medium"
                    style={{ backgroundColor: brandColor, color: contrastText }}
                  >
                    Pay Now
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
