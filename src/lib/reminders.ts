import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sendPushToUser } from "@/lib/push";

export type ReminderMode = "evening" | "morning";

const TZ = process.env.REMINDER_TIMEZONE || "Asia/Kolkata";
const DEDUPE_HOURS = 18;

interface PlanTask { id: string; user_id: string; title: string; planned_for: string | null; status: string }
interface Person { id: string; email: string; name: string }
export interface ReminderResult { mode: ReminderMode; today: string; users: number; notified: number; emailed: number; skipped: number; errors: string[] }

export function todayIn(tz = TZ, d = new Date()) {
  return d.toLocaleDateString("en-CA", { timeZone: tz }); // yyyy-mm-dd
}

function buildMessage(mode: ReminderMode, titles: string[]) {
  const n = titles.length;
  const list = titles.slice(0, 3).join(", ") + (n > 3 ? "..." : "");
  if (mode === "evening") {
    return {
      title: "Tasks not finished today",
      message: `${n} task${n > 1 ? "s" : ""} in Today's Plan not finished yet: ${list}. Open Tasks to move ${n > 1 ? "them" : "it"} to tomorrow.`,
    };
  }
  return {
    title: "Couldn't complete yesterday's tasks",
    message: `${n} task${n > 1 ? "s" : ""} from an earlier day ${n > 1 ? "were" : "was"} not completed: ${list}. Open Tasks to move ${n > 1 ? "them" : "it"} to today.`,
  };
}

async function sendEmail(to: string, name: string, subject: string, text: string, titles: string[]) {
  const apiKey = process.env.BREVO_API_KEY;
  const sender = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !sender) throw new Error("BREVO_API_KEY / BREVO_SENDER_EMAIL not set");
  const items = titles.map((t) => `<li style="margin:4px 0">${t.replace(/[<>&]/g, "")}</li>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;background:#0F1424;color:#f0f2e9;padding:24px;border-radius:12px">
<h2 style="margin:0 0 8px;color:#36d2ff">TrackMate</h2><p style="margin:0 0 12px">Hi ${name.replace(/[<>&]/g, "")},</p><p style="margin:0 0 8px">${text.replace(/[<>&]/g, "")}</p><ul style="padding-left:18px">${items}</ul>
<p style="margin:16px 0 0"><a href="${process.env.NEXT_PUBLIC_APP_URL || "https://trackmate-app-two.vercel.app"}/tasks" style="color:#36d2ff">Open My Tasks</a></p></div>`;
  const res = await fetch(process.env.BREVO_API_URL || "https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "TrackMate", email: sender }, to: [{ email: to, name }], subject, htmlContent: html, textContent: text }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export async function runReminders(mode: ReminderMode): Promise<ReminderResult> {
  const today = todayIn();
  const result: ReminderResult = { mode, today, users: 0, notified: 0, emailed: 0, skipped: 0, errors: [] };
  const since = new Date(Date.now() - DEDUPE_HOURS * 3600 * 1000).toISOString();

  const people = new Map<string, Person>();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY not set");
  const admin = createClient(url, key, { auth: { persistSession: false } });
  const q = admin.from("tasks").select("id,user_id,title,planned_for,status").neq("status", "completed").not("planned_for", "is", null);
  const { data, error } = mode === "evening" ? await q.eq("planned_for", today) : await q.lt("planned_for", today);
  if (error) throw new Error(error.message);
  const tasks = (data || []) as PlanTask[];
  const ids = [...new Set(tasks.map((t) => t.user_id))];
  if (ids.length) {
    const { data: us } = await admin.from("users").select("id,email,full_name").in("id", ids);
    (us || []).forEach((u) => people.set(u.id, { id: u.id, email: u.email, name: u.full_name || u.email.split("@")[0] }));
  }
  const alreadySent = async (u: string, t: string) => {
    const { data: rows } = await admin.from("notifications").select("id").eq("user_id", u).eq("title", t).gte("created_at", since).limit(1);
    return !!rows && rows.length > 0;
  };
  const addInbox = async (u: string, title: string, message: string) => { await admin.from("notifications").insert({ user_id: u, title, message, type: "task" }); };

  const open = tasks.filter((t) => t.status !== "completed" && t.planned_for && (mode === "evening" ? t.planned_for === today : t.planned_for < today));
  const byUser = new Map<string, string[]>();
  open.forEach((t) => byUser.set(t.user_id, [...(byUser.get(t.user_id) || []), t.title]));
  result.users = byUser.size;

  for (const [userId, titles] of byUser) {
    const person = people.get(userId);
    const { title, message } = buildMessage(mode, titles);
    try {
      if (await alreadySent(userId, title)) { result.skipped++; continue; }
      await addInbox(userId, title, message);
      result.notified++;
      if (person?.email) { await sendEmail(person.email, person.name, title, message, titles); result.emailed++; }
    } catch (e) {
      result.errors.push(e instanceof Error ? e.message : "error");
    }
  }
  return result;
}

export interface DueReminderResult { fired: number; titles: string[] }

interface DueTask { id: string; user_id: string; title: string; remind_at: string }

/**
 * Turns task reminders whose time has come into Inbox notifications, then
 * marks them sent so each reminder fires once.
 */
export async function runDueTaskReminders(client: SupabaseClient, userId?: string): Promise<DueReminderResult> {
  const now = new Date().toISOString();
  let query = client
    .from("tasks")
    .select("id,user_id,title,remind_at")
    .not("remind_at", "is", null)
    .lte("remind_at", now)
    .is("reminder_sent_at", null)
    .neq("status", "completed")
    .limit(50);
  if (userId) query = query.eq("user_id", userId);

  const { data, error } = await query;
  if (error) {
    // The reminder columns have not been created yet: nothing to fire.
    if (/remind/i.test(error.message || "")) return { fired: 0, titles: [] };
    throw new Error(error.message);
  }

  const titles: string[] = [];
  for (const task of (data || []) as DueTask[]) {
    const when = new Date(task.remind_at);
    const timeLabel = when
      .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: TZ })
      .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
    const title = task.title.length > 80 ? `${task.title.slice(0, 77)}...` : task.title;
    const { error: insertError } = await client.from("notifications").insert({
      user_id: task.user_id,
      title: `Reminder: ${title}`,
      message: `It is ${timeLabel}. Time for "${title}".`,
      type: "task",
    });
    if (insertError) continue;
    await client.from("tasks").update({ reminder_sent_at: new Date().toISOString() }).eq("id", task.id);
    // Same reminder as a system notification, for every device she enabled.
    await sendPushToUser(client, task.user_id, {
      title: `Reminder: ${title}`,
      body: `It is ${timeLabel}. Time for "${title}".`,
      url: "/tasks",
      tag: `task-${task.id}`,
    }).catch(() => {});
    titles.push(task.title);
  }
  return { fired: titles.length, titles };
}

/** Same job for every user, used by the scheduled cron route. */
export async function runDueTaskRemindersForAll(): Promise<DueReminderResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY not set");
  const admin = createClient(url, key, { auth: { persistSession: false } });
  return runDueTaskReminders(admin);
}
