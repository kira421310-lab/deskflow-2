import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAgencyWorkspace } from "@/lib/auth";
import {
  createPaddlePortalSession,
  createPaddleSubscriptionTransaction,
  isPaddleConfigured,
} from "@/lib/paddle";

const billingSchema = z.object({
  action: z.enum(["checkout", "portal"]),
  plan: z.enum(["solo", "agency"]).optional(),
});

export async function POST(request: Request) {
  const { user, workspace } = await requireAgencyWorkspace();
  if (!user || !workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isPaddleConfigured()) {
    return NextResponse.json(
      { error: "Paddle is not configured yet. Add PADDLE_API_KEY to .env.local." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = billingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid billing request." }, { status: 400 });
  }

  if (parsed.data.action === "portal") {
    if (!workspace.paddle_customer_id) {
      return NextResponse.json(
        { error: "No active Paddle customer found for this workspace yet." },
        { status: 400 }
      );
    }
    const url = await createPaddlePortalSession({
      customerId: workspace.paddle_customer_id,
      subscriptionIds: workspace.paddle_subscription_id ? [workspace.paddle_subscription_id] : [],
    });
    if (!url) {
      return NextResponse.json(
        { error: "Could not create Paddle customer portal URL." },
        { status: 500 }
      );
    }
    return NextResponse.json({ url });
  }

  const plan = parsed.data.plan || "solo";
  const priceId =
    plan === "agency"
      ? process.env.PADDLE_PRICE_AGENCY_MONTHLY
      : process.env.PADDLE_PRICE_SOLO_MONTHLY;

  if (!priceId) {
    return NextResponse.json(
      { error: `Missing PADDLE_PRICE_${plan.toUpperCase()}_MONTHLY in .env.local.` },
      { status: 503 }
    );
  }

  try {
    const tx = await createPaddleSubscriptionTransaction({
      workspaceId: workspace.id,
      ownerEmail: user.email || "",
      paddleCustomerId: workspace.paddle_customer_id,
      priceId,
      planTier: plan,
    });

    if (!tx.checkoutUrl) {
      return NextResponse.json(
        {
          error:
            "Paddle created the transaction, but returned no checkout URL. Make sure your Default Payment Link is set in Paddle → Checkout → Checkout settings.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ url: tx.checkoutUrl, transaction_id: tx.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Paddle checkout failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
