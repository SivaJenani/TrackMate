import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { TaskFilters } from "@/types";

export async function getTasks(filters?: TaskFilters) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  let query = supabase.from("tasks").select("*").eq("user_id", user.id);

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters?.priority && filters.priority !== "all") {
    query = query.eq("priority", filters.priority);
  }
  if (filters?.search) {
    query = query.ilike("title", `%${filters.search}%`);
  }

  const sortBy = filters?.sortBy || "created_at";
  const sortOrder = filters?.sortOrder === "asc";
  query = query.order(sortBy, { ascending: sortOrder });

  return query;
}

export async function getTaskById(taskId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("tasks").select("*").eq("id", taskId).eq("user_id", user.id).single();
}

export async function createTask(data: {
  title: string; description?: string; status?: string;
  priority?: string; color?: string | null; category?: string; deadline?: string; planned_for?: string | null; link?: string | null;
  remind_at?: string | null; reminder_sent_at?: string | null;
  start_time?: string | null; end_time?: string | null;
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  let payload: Record<string, unknown> = { ...data, user_id: user.id };
  let attempt = await supabase.from("tasks").insert(payload).select().single();
  for (let i = 0; i < 3 && attempt.error; i++) {
    const next = dropMissingColumn(payload, attempt.error);
    if (!next) break;
    payload = next;
    attempt = await supabase.from("tasks").insert(payload).select().single();
  }
  return attempt;
}

// Optional columns the app tolerates not having yet: `color`, the reminder pair
// (`remind_at` / `reminder_sent_at`), and the day-planner times (`start_time` /
// `end_time`). When one is missing, the write is retried without just that one,
// so the task still saves and the other features keep working.
function dropMissingColumn(data: Record<string, unknown>, error: unknown) {
  if (!error || typeof error !== "object") return null;
  const e = error as { code?: string; message?: string };
  const msg = (e.message || "").toLowerCase();
  const schemaError = e.code === "PGRST204" || msg.includes("column") || msg.includes("schema");
  if (!schemaError) return null;
  if (msg.includes("start_time") || msg.includes("end_time")) return withoutTimes(data);
  if (msg.includes("remind")) return withoutReminder(data);
  if (msg.includes("color")) return withoutColor(data);
  return null;
}

function withoutColor(data: Record<string, unknown>) {
  const rest = { ...data };
  delete rest.color;
  return rest;
}

function withoutReminder(data: Record<string, unknown>) {
  const rest = { ...data };
  delete rest.remind_at;
  delete rest.reminder_sent_at;
  return rest;
}

function withoutTimes(data: Record<string, unknown>) {
  const rest = { ...data };
  delete rest.start_time;
  delete rest.end_time;
  return rest;
}

export async function updateTask(taskId: string, data: Record<string, unknown>) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  let payload: Record<string, unknown> = data;
  let attempt = await supabase.from("tasks").update(payload).eq("id", taskId).eq("user_id", user.id).select().single();
  for (let i = 0; i < 3 && attempt.error; i++) {
    const next = dropMissingColumn(payload, attempt.error);
    if (!next) break;
    payload = next;
    attempt = await supabase.from("tasks").update(payload).eq("id", taskId).eq("user_id", user.id).select().single();
  }
  return attempt;
}

export async function deleteTask(taskId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("tasks").delete().eq("id", taskId).eq("user_id", user.id);
}

export async function getTaskStats() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: tasks } = await supabase.from("tasks").select("status, deadline").eq("user_id", user.id);
  if (!tasks) return { total: 0, completed: 0, pending: 0, overdue: 0 };

  const now = new Date().toISOString();
  return {
    total: tasks.length,
    completed: tasks.filter((t) => t.status === "completed").length,
    pending: tasks.filter((t) => t.status !== "completed").length,
    overdue: tasks.filter((t) => t.status !== "completed" && t.deadline && t.deadline < now).length,
  };
}

export async function getRecentTasks(limit = 5) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("tasks").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(limit);
}
