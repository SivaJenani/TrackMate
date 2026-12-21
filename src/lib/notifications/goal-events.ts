import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail, renderDigest } from "@/lib/email";
import { buildDigest, defaultSettings } from "./deliver";
import { goalCompletedItem } from "./rules";

// Fires once, when a goal is marked complete. In-app Inbox first, then mail if
// she has email notifications on. Never throws: a mail problem must not break
// saving the goal.
export async function notifyGoalCompleted(goal: { id: string; title: string }): Promise<void> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: settingsRow } = await supabase
      .from("user_settings")
      .select("email_notifications,goal_reminders")
      .eq("user_id", user.id)
      .single();
    const settings = defaultSettings(settingsRow);
    if (!settings.goal_reminders) return;

    const item = goalCompletedItem(goal);
    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("notifications")
      .select("id")
      .eq("user_id", user.id)
      .eq("title", item.title)
      .gte("created_at", since)
      .limit(1);
    if (recent && recent.length) return;

    await supabase.from("notifications").insert({ user_id: user.id, title: item.title, message: item.message, type: item.type });

    if (!settings.email_notifications || !user.email) return;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: process.env.REMINDER_TIMEZONE || "Asia/Kolkata" });
    const digest = buildDigest([item], { mode: "instant", today });
    const name = (user.user_metadata?.full_name as string) || user.email.split("@")[0];
    const { html, text } = renderDigest(digest, name);
    await sendEmail({ to: user.email, name, subject: digest.subject, html, text });
  } catch (e) {
    console.error("goal completion notification failed", e);
  }
}
