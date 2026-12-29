import type { InvoiceStatus, ReminderStage } from "@/types/database";

/**
 * Pure date math for the Deskflow Automated Late-Invoice Chaser.
 * Returns day difference: (todayUTC - dueDateUTC) in whole calendar days.
 *   -3 => 3 days before due date
 *    0 => on due date
 *   +3 => 3 days overdue
 *   +7 => 7 days overdue
 */
export function getCalendarDaysFromDue(dueDateYmd: string, now: Date = new Date()): number {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [y, m, d] = dueDateYmd.split("-").map(Number);
  const dueUtc = Date.UTC(y, m - 1, d);
  return Math.round((todayUtc - dueUtc) / 86_400_000);
}

/**
 * Determines which reminder stage should fire right now for an unpaid,
 * auto-chase-enabled invoice, given the stages already logged.
 */
export function determineReminderStage(params: {
  dueDate: string;
  status: InvoiceStatus;
  autoChaseEnabled: boolean;
  alreadySentStages: Set<ReminderStage>;
  now?: Date;
}): ReminderStage | null {
  if (!params.autoChaseEnabled) return null;
  if (params.status === "paid" || params.status === "draft") return null;

  const daysFromDue = getCalendarDaysFromDue(params.dueDate, params.now);

  // Escalating windows: highest overdue stage wins if cron missed an earlier day
  if (daysFromDue >= 7 && !params.alreadySentStages.has("overdue_7d")) {
    return "overdue_7d";
  }
  if (daysFromDue >= 3 && daysFromDue < 7 && !params.alreadySentStages.has("overdue_3d")) {
    return "overdue_3d";
  }
  if (daysFromDue >= 0 && daysFromDue < 3 && !params.alreadySentStages.has("due_today")) {
    return "due_today";
  }
  if (daysFromDue === -3 && !params.alreadySentStages.has("pre_due_3d")) {
    return "pre_due_3d";
  }

  return null;
}

export const CHASE_CADENCE_STEPS: {
  stage: ReminderStage;
  dayOffset: string;
  label: string;
  tone: string;
}[] = [
  {
    stage: "pre_due_3d",
    dayOffset: "Due −3d",
    label: "Friendly heads-up",
    tone: "Warm reminder with direct pay link",
  },
  {
    stage: "due_today",
    dayOffset: "Due day",
    label: "Due today note",
    tone: "Polite confirmation that invoice is due",
  },
  {
    stage: "overdue_3d",
    dayOffset: "+3d late",
    label: "Polite nudge",
    tone: "Gentle check-in assuming things got busy",
  },
  {
    stage: "overdue_7d",
    dayOffset: "+7d late",
    label: "Firm notice",
    tone: "Clear request to settle to keep schedule moving",
  },
];
