import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getGoals(status?: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  let query = supabase.from("goals").select("*, milestones(*)").eq("user_id", user.id);
  if (status && status !== "all") query = query.eq("status", status);
  return query.order("created_at", { ascending: false });
}

export async function getGoalById(goalId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("goals").select("*, milestones(*)").eq("id", goalId).eq("user_id", user.id).single();
}

export async function createGoal(data: {
  title: string; description?: string; target_date?: string; status?: string; progress?: number;
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("goals").insert({ ...data, user_id: user.id }).select().single();
}

export async function updateGoal(goalId: string, data: Record<string, unknown>) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("goals").update(data).eq("id", goalId).eq("user_id", user.id).select().single();
}

export async function deleteGoal(goalId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("goals").delete().eq("id", goalId).eq("user_id", user.id);
}

// The order column arrives with a one-time SQL. Until it is there, reads and
// writes work exactly as before, in creation order.
async function positionState(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  goalId: string,
  userId: string
): Promise<{ ready: boolean; next: number }> {
  const { data, error } = await supabase
    .from("milestones")
    .select("position")
    .eq("goal_id", goalId)
    .eq("user_id", userId)
    .order("position", { ascending: false, nullsFirst: false })
    .limit(1);
  if (error) return { ready: false, next: 0 };
  const top = data?.[0]?.position;
  return { ready: true, next: typeof top === "number" ? top + 1 : 0 };
}

export async function createMilestone(goalId: string, data: { title: string; position?: number }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // New milestones go to the end of her list, never into the middle.
  const pos = await positionState(supabase, goalId, user.id);
  const row: Record<string, unknown> = { ...data, goal_id: goalId, user_id: user.id };
  if (pos.ready) row.position = typeof data.position === "number" ? data.position : pos.next;
  else delete row.position;

  return supabase.from("milestones").insert(row).select().single();
}

export async function reorderMilestones(goalId: string, order: string[]) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  for (let i = 0; i < order.length; i++) {
    const { error } = await supabase
      .from("milestones")
      .update({ position: i })
      .eq("id", order[i])
      .eq("goal_id", goalId)
      .eq("user_id", user.id);
    if (error) return { error };
  }
  return { error: null };
}

export async function updateMilestone(milestoneId: string, data: Record<string, unknown>) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("milestones").update(data).eq("id", milestoneId).eq("user_id", user.id).select().single();
}

export async function deleteMilestone(milestoneId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  return supabase.from("milestones").delete().eq("id", milestoneId).eq("user_id", user.id);
}

export async function getGoalStats() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data } = await supabase.from("goals").select("status").eq("user_id", user.id);
  return {
    total: data?.length || 0,
    active: data?.filter((g) => g.status === "active").length || 0,
    completed: data?.filter((g) => g.status === "completed").length || 0,
  };
}
