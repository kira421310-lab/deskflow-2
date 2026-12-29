import type { Metadata } from "next";
import { LegalPageShell } from "@/components/marketing/public-shell";

export const metadata: Metadata = {
  title: "Privacy Policy — Deskflow",
  description:
    "How Deskflow collects, protects, and processes user data, client portal records, and third-party integration keys.",
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      lastUpdated="December 26, 2026"
      summary="Deskflow respects your privacy and the privacy of your clients. This policy explains exactly what account data, client records, uploaded files, and integration credentials our automation platform processes."
    >
      <section>
        <h2>1. Data We Collect</h2>
        <ul>
          <li>
            <strong>Agency Account Data:</strong> Name, email address, authentication metadata
            (Email/Password or Google OAuth), workspace name, uploaded agency logo, brand color,
            and optional custom subdomain.
          </li>
          <li>
            <strong>Client Portal Data:</strong> Client name, company name, email address,
            assigned project milestones, deliverable metadata/feedback notes, invoice amounts,
            due dates, payment status, and activity logs.
          </li>
          <li>
            <strong>Uploaded Deliverable Files:</strong> Stored in private, access-controlled
            Supabase Storage buckets and served only through short-lived (15-minute) signed URLs
            after verifying user permissions.
          </li>
          <li>
            <strong>Automation Logs:</strong> Timestamps, reminder stage (e.g. 3 days before due,
            overdue), recipient email, and delivery IDs so Auto-Chase never double-emails a client.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. API Keys &amp; Payment Credentials</h2>
        <p>
          Deskflow is designed so sensitive secrets never reach the client browser:
        </p>
        <ul>
          <li>
            <strong>Payment Data:</strong> All subscription payments and checkout transactions are
            processed directly by <strong>Paddle.com</strong>. Deskflow never collects, sees, or
            stores raw credit card numbers or CVVs—we store only non-sensitive reference IDs
            (such as customer, subscription, and transaction IDs) and invoice status.
          </li>
          <li>
            <strong>Platform Keys:</strong> Database service keys, Paddle API/webhook signing
            secrets, Resend email API keys, and cron authorization tokens are stored strictly in
            server-side environment variables and are never exposed to end users or third parties.
          </li>
          <li>
            <strong>Self-Hosted / External Links:</strong> If you add a custom payment link or
            external preview URL (e.g., Figma or Loom) to a project, Deskflow stores only the URL
            you provide.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. How We Use &amp; Isolate Data</h2>
        <p>
          We use your data exclusively to operate Deskflow, authenticate users, display your
          white-label client portal, send Magic Links and deliverable review alerts, and deliver
          automated invoice reminders that you explicitly enable. Strict PostgreSQL Row Level
          Security (RLS) ensures each client can only access their own assigned project and can
          never view another client&apos;s data or another agency&apos;s workspace. We never sell
          personal data or client lists.
        </p>
      </section>

      <section>
        <h2>4. Sub-Processors &amp; Infrastructure</h2>
        <p>Deskflow relies on trusted infrastructure providers to deliver the service:</p>
        <ul>
          <li><strong>Supabase:</strong> Managed PostgreSQL database, authentication, and private file storage.</li>
          <li><strong>Paddle:</strong> Merchant of Record payment processing, tax handling, and subscription management.</li>
          <li><strong>Resend:</strong> Transactional email delivery for magic links, approval alerts, and Auto-Chase reminders.</li>
          <li><strong>Vercel:</strong> Application hosting and scheduled cron job execution.</li>
        </ul>
      </section>

      <section>
        <h2>5. Data Retention, Deletion &amp; Your Rights</h2>
        <p>
          We retain workspace and client data for as long as your account remains active. You may
          request access, correction, export, or permanent deletion of your workspace and
          associated client data at any time (in accordance with GDPR, CCPA, and applicable data
          protection laws) by emailing{" "}
          <a href="mailto:privacy@deskflow.app">privacy@deskflow.app</a>.
        </p>
      </section>

      <section>
        <h2>6. Security &amp; Cookies</h2>
        <p>
          Deskflow uses essential, HTTP-only/secure session cookies strictly for authentication
          and theme preferences—no invasive third-party advertising trackers. All data in transit
          is encrypted over HTTPS/TLS.
        </p>
      </section>
    </LegalPageShell>
  );
}
