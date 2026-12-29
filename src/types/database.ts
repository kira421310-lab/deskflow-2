export type PlanTier = "free" | "solo" | "agency";
export type ProjectStatus = "on_track" | "action_needed" | "completed";
export type DeliverableStatus = "pending_review" | "approved" | "revision_requested";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";
export type ReminderStage = "pre_due_3d" | "due_today" | "overdue_3d" | "overdue_7d";
export type ActorRole = "agency" | "client" | "system";

export interface Workspace {
  id: string;
  owner_id: string;
  name: string;
  logo_url: string | null;
  brand_color: string;
  custom_subdomain: string | null;
  paddle_customer_id?: string | null;
  paddle_subscription_id?: string | null;
  plan_tier: PlanTier;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  workspace_id: string;
  user_id: string | null;
  name: string;
  email: string;
  company_name: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  client_id: string;
  title: string;
  status: ProjectStatus;
  progress_pct: number;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  is_completed: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Deliverable {
  id: string;
  project_id: string;
  title: string;
  file_url: string;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  version: number;
  status: DeliverableStatus;
  feedback_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  project_id: string;
  client_id: string;
  invoice_number: string;
  description: string;
  amount_cents: number;
  currency: string;
  due_date: string;
  status: InvoiceStatus;
  payment_url?: string | null;
  paddle_transaction_id?: string | null;
  auto_chase_enabled: boolean;
  last_reminder_sent_at: string | null;
  last_reminder_stage: ReminderStage | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceReminderLog {
  id: string;
  invoice_id: string;
  stage: ReminderStage;
  sent_to: string;
  resend_email_id: string | null;
  sent_at: string;
}

export interface ActivityLog {
  id: string;
  project_id: string;
  actor_name: string;
  actor_role: ActorRole;
  message: string;
  created_at: string;
}

export interface ClientWithProject extends Client {
  project: Project | null;
  pending_approvals: number;
  overdue_cents: number;
  total_invoiced_cents: number;
  next_due_date: string | null;
}

export interface InvoiceWithRelations extends Invoice {
  client?: Pick<Client, "id" | "name" | "email" | "company_name"> | null;
  project?: Pick<Project, "id" | "title" | "workspace_id"> | null;
}

export interface PortalBundle {
  workspace: Pick<Workspace, "id" | "name" | "logo_url" | "brand_color" | "custom_subdomain">;
  client: Pick<Client, "id" | "name" | "email" | "company_name">;
  project: Project;
  milestones: Milestone[];
  deliverables: Deliverable[];
  invoices: Invoice[];
  activity_logs: ActivityLog[];
}
