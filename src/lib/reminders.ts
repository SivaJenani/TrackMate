import { createClient } from "@supabase/supabase-js";
import { deliverItems, defaultSettings, type NotificationSettings } from "@/lib/notifications/deliver";
import { dateInTz, eveningItems, morningItems, reengageItem, type GoalRow, type TaskRow } from "@/lib/notifications/rules";

// Called by the free scheduler (cron-job.org):
//   8 AM  -> /api/cron/reminders?mode=morning   tasks + goals digest
//   8 PM  -> /api/cron/reminders?mode=evening   Today's Plan, still open
export type ReminderMode = "morning" | "evening";

const TZ = process.env.REMINDER_TIMEZONE || "Asia/Kolkata";

interface Person {
  id: string;
  email: string | null;
  name: string;
}

export interface ReminderResult {
  mode: ReminderMode;
  today: string;
  users: number;
  notified: number;
  emailed: number;
  skipped: number;
  errors: string[];
}

export function todayIn(tz = TZ, d = new Date()) {
  return d.toLocaleDateString("en-CA", { timeZone: tz }); // yyyy-mm-dd
}

export async function runReminders(mode: ReminderMode): Promise<ReminderResult> {
  const today = todayIn();
  const result: ReminderResult = { mode, today, users: 0, notified: 0, emailed: 0, skipped: 0, errors: [] };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY not set");
  const admin = createClient(url, key, { auth: { persistSession: false } });

  const { data: taskData, error: taskError } = await admin
    .from("tasks")
    .select("id,user_id,title,status,deadline,planned_for")
    .neq("status", "completed");
  if (taskError) throw new Error(taskError.message);

  const { data: goalData } = await admin
    .from("goals")
    .select("id,user_id,title,status,progress,target_date,updated_at")
    .eq("status", "active");

  const { data: settingsData } = await admin
    .from("user_settings")
    .select("user_id,email_notifications,task_reminders,goal_reminders");

  const tasks = (taskData as TaskRow[] | null) ?? [];
  const goals = (goalData as GoalRow[] | null) ?? [];
  const settingsByUser = new Map<string, NotificationSettings>();
  ((settingsData as (Partial<NotificationSettings> & { user_id: string })[] | null) ?? []).forEach((row) =>
    settingsByUser.set(row.user_id, defaultSettings(row))
  );

  const userIds = [...new Set([...tasks.map((t) => t.user_id), ...goals.map((g) => g.user_id)])];
  if (!userIds.length) return result;

  const { data: authUsers } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const lastSeen = new Map<string, string | null>();
  (authUsers?.users ?? []).forEach((u: { id: string; last_sign_in_at?: string | null }) =>
    lastSeen.set(u.id, u.last_sign_in_at ?? null)
  );

  const { data: userData } = await admin.from("users").select("id,email,full_name").in("id", userIds);
  const people = new Map<string, Person>();
  ((userData as { id: string; email: string | null; full_name: string | null }[] | null) ?? []).forEach((u) =>
    people.set(u.id, { id: u.id, email: u.email, name: u.full_name || (u.email ? u.email.split("@")[0] : "there") })
  );

  for (const userId of userIds) {
    const mine = tasks.filter((t) => t.user_id === userId);
    const myGoals = goals.filter((g) => g.user_id === userId);
    const items = mode === "morning" ? morningItems(mine, myGoals, today, TZ) : eveningItems(mine, today);

    // "Don't be a bother": the nudge rides inside the 8 AM digest when there is
    // one, and only goes on its own when there is pending work but nothing else
    // to say. Never more than weekly.
    if (mode === "morning") {
      const pending = mine.filter((t) => t.deadline && dateInTz(t.deadline, TZ) <= today);
      const active = myGoals.filter((g) => g.status === "active");
      const nudge = reengageItem(pending, active, lastSeen.get(userId) ?? null);
      if (nudge) items.push(nudge);
    }

    if (!items.length) continue;

    const person = people.get(userId) ?? { id: userId, email: null, name: "there" };
    const settings = settingsByUser.get(userId) ?? defaultSettings();
    result.users++;

    try {
      const delivered = await deliverItems(admin, person, items, settings, { mode, today });
      result.notified += delivered.notified;
      result.emailed += delivered.emailed;
      result.skipped += delivered.skipped;
      result.errors.push(...delivered.errors);
    } catch (e) {
      result.errors.push(e instanceof Error ? e.message : "error");
    }
  }

  return result;
}
