import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail, renderDigest, appUrl, type Digest } from "../email";
import type { NotificationItem } from "./rules";

export interface NotificationSettings {
  email_notifications: boolean;
  task_reminders: boolean;
  goal_reminders: boolean;
}

export interface DeliverOptions {
  mode: "morning" | "evening" | "instant";
  today: string;
  dedupeHours?: number;
}

export interface DeliverResult {
  notified: number;
  emailed: number;
  skipped: number;
  errors: string[];
}

const COLORS: Record<string, string> = {
  task_due_today: "#36d2ff",
  task_overdue: "#ff6b6b",
  task_unfinished_today: "#36d2ff",
  task_unfinished_yesterday: "#36d2ff",
  goal_due_soon: "#c9b6ff",
  goal_stale: "#c9b6ff",
  goal_completed: "#6ee7a8",
  reengage: "#8b94aa",
};

const HINTS: Record<string, string> = {
  task_overdue: "Open Tasks to reschedule.",
  task_unfinished_yesterday: "Open Tasks to move them to today.",
  task_unfinished_today: "Open Tasks to move them to tomorrow.",
};

export function defaultSettings(row?: Partial<NotificationSettings> | null): NotificationSettings {
  return {
    email_notifications: row?.email_notifications ?? true,
    task_reminders: row?.task_reminders ?? true,
    goal_reminders: row?.goal_reminders ?? true,
  };
}

function dateLabel(today: string) {
  return new Date(`${today}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function subjectFor(items: NotificationItem[], mode: DeliverOptions["mode"]) {
  if (mode === "evening") return "Tasks not finished today";
  if (mode === "instant") return items[0]?.title ?? "TrackMate update";
  if (items.length === 1 && items[0].kind === "reengage") return "TrackMate: a few things are waiting";

  const parts: string[] = [];
  const due = items.find((i) => i.kind === "task_due_today");
  if (due) parts.push(`${due.names.length} due today`);
  const overdue = items.find((i) => i.kind === "task_overdue");
  if (overdue) parts.push(`${overdue.names.length} overdue`);
  if (!parts.length) {
    const slipped = items.find((i) => i.kind === "task_unfinished_yesterday");
    if (slipped) parts.push(`${slipped.names.length} from yesterday`);
  }
  if (items.some((i) => i.kind === "goal_due_soon")) parts.push("goal deadline near");
  if (items.some((i) => i.kind === "goal_stale")) parts.push("goal needs attention");
  return parts.length ? `TrackMate: ${parts.join(", ")}` : "TrackMate update";
}

export function buildDigest(items: NotificationItem[], opts: DeliverOptions): Digest {
  const taskItems = items.filter((i) => i.type === "task");
  const heading =
    opts.mode === "evening" ? "Before the day closes" : opts.mode === "instant" ? "Nice one" : `Today, ${dateLabel(opts.today)}`;
  const subline =
    opts.mode === "evening"
      ? "These are still open in Today's Plan."
      : opts.mode === "instant"
        ? "A goal came off your board."
        : "A quick look at what needs you.";

  return {
    subject: subjectFor(items, opts.mode),
    heading,
    subline,
    sections: items.map((item) => {
      const list = item.type === "task";
      return {
        title: item.title,
        names: list ? item.names : [],
        message: item.message,
        hint: list ? HINTS[item.kind] : undefined,
        style: list ? ("list" as const) : ("detail" as const),
        color: COLORS[item.kind] ?? "#36d2ff",
      };
    }),
    cta: {
      label: taskItems.length ? "Open tasks" : "Open goals",
      href: appUrl(taskItems.length ? "/tasks" : "/goals"),
    },
  };
}

export async function deliverItems(
  client: SupabaseClient,
  person: { id: string; email: string | null; name: string },
  items: NotificationItem[],
  settings: NotificationSettings,
  opts: DeliverOptions
): Promise<DeliverResult> {
  const result: DeliverResult = { notified: 0, emailed: 0, skipped: 0, errors: [] };

  // Her Settings toggles decide what reaches her at all.
  const allowed = items.filter((item) => {
    if (item.type === "task") return settings.task_reminders;
    if (item.type === "goal") return settings.goal_reminders;
    return settings.task_reminders || settings.goal_reminders;
  });
  if (!allowed.length) return result;

  // Per-item quiet windows: a week for the re-engagement nudge, an hour for a
  // one-off, 18 hours for the daily digests.
  const windowFor = (kind: string) =>
    kind === "reengage" ? 7 * 24 : kind === "goal_completed" ? 1 : (opts.dedupeHours ?? 18);
  const oldest = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const { data: recent } = await client
    .from("notifications")
    .select("title,created_at")
    .eq("user_id", person.id)
    .gte("created_at", oldest);
  const lastSent = new Map<string, number>();
  ((recent as { title: string; created_at: string }[] | null) ?? []).forEach((row) => {
    const at = Date.parse(row.created_at);
    if (!Number.isNaN(at) && at > (lastSent.get(row.title) ?? 0)) lastSent.set(row.title, at);
  });
  const fresh = allowed.filter((item) => {
    const sentAt = lastSent.get(item.title);
    return !sentAt || Date.now() - sentAt >= windowFor(item.kind) * 3600 * 1000;
  });
  result.skipped = allowed.length - fresh.length;
  if (!fresh.length) return result;

  for (const item of fresh) {
    const { error } = await client
      .from("notifications")
      .insert({ user_id: person.id, title: item.title, message: item.message, type: item.type });
    if (error) {
      result.errors.push(error.message);
      continue;
    }
    result.notified++;
  }

  if (!result.notified || !settings.email_notifications || !person.email) return result;

  try {
    const digest = buildDigest(fresh, opts);
    const { html, text } = renderDigest(digest, person.name);
    await sendEmail({ to: person.email, name: person.name, subject: digest.subject, html, text });
    result.emailed++;
  } catch (e) {
    result.errors.push(e instanceof Error ? e.message : "email failed");
  }

  return result;
}
