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
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const payload: Record<string, unknown> = { ...data, user_id: user.id };
  const first = await supabase.from("tasks").insert(payload).select().single();
  if (first.error && isMissingColorColumn(first.error)) {
    const retry = await supabase.from("tasks").insert(withoutColor(payload)).select().single();
    if (retry.error && isMissingReminderColumn(retry.error)) {
      return supabase.from("tasks").insert(withoutReminder(withoutColor(payload))).select().single();
    }
    return retry;
  }
  if (first.error && isMissingReminderColumn(first.error)) {
    return supabase.from("tasks").insert(withoutReminder(payload)).select().single();
  }
  return first;
}

// The picked colour lives in a `color` column. Until that column exists the
// app still saves the task, just without the colour.
function isMissingColorColumn(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  const msg = (e.message || "").toLowerCase();
  return e.code === "PGRST204" || (msg.includes("color") && (msg.includes("column") || msg.includes("schema")));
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

// Task reminders live in `remind_at` / `reminder_sent_at`. Until those columns
// exist the app still saves the task, just without the reminder.
function isMissingReminderColumn(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  const msg = (e.message || "").toLowerCase();
  return e.code === "PGRST204" || (msg.includes("remind") && (msg.includes("column") || msg.includes("schema")));
}

export async function updateTask(taskId: string, data: Record<string, unknown>) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const first = await supabase.from("tasks").update(data).eq("id", taskId).eq("user_id", user.id).select().single();
  if (first.error && isMissingColorColumn(first.error)) {
    const retry = await supabase.from("tasks").update(withoutColor(data)).eq("id", taskId).eq("user_id", user.id).select().single();
    if (retry.error && isMissingReminderColumn(retry.error)) {
      return supabase.from("tasks").update(withoutReminder(withoutColor(data))).eq("id", taskId).eq("user_id", user.id).select().single();
    }
    return retry;
  }
  if (first.error && isMissingReminderColumn(first.error)) {
    return supabase.from("tasks").update(withoutReminder(data)).eq("id", taskId).eq("user_id", user.id).select().single();
  }
  return first;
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
