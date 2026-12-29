import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/marketing/public-shell";

export const metadata: Metadata = {
  title: "Refund Policy — Deskflow",
  description:
    "Clear 14-day refund policy and cancellation terms for Deskflow software subscriptions processed by Paddle.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      title="Refund Policy"
      lastUpdated="December 26, 2026"
      summary="We want you to feel confident trying Deskflow. Every first-time paid subscription includes a straightforward 14-day refund window, processed through Paddle."
    >
      <section>
        <h2>1. 14-Day Money-Back Guarantee</h2>
        <p>
          If you purchase a paid Deskflow plan (<strong>Solo</strong> or <strong>Agency</strong>,
          monthly or annual) and decide it isn&apos;t the right fit for your business, you may
          request a <strong>full 100% refund within 14 calendar days</strong> of your initial
          purchase date—no hassle and no awkward hoops.
        </p>
      </section>

      <section>
        <h2>2. Renewals &amp; Cancellations</h2>
        <ul>
          <li>
            <strong>Cancel Anytime:</strong> You can cancel your subscription at any time inside
            your Deskflow dashboard under <em>Brand &amp; Billing → Open Paddle Customer Portal</em>.
            Cancellation stops future charges immediately, and you keep access through the end of
            your current paid billing period.
          </li>
          <li>
            <strong>Renewal Charges:</strong> Recurring renewal charges are generally
            non-refundable after the initial 14-day window, except where required by applicable
            consumer protection law or in the case of a verified billing error or duplicate
            charge. If you were accidentally charged right after intending to cancel, reach out
            within 7 days and we will review it promptly.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. How to Request a Refund</h2>
        <p>
          Send an email to{" "}
          <a href="mailto:support@deskflow.app">support@deskflow.app</a> with:
        </p>
        <ul>
          <li>The email address on your Deskflow account.</li>
          <li>Your Paddle receipt or transaction ID (if available).</li>
        </ul>
        <p className="mt-3">
          Approved refunds are issued back to the original payment method through{" "}
          <strong>Paddle.com</strong> (our Merchant of Record). Depending on your bank or card
          issuer, funds typically appear within 5–10 business days.
        </p>
      </section>

      <section>
        <h2>4. Client Invoices Paid Through Agency Portals</h2>
        <p>
          Note that refunds for project services billed by an independent freelancer or agency to
          their own client are governed by the agreement between that agency and their client.
          This Refund Policy applies strictly to Deskflow SaaS subscription fees listed on our{" "}
          <Link href="/pricing">Pricing page</Link>.
        </p>
      </section>

      <section>
        <h2>5. Exceptions</h2>
        <p>
          Accounts terminated for severe violations of our{" "}
          <Link href="/terms">Terms of Service</Link> (such as spam, fraud, or malicious uploads)
          are not eligible for refunds.
        </p>
      </section>
    </LegalPageShell>
  );
}
