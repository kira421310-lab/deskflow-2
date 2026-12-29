import crypto from "crypto";
import { getAppUrl } from "@/lib/utils";

/**
 * Paddle Billing v2 REST helper (no heavy SDK required).
 * Supports both Sandbox (`sandbox`) and Production (`production`) environments.
 */
export function getPaddleEnvironment(): "sandbox" | "production" {
  return process.env.PADDLE_ENVIRONMENT === "production" ? "production" : "sandbox";
}

function getPaddleBaseUrl() {
  return getPaddleEnvironment() === "production"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";
}

export function isPaddleConfigured() {
  return Boolean(
    process.env.PADDLE_API_KEY && !process.env.PADDLE_API_KEY.includes("YOUR_")
  );
}

async function paddleRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey) {
    throw new Error("Missing PADDLE_API_KEY environment variable.");
  }

  const response = await fetch(`${getPaddleBaseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      payload?.error?.detail || payload?.error?.code || `Paddle API error (${response.status})`;
    throw new Error(detail);
  }

  return payload.data as T;
}

/**
 * Verifies Paddle Billing v2 `Paddle-Signature` header (`ts=...;h1=...`)
 * using HMAC-SHA256 with constant-time comparison.
 */
export function verifyPaddleWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  maxAgeSeconds = 300
): boolean {
  if (!signatureHeader || !webhookSecret) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(";").map((segment) => {
      const idx = segment.indexOf("=");
      if (idx === -1) return [segment.trim(), ""];
      return [segment.slice(0, idx).trim(), segment.slice(idx + 1).trim()];
    })
  );

  const ts = parts.ts;
  const h1 = parts.h1;
  if (!ts || !h1) return false;

  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum)) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum);
  if (ageSeconds > maxAgeSeconds) return false;

  const signedPayload = `${ts}:${rawBody}`;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(signedPayload, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const receivedBuf = Buffer.from(h1, "hex");
  if (expectedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

interface PaddleTransactionResponse {
  id: string;
  status: string;
  checkout?: {
    url?: string | null;
  } | null;
}

/**
 * Creates a one-time Paddle Billing Transaction for a client invoice using a
 * non-catalog inline price + product so no manual dashboard product setup is needed.
 */
export async function createPaddleInvoiceTransaction(params: {
  invoiceId: string;
  invoiceNumber: string;
  description: string;
  amountCents: number;
  currency: string;
  clientEmail: string;
  projectId: string;
  workspaceName: string;
}): Promise<{ id: string; checkoutUrl: string | null }> {
  const appUrl = getAppUrl();

  const tx = await paddleRequest<PaddleTransactionResponse>("/transactions", {
    method: "POST",
    body: JSON.stringify({
      items: [
        {
          quantity: 1,
          price: {
            description: `${params.invoiceNumber} — ${params.description}`.slice(0, 200),
            unit_price: {
              amount: String(params.amountCents),
              currency_code: params.currency.toUpperCase(),
            },
            tax_mode: "account_setting",
            product: {
              name: `${params.workspaceName} (${params.invoiceNumber})`.slice(0, 120),
              tax_category: "standard",
              description: params.description.slice(0, 500),
            },
          },
        },
      ],
      custom_data: {
        deskflow_type: "client_invoice",
        deskflow_invoice_id: params.invoiceId,
        deskflow_project_id: params.projectId,
        deskflow_invoice_number: params.invoiceNumber,
        client_email: params.clientEmail,
      },
      checkout: {
        url: `${appUrl}/portal/${params.projectId}?payment=success&invoice=${encodeURIComponent(
          params.invoiceNumber
        )}`,
      },
    }),
  });

  return {
    id: tx.id,
    checkoutUrl: tx.checkout?.url ?? null,
  };
}

/**
 * Creates a Paddle Billing Transaction for Deskflow's own SaaS plan upgrade
 * (`Solo` or `Agency`).
 */
export async function createPaddleSubscriptionTransaction(params: {
  workspaceId: string;
  ownerEmail: string;
  paddleCustomerId?: string | null;
  priceId: string;
  planTier: "solo" | "agency";
}): Promise<{ id: string; checkoutUrl: string | null }> {
  const appUrl = getAppUrl();

  const body: Record<string, unknown> = {
    items: [{ price_id: params.priceId, quantity: 1 }],
    custom_data: {
      deskflow_type: "saas_subscription",
      deskflow_workspace_id: params.workspaceId,
      deskflow_plan_tier: params.planTier,
      owner_email: params.ownerEmail,
    },
    checkout: {
      url: `${appUrl}/admin/settings?billing=success`,
    },
  };

  if (params.paddleCustomerId) {
    body.customer_id = params.paddleCustomerId;
  }

  const tx = await paddleRequest<PaddleTransactionResponse>("/transactions", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return {
    id: tx.id,
    checkoutUrl: tx.checkout?.url ?? null,
  };
}

/**
 * Creates an authenticated Paddle Customer Portal session so agencies can
 * manage cards, invoices, and subscription cancellation.
 */
export async function createPaddlePortalSession(params: {
  customerId: string;
  subscriptionIds?: string[];
}): Promise<string | null> {
  const data = await paddleRequest<{
    urls?: {
      general?: { overview?: string };
    };
  }>(`/customers/${params.customerId}/portal-sessions`, {
    method: "POST",
    body: JSON.stringify({
      subscription_ids: params.subscriptionIds ?? [],
    }),
  });

  return data.urls?.general?.overview ?? null;
}
