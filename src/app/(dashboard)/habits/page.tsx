"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Edit2, Trash2, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { HABIT_ICONS, getHabitIcon } from "@/lib/habit-icons";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatCardSkeleton } from "@/components/ui/Skeleton";
import { LinkButton } from "@/components/ui/LinkButton";
import { StatusChip } from "@/components/ui/StatusChip";
import { activityPatch, nextPatch, effectiveState } from "@/lib/work-state";
import { normalizeLink } from "@/lib/utils";
import type { Habit, HabitLog } from "@/types";
import { format, startOfWeek, addDays, isToday, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, isAfter, isBefore, startOfDay, getISOWeek } from "date-fns";
import toast from "react-hot-toast";
import { Flame } from "lucide-react";

const freqOptions = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const colorOptions = ["#00B4F0", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#F97316"];

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteHabit, setDeleteHabit] = useState<Habit | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [color, setColor] = useState("#00B4F0");
  const [icon, setIcon] = useState<string | null>(null);
  const [goalDays, setGoalDays] = useState("");
  const [link, setLink] = useState("");
  const [view, setView] = useState<"month" | "week">("month");
  const [monthAnchor, setMonthAnchor] = useState(() => startOfMonth(new Date()));

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const rangeStart = view === "month" ? startOfMonth(monthAnchor) : (isBefore(startOfMonth(new Date()), weekStart) ? startOfMonth(new Date()) : weekStart);
      const rangeEnd = view === "month" ? endOfMonth(monthAnchor) : (isAfter(endOfMonth(new Date()), addDays(weekStart, 6)) ? endOfMonth(new Date()) : addDays(weekStart, 6));
      const startDate = format(rangeStart, "yyyy-MM-dd");
      const endDate = format(rangeEnd, "yyyy-MM-dd");
      const [habitsRes, logsRes] = await Promise.all([
        fetch("/api/habits"),
        fetch(`/api/habits/logs?startDate=${startDate}&endDate=${endDate}`),
      ]);
      if (habitsRes.ok) setHabits(await habitsRes.json());
      if (logsRes.ok) setLogs(await logsRes.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, monthAnchor]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const isLogged = (habitId: string, date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return logs.some((l) => l.habit_id === habitId && l.completed_date === dateStr);
  };

  const toggleLog = async (habitId: string, date: Date) => {
    if (isAfter(startOfDay(date), startOfDay(new Date()))) return;
    const dateStr = format(date, "yyyy-MM-dd");
    const logged = isLogged(habitId, date);
    try {
      if (logged) {
        await fetch(`/api/habits/${habitId}/log`, {
          method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: dateStr }),
        });
      } else {
        await fetch(`/api/habits/${habitId}/log`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: dateStr }),
        });
      }
      fetchData();
    } catch { toast.error("Failed to update"); }
  };

  const patchHabit = async (h: Habit, patch: Record<string, unknown>) => {
    setHabits((prev) => prev.map((x) => (x.id === h.id ? ({ ...x, ...patch } as Habit) : x)));
    try { await fetch(`/api/habits/${h.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }); } catch { toast.error("Failed to update status"); }
  };

  const openCreateModal = () => {
    setEditingHabit(null); setName(""); setDescription(""); setFrequency("daily"); setColor("#00B4F0"); setIcon(null); setGoalDays(""); setLink("");
    setModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit); setName(habit.name); setDescription(habit.description || "");
    setFrequency(habit.frequency); setColor(habit.color); setIcon(habit.icon ?? null); setGoalDays(habit.goal_days ? String(habit.goal_days) : ""); setLink(habit.link || "");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return toast.error("Name is required");
    const goalNum = goalDays.trim() === "" ? null : Number(goalDays);
    if (goalNum !== null && (!Number.isInteger(goalNum) || goalNum < 1 || goalNum > 31)) return toast.error("Goal must be a whole number from 1 to 31");
    if (link.trim() && !normalizeLink(link)) return toast.error("Enter a valid link, like https://example.com");
    setSaving(true);
    try {
      const body = { name, description: description || null, frequency, color, icon, goal_days: goalNum, link: normalizeLink(link) };
      const res = editingHabit
        ? await fetch(`/api/habits/${editingHabit.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await fetch("/api/habits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { toast.success(editingHabit ? "Habit updated" : "Habit created"); setModalOpen(false); fetchData(); }
      else { const err = await res.json().catch(() => null); toast.error(err?.error?.includes("goal_days") ? "Goal column missing in database. Run the goal_days migration." : "Failed to save"); }
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteHabit) return;
    try {
      const res = await fetch(`/api/habits/${deleteHabit.id}`, { method: "DELETE" });
      if (res.ok) { toast.success("Habit deleted"); setDeleteHabit(null); fetchData(); }
    } catch { toast.error("Failed to delete"); }
  };

  const monthDays = eachDayOfInterval({ start: startOfMonth(monthAnchor), end: endOfMonth(monthAnchor) });
  const isFuture = (d: Date) => isAfter(startOfDay(d), startOfDay(new Date()));
  const weekMonthCount = (habitId: string) => logs.filter((l) => l.habit_id === habitId && l.completed_date.startsWith(format(new Date(), "yyyy-MM"))).length;
  const monthCount = (habitId: string) => monthDays.filter((d) => isLogged(habitId, d)).length;

  if (loading && habits.length === 0) {
    return <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>;
  }

  const iconPicker = (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">Icon</label>
      <div className="grid grid-cols-7 gap-2" role="radiogroup" aria-label="Habit icon">
        {HABIT_ICONS.map((opt) => {
          const Ic = opt.icon;
          const selected = icon === opt.name;
          return (
            <button
              key={opt.name} type="button" role="radio" aria-checked={selected} title={opt.label} aria-label={opt.label}
              onClick={() => setIcon(selected ? null : opt.name)}
              className={`flex h-10 w-full items-center justify-center rounded-lg border transition-all ${selected ? "border-[#36d2ff] bg-[#070A14] text-[#36d2ff] shadow-[0_0_10px_rgba(54,210,255,.35)]" : "border-gray-200 bg-[#070A14] text-[#7d8e94] hover:text-[#9ceaff]"}`}
            >
              <Ic className="h-5 w-5" strokeWidth={1.75} />
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-gray-400">Tap the selected icon again to use an automatic one.</p>
    </div>
  );

  const toggleBtn = (v: "month" | "week", label: string) => (
    <button onClick={() => setView(v)} className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${view === v ? "bg-[#36d2ff] text-[#05080B]" : "text-[#9baab0] hover:text-white"}`}>{label}</button>
  );

  const todayDone = habits.filter((h) => isLogged(h.id, new Date())).length;
  const bestStreak = habits.reduce((m, h) => Math.max(m, h.streak || 0), 0);
  const elapsed = monthDays.filter((d) => !isFuture(d)).length;
  const monthTotal = habits.reduce((s, h) => s + monthCount(h.id), 0);
  const monthPct = habits.length && elapsed ? Math.round((monthTotal / (habits.length * elapsed)) * 100) : 0;

  const stat = (label: string, value: string) => (
    <div className="flex items-baseline gap-2"><span className="text-lg font-semibold text-[#ecf0e5]">{value}</span><span className="text-xs text-[#74848a]">{label}</span></div>
  );
  const actions = (habit: Habit) => (
    <div className="flex items-center justify-end opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
      <button aria-label="Edit habit" onClick={() => openEditModal(habit)} className="rounded p-1.5 text-[#74848a] hover:text-[#36d2ff]"><Edit2 className="h-3.5 w-3.5" /></button>
      <button aria-label="Delete habit" onClick={() => setDeleteHabit(habit)} className="rounded p-1.5 text-[#74848a] hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
    </div>
  );
  const dot = (habit: Habit, d: Date, size: string) => {
    const logged = isLogged(habit.id, d);
    const future = isFuture(d);
    return (
      <button
        disabled={future} onClick={() => toggleLog(habit.id, d)}
        aria-label={`${habit.name}, ${format(d, "MMM d")}, ${logged ? "completed" : "not completed"}`}
        className={`mx-auto flex ${size} items-center justify-center rounded-[22%] border transition-colors ${logged ? "border-transparent bg-[#0aa5c9] text-white" : "border-white/[0.14] bg-white/[0.03] hover:border-[#36d2ff]/60"} ${future ? "cursor-not-allowed opacity-25" : ""}`}
      >
        {logged && <Check className="h-[78%] w-[78%]" color="#ffffff" strokeWidth={4} />}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-[#ecf0e5]">Habit Tracker</h2>
        <div className="flex items-center gap-3">
          <div className="flex rounded-full border border-white/10 p-0.5">{toggleBtn("month", "Month")}{toggleBtn("week", "Week")}</div>
          <Button variant="primary" onClick={openCreateModal}><Plus className="w-4 h-4 mr-1.5" /> Add Habit</Button>
        </div>
      </div>

      {habits.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-white/[0.06] pb-5">
          {stat("done today", `${todayDone}/${habits.length}`)}
          {stat("best streak", `${bestStreak} ${bestStreak === 1 ? "day" : "days"}`)}
          {stat("this month", `${monthPct}%`)}
        </div>
      )}

      {habits.length === 0 ? (
        <EmptyState icon={Flame} title="No habits yet" description="Start building consistent habits!" actionLabel="Add Habit" onAction={openCreateModal} />
      ) : view === "month" ? (
        <div>
          <div className="mb-4 flex items-center justify-center gap-4">
            <button aria-label="Previous month" onClick={() => setMonthAnchor(addMonths(monthAnchor, -1))} className="rounded-full p-1.5 text-[#9baab0] hover:bg-white/5 hover:text-white"><ChevronLeft className="h-4 w-4" /></button>
            <p className="min-w-[130px] text-center text-sm font-semibold text-[#ecf0e5]">{format(monthAnchor, "MMMM yyyy")}</p>
            <button aria-label="Next month" onClick={() => setMonthAnchor(addMonths(monthAnchor, 1))} className="rounded-full p-1.5 text-[#9baab0] hover:bg-white/5 hover:text-white"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] table-fixed lg:min-w-0 border-separate border-spacing-0 text-[#dce1d5]" aria-label="Habit matrix for the month">
              <colgroup><col className="w-[120px] sm:w-[170px]" />{monthDays.map((d) => <col key={d.toISOString()} />)}<col className="w-[76px]" /><col className="w-[56px]" /></colgroup>
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 bg-[#090D19] pb-2 pr-2" />
                  {monthDays.map((d) => (
                    <th key={d.toISOString()} className={`pb-2 text-center text-[9px] font-medium ${isToday(d) ? "text-[#36d2ff]" : "text-[#5f6f76]"}`} title={`Week ${getISOWeek(d)}`}>
                      <div>{format(d, "EEEEE")}</div>
                      <div className={`mt-0.5 text-[10px] ${isToday(d) ? "font-bold" : ""}`}>{format(d, "d")}</div>
                    </th>
                  ))}
                  <th /><th />
                </tr>
              </thead>
              <tbody>
                {habits.map((habit) => {
                  const Ic = getHabitIcon(habit);
                  const done = monthCount(habit.id);
                  return (
                    <tr key={habit.id} className="group">
                      <td className="sticky left-0 z-10 border-t border-white/[0.05] bg-[#090D19] py-2.5 pr-2">
                        <div className="flex items-center gap-2.5"><Ic className="h-4 w-4 shrink-0 text-[#36d2ff]" strokeWidth={1.75} /><span className="block max-w-[120px] truncate text-sm font-medium text-[#dce1d5]">{habit.name}</span><span className="hidden shrink-0 items-center gap-1 sm:inline-flex"><StatusChip compact item={habit} onClick={() => patchHabit(habit, nextPatch(effectiveState(habit)))} /><LinkButton compact href={habit.link} onOpen={() => patchHabit(habit, activityPatch())} /></span></div>
                      </td>
                      {monthDays.map((d) => (
                        <td key={d.toISOString()} className={`border-t border-white/[0.05] py-2 text-center ${isToday(d) ? "bg-[#36d2ff]/[0.06]" : ""}`}>{dot(habit, d, "aspect-square w-[78%] max-w-[20px]")}</td>
                      ))}
                      <td className="border-t border-white/[0.05] py-2 pl-2 text-right"><span className="text-xs font-semibold text-[#36d2ff]">{habit.goal_days ? `${done}/${habit.goal_days}` : `${done}/${monthDays.length}`}</span><span className="ml-1 text-[10px] text-[#5f6f76]">days</span></td>
                      <td className="border-t border-white/[0.05] py-2 pl-1">{actions(habit)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full table-fixed border-separate border-spacing-0 text-[#dce1d5]" aria-label="Habits this week">
            <colgroup><col className="w-[118px] sm:w-[240px]" />{weekDays.map((d) => <col key={d.toISOString()} />)}<col className="w-[44px] sm:w-[84px]" /></colgroup>
            <thead>
              <tr>
                <th className="pb-3" />
                {weekDays.map((d) => (
                  <th key={d.toISOString()} className={`pb-3 text-center text-[10px] font-medium uppercase ${isToday(d) ? "text-[#36d2ff]" : "text-[#5f6f76]"}`}>
                    <div>{format(d, "EEE")}</div><div className={`mx-auto mt-1 flex h-6 w-6 items-center justify-center rounded-full text-xs ${isToday(d) ? "bg-[#36d2ff] font-bold text-[#05080B]" : ""}`}>{format(d, "d")}</div>
                  </th>
                ))}
                <th className="pb-3 text-center text-[10px] font-medium uppercase text-[#5f6f76]">Streak</th>
              </tr>
            </thead>
            <tbody>
              {habits.map((habit) => {
                const Ic = getHabitIcon(habit);
                return (
                  <tr key={habit.id} className="group">
                    <td className="border-t border-white/[0.05] py-3 pr-2">
                      <div className="flex items-center gap-2.5"><Ic className="h-4 w-4 shrink-0 text-[#36d2ff]" strokeWidth={1.75} /><div className="min-w-0"><p className="truncate text-sm font-medium text-[#dce1d5]">{habit.name}</p><div className="mt-0.5 flex flex-wrap gap-1.5"><StatusChip item={habit} onClick={() => patchHabit(habit, nextPatch(effectiveState(habit)))} />{habit.link ? <LinkButton href={habit.link} onOpen={() => patchHabit(habit, activityPatch())} /> : null}</div>{habit.goal_days ? <p className="text-[11px] text-[#74848a]">{weekMonthCount(habit.id)}/{habit.goal_days} days</p> : null}</div></div>
                    </td>
                    {weekDays.map((d) => <td key={d.toISOString()} className={`border-t border-white/[0.05] py-3 text-center ${isToday(d) ? "bg-[#36d2ff]/[0.06]" : ""}`}>{dot(habit, d, "h-6 w-6 sm:h-7 sm:w-7")}</td>)}
                    <td className="border-t border-white/[0.05] py-3 text-center"><span className="inline-flex items-center gap-1 text-xs font-semibold text-[#36d2ff]"><Flame className="h-3 w-3" />{habit.streak}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-[#5f6f76]">Edit or delete a habit from the Month view.</p>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingHabit ? "Edit Habit" : "Add Habit"} size="md">
        <div className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Read 30 minutes" required />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" />
          <Input label="Link (optional)" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://... (website or app link)" inputMode="url" />
          <Select label="Frequency" options={freqOptions} value={frequency} onChange={(e) => setFrequency(e.target.value)} />
          <Input label="Goal (days this month)" type="number" inputMode="numeric" min={1} max={31} value={goalDays} onChange={(e) => setGoalDays(e.target.value)} placeholder="e.g., 20" helperText="Optional. How many days this month you want to complete this habit." />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Color</label>
            <div className="flex gap-2">
              {colorOptions.map((c) => (
                <button
                  key={c} onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${color === c ? "border-gray-900 scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          {iconPicker}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>{editingHabit ? "Update" : "Create"}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteHabit} onClose={() => setDeleteHabit(null)} onConfirm={handleDelete}
        title="Delete Habit" message={`Delete "${deleteHabit?.name}"? This will remove all tracking data.`} confirmText="Delete" variant="danger" />
    </div>
  );
}
