import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getHabits() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("habits").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
}

export async function createHabit(data: {
  name: string; description?: string; frequency?: string; color?: string; icon?: string | null; goal_days?: number | null; link?: string | null;
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("habits").insert({ ...data, user_id: user.id }).select().single();
}

export async function updateHabit(habitId: string, data: Record<string, unknown>) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  let payload: Record<string, unknown> = data;
  let attempt = await supabase.from("habits").update(payload).eq("id", habitId).eq("user_id", user.id).select().single();
  // A habit's day-plan slot lives in `planned_start` / `planned_end`. Until those
  // columns exist the habit still saves, just without the time.
  if (attempt.error && isMissingPlanTime(attempt.error)) {
    const rest = { ...payload };
    delete rest.planned_start;
    delete rest.planned_end;
    payload = rest;
    attempt = await supabase.from("habits").update(payload).eq("id", habitId).eq("user_id", user.id).select().single();
  }
  return attempt;
}

function isMissingPlanTime(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  const msg = (e.message || "").toLowerCase();
  const schemaError = e.code === "PGRST204" || msg.includes("column") || msg.includes("schema");
  return schemaError && (msg.includes("planned_start") || msg.includes("planned_end"));
}

export async function deleteHabit(habitId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("habits").delete().eq("id", habitId).eq("user_id", user.id);
}

export async function logHabit(habitId: string, date: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("habit_logs").insert({ habit_id: habitId, user_id: user.id, completed_date: date }).select().single();
}

export async function unlogHabit(habitId: string, date: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("habit_logs").delete().eq("habit_id", habitId).eq("user_id", user.id).eq("completed_date", date);
}

export async function getHabitLogs(habitId: string, startDate: string, endDate: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("habit_logs").select("*").eq("habit_id", habitId).eq("user_id", user.id)
    .gte("completed_date", startDate).lte("completed_date", endDate);
}

export async function getAllHabitLogs(startDate: string, endDate: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("habit_logs").select("*").eq("user_id", user.id)
    .gte("completed_date", startDate).lte("completed_date", endDate);
}

export async function getHabitStats() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: habits } = await supabase.from("habits").select("streak").eq("user_id", user.id);
  const maxStreak = habits?.reduce((max, h) => Math.max(max, h.streak || 0), 0) || 0;
  return { totalHabits: habits?.length || 0, maxStreak };
}
