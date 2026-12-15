import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getNotifications(unreadOnly = false) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  let query = supabase.from("notifications").select("*").eq("user_id", user.id);
  if (unreadOnly) query = query.eq("is_read", false);
  return query.order("created_at", { ascending: false });
}

export async function markAsRead(notificationId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("notifications").update({ is_read: true }).eq("id", notificationId).eq("user_id", user.id);
}

export async function markAllAsRead() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
}

export async function deleteNotification(notificationId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("notifications").delete().eq("id", notificationId).eq("user_id", user.id);
}

export async function createNotification(data: { title: string; message: string; type?: string }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("notifications").insert({ ...data, user_id: user.id }).select().single();
}

export async function getUnreadCount() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { count } = await supabase.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false);
  return count || 0;
}
