-- Requires the TrackMate base schema (src/lib/supabase/schema.sql).
-- Keep the existing per-operation policies and add an ownership requirement
-- that applies even if another permissive policy is present.
begin;

do $$
declare
  relation text;
  owner_check text;
begin
  foreach relation in array array[
    'users', 'user_settings', 'tasks', 'goals', 'milestones',
    'habits', 'habit_logs', 'notifications'
  ] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated', relation);
    owner_check := case relation
      when 'users' then 'id = (select auth.uid())'
      when 'milestones' then 'user_id = (select auth.uid()) and exists
        (select 1 from public.goals g where g.id = milestones.goal_id and g.user_id = (select auth.uid()))'
      when 'habit_logs' then 'user_id = (select auth.uid()) and exists
        (select 1 from public.habits h where h.id = habit_logs.habit_id and h.user_id = (select auth.uid()))'
      else 'user_id = (select auth.uid())'
    end;
    execute format('drop policy if exists trackmate_owner on public.%I', relation);
    execute format('create policy trackmate_owner on public.%I as restrictive
      for all to authenticated using (%s) with check (%s)', relation, owner_check, owner_check);
  end loop;
end $$;

grant select, update on public.users, public.user_settings to authenticated;
grant select, insert, delete on public.habit_logs to authenticated;
grant select, insert, update, delete on public.tasks, public.goals,
  public.milestones, public.habits, public.notifications to authenticated;

alter function public.handle_new_user() set search_path = '';
revoke execute on function public.handle_new_user() from public, anon, authenticated;

commit;
