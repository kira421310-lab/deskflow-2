import { z } from "zod";

export const workspacePatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  brand_color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid 6-digit hex color")
    .optional(),
  custom_subdomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/, "Only lowercase letters, numbers, and hyphens allowed")
    .nullable()
    .optional()
    .or(z.literal("")),
  logo_url: z.string().url().nullable().optional(),
});

export const createClientSchema = z.object({
  name: z.string().trim().min(2, "Client name is required").max(100),
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  company_name: z.string().trim().max(120).optional().default(""),
  project_title: z.string().trim().min(2, "Project title is required").max(120),
  initial_milestones: z.array(z.string().trim().min(1).max(120)).max(12).optional(),
  send_magic_link: z.boolean().optional().default(false),
});

export const milestoneCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
});

export const milestonePatchSchema = z.object({
  id: z.string().uuid(),
  is_completed: z.boolean().optional(),
  title: z.string().trim().min(2).max(120).optional(),
});

export const deliverableReviewSchema = z
  .object({
    status: z.enum(["approved", "revision_requested"]),
    feedback_note: z.string().trim().max(1500).optional().default(""),
  })
  .refine(
    (data) => data.status === "approved" || data.feedback_note.length > 0,
    {
      message: "Please add a short note explaining the requested revision.",
      path: ["feedback_note"],
    }
  );

export const createInvoiceSchema = z.object({
  project_id: z.string().uuid(),
  client_id: z.string().uuid(),
  description: z.string().trim().min(2).max(200),
  amount_dollars: z.coerce.number().positive("Amount must be greater than 0").max(1000000),
  currency: z.enum(["usd", "eur", "gbp", "cad", "aud"]).default("usd"),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  auto_chase_enabled: z.boolean().default(true),
  send_immediately: z.boolean().default(true),
  payment_url: z
    .string()
    .trim()
    .url("Must be a valid https:// payment link")
    .optional()
    .or(z.literal("")),
});

export const magicLinkRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});
