import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/marketing/public-shell";

export const metadata: Metadata = {
  title: "Terms of Service — Deskflow",
  description:
    "Terms governing your use of Deskflow's white-label client portal and automated invoice reminder software.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      lastUpdated="December 26, 2026"
      summary="These Terms govern your access to and use of Deskflow, a software-as-a-service (SaaS) platform providing white-label client portals, deliverable approval workflows, and automated invoice reminder emails."
    >
      <section>
        <h2>1. Nature of the Service</h2>
        <p>
          Deskflow provides cloud-based <strong>software and automation services</strong> for
          freelancers, consultants, and small agencies (1–10 people). Features include branded
          client portals, milestone tracking, deliverable file hosting, and automated payment
          reminder emails (&ldquo;Auto-Chase&rdquo;). Deskflow is a software provider—we are not a
          bank, debt collection agency, accounting firm, or legal advisor.
        </p>
      </section>

      <section>
        <h2>2. Accounts &amp; Multi-Tenant Responsibility</h2>
        <p>
          You are responsible for maintaining the security of your agency account credentials and
          for the accuracy of client email addresses, invoices, and files you upload to your
          workspace. You must ensure you have the legal right and client relationship necessary to
          invite clients to a portal and send them automated invoice reminders.
        </p>
      </section>

      <section>
        <h2>3. Subscriptions, Billing &amp; Merchant of Record</h2>
        <p>
          Paid subscriptions (Solo and Agency, billed monthly or annually as listed on our{" "}
          <Link href="/pricing">Pricing page</Link>) are processed by{" "}
          <strong>Paddle.com</strong>, which acts as the Merchant of Record for all Deskflow
          orders. Paddle handles payment processing, applicable VAT/sales taxes, receipts, and
          subscription renewals. Subscriptions renew automatically unless cancelled before the end
          of the current billing cycle. Refunds are governed by our{" "}
          <Link href="/refund-policy">Refund Policy</Link>.
        </p>
      </section>

      <section>
        <h2>4. Acceptable Use Policy</h2>
        <p>You agree not to use Deskflow or its automation features to:</p>
        <ul>
          <li>Send unsolicited bulk emails, spam, phishing links, or harassing payment notices.</li>
          <li>Invoice for fraudulent, illegal, or prohibited goods and services.</li>
          <li>Upload malware, illegal content, or files infringing third-party intellectual property.</li>
          <li>Attempt to bypass Row Level Security (RLS), access another workspace&apos;s data, or reverse-engineer the platform.</li>
          <li>Exceed your plan&apos;s stated usage limits through automated abuse or account sharing outside your organization.</li>
        </ul>
      </section>

      <section>
        <h2>5. Usage Limits &amp; Availability</h2>
        <p>
          Each plan includes specified monthly automated reminder email quotas, active client
          portal limits, and storage allowances as published on our{" "}
          <Link href="/pricing">Pricing page</Link>. We strive for high availability, though
          scheduled maintenance or upstream outages (such as email delivery or payment webhook
          delays) may temporarily affect automation timing.
        </p>
      </section>

      <section>
        <h2>6. Intellectual Property &amp; Your Content</h2>
        <p>
          You retain full ownership of all logos, deliverables, project metadata, and client
          records you upload to Deskflow. You grant us a limited, non-exclusive license to store,
          process, and display that content strictly as needed to operate your client portals and
          send notifications you initiate.
        </p>
      </section>

      <section>
        <h2>7. Termination &amp; Disclaimers</h2>
        <p>
          You may cancel your subscription and delete your workspace at any time. We may suspend
          or terminate accounts that violate the Acceptable Use Policy. To the maximum extent
          permitted by law, Deskflow is provided &ldquo;as is&rdquo; without warranties of
          uninterrupted operation, and our aggregate liability is limited to the fees you paid to
          Deskflow in the 12 months preceding the claim.
        </p>
      </section>

      <section>
        <h2>8. Contact</h2>
        <p>
          Questions about these Terms can be sent to{" "}
          <a href="mailto:support@deskflow.app">support@deskflow.app</a>.
        </p>
      </section>
    </LegalPageShell>
  );
}
