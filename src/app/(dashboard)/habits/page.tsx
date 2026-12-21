"use client";

import { useEffect, useState, useRef } from "react";
import { Plus, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { HABIT_ICONS, getHabitIcon } from "@/lib/habit-icons";
import { Button } from "@/components/ui/Button";
import { HabitActionTrigger } from "@/components/habits/HabitActionTrigger";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatCardSkeleton } from "@/components/ui/Skeleton";
import { LinkButton } from "@/components/ui/LinkButton";
import { WeekDayCards } from "@/components/habits/WeekDayCards";
import { activityPatch } from "@/lib/work-state";
import { normalizeLink, getLocalStreakCount } from "@/lib/utils";
import type { Habit, HabitLog } from "@/types";
import { format, startOfWeek, addDays, isToday, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, isAfter, isBefore, startOfDay, getISOWeek } from "date-fns";
import toast from "react-hot-toast";
import { Flame } from "lucide-react";

const freqOptions = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const colorOptions = ["#36d2ff", "#38BDF8", "#60A5FA", "#818CF8", "#A78BFA", "#C084FC", "#E879F9", "#F472B6", "#FB7185", "#EF4444", "#FB923C", "#FBBF24", "#FDE047", "#A3E635", "#4ADE80", "#2DD4BF"];

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [streakLogs, setStreakLogs] = useState<HabitLog[]>([]);
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(n => n + 1);
  const [loadedRange, setLoadedRange] = useState("");
  const [failedRequest, setFailedRequest] = useState("");
  const [deleting, setDeleting] = useState(false);
  const pendingTicks = useRef(new Set<string>());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteHabit, setDeleteHabit] = useState<Habit | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [color, setColor] = useState("#36d2ff");
  const [icon, setIcon] = useState<string | null>(null);
  const [goalDays, setGoalDays] = useState("");
  const [link, setLink] = useState("");
  const [view, setView] = useState<"month" | "week">("month");
  const [monthAnchor, setMonthAnchor] = useState(() => startOfMonth(new Date()));

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const today = new Date();
  const rangeStart = view === "month" ? monthAnchor : (isBefore(startOfMonth(today), weekStart) ? startOfMonth(today) : weekStart);
  const rangeEnd = view === "month" ? endOfMonth(monthAnchor) : (isAfter(endOfMonth(today), weekDays[6]) ? endOfMonth(today) : weekDays[6]);
  const range = `startDate=${format(rangeStart, "yyyy-MM-dd")}&endDate=${format(rangeEnd, "yyyy-MM-dd")}`;
  const streakRange = `startDate=${format(addDays(today, -84), "yyyy-MM-dd")}&endDate=${format(today, "yyyy-MM-dd")}`;
  const requestKey = `${range}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();
    async function read<T>(path: string): Promise<T> {
      const response = await fetch(path, { signal: controller.signal });
      if (!response.ok) throw new Error("Habit data unavailable");
      return response.json();
    }
    async function load() {
      try {
        const [items, days, streak] = await Promise.all([
          read<Habit[]>("/api/habits"),
          read<HabitLog[]>(`/api/habits/logs?${range}`),
          read<HabitLog[]>(`/api/habits/logs?${streakRange}`),
        ]);
        if (controller.signal.aborted) return;
        setHabits(items);
        setLogs(days);
        setStreakLogs(streak);
        setLoadedRange(range);
        setFailedRequest("");
      } catch {
        if (!controller.signal.aborted) setFailedRequest(requestKey);
      }
    }
    void load();
    return () => controller.abort();
  }, [range, streakRange, requestKey]);

  const isLogged = (habitId: string, date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return logs.some((l) => l.habit_id === habitId && l.completed_date === dateStr);
  };

  const toggleLog = async (habitId: string, date: Date) => {
    if (isAfter(startOfDay(date), startOfDay(new Date()))) return;
    const dateStr = format(date, "yyyy-MM-dd");
    const logged = isLogged(habitId, date);
    const key = `${habitId}:${dateStr}`;
    if (pendingTicks.current.has(key)) return;
    pendingTicks.current.add(key);
    const entry = logs.find(l => l.habit_id === habitId && l.completed_date === dateStr)
      ?? { id: key, habit_id: habitId, user_id: "", completed_date: dateStr, created_at: new Date().toISOString() };
    function withTick(rows: HabitLog[], checked: boolean) {
      const others = rows.filter(l => l.habit_id !== habitId || l.completed_date !== dateStr);
      return checked ? [...others, entry] : others;
    }
    setLogs(rows => withTick(rows, !logged));
    setStreakLogs(rows => withTick(rows, !logged));
    try {
      const res = await fetch(`/api/habits/${habitId}/log`, {
        method: logged ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: dateStr }),
      });
      if (!res.ok) throw new Error("Save failed");
    } catch {
      setLogs(rows => withTick(rows, logged));
      setStreakLogs(rows => withTick(rows, logged));
      toast.error("Failed to update");
    } finally {
      pendingTicks.current.delete(key);
      if (pendingTicks.current.size === 0) refresh();
    }
  };

  const patchHabit = async (h: Habit, patch: Record<string, unknown>) => {
    setHabits((prev) => prev.map((x) => (x.id === h.id ? ({ ...x, ...patch } as Habit) : x)));
    try { await fetch(`/api/habits/${h.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }); } catch { toast.error("Failed to update status"); }
  };

  const openCreateModal = () => {
    setEditingHabit(null); setName(""); setDescription(""); setFrequency("daily"); setColor("#36d2ff"); setIcon(null); setGoalDays(""); setLink("");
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
    if (link.trim() && !normalizeLink(link)) return toast.error("Enter a valid link (website like https://example.com, or an app link)");
    setSaving(true);
    try {
      const body = { name, description: description || null, frequency, color, icon, goal_days: goalNum, link: normalizeLink(link) };
      const res = editingHabit
        ? await fetch(`/api/habits/${editingHabit.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await fetch("/api/habits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { toast.success(editingHabit ? "Habit updated" : "Habit created"); setModalOpen(false); refresh(); }
      else { const err = await res.json().catch(() => null); toast.error(err?.error?.includes("goal_days") ? "Goal column missing in database. Run the goal_days migration." : "Failed to save"); }
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteHabit || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/habits/${deleteHabit.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Habit deleted"); setDeleteHabit(null); refresh();
    } catch { toast.error("Failed to delete habit. Please try again."); }
    finally { setDeleting(false); }
  };

  const monthDays = eachDayOfInterval({ start: startOfMonth(monthAnchor), end: endOfMonth(monthAnchor) });
  const isFuture = (d: Date) => isAfter(startOfDay(d), startOfDay(new Date()));
  const monthCount = (habitId: string) => monthDays.filter((d) => isLogged(habitId, d)).length;

  const loadFailed = failedRequest === requestKey;
  const ready = !loadFailed && loadedRange === range;

  const iconPicker = (
    <div>
      <label className="block text-sm font-medium text-[var(--text-2)] mb-1.5">Icon</label>
      <div className="grid grid-cols-7 gap-2" role="radiogroup" aria-label="Habit icon">
        {HABIT_ICONS.map((opt) => {
          const Ic = opt.icon;
          const selected = icon === opt.name;
          return (
            <button
              key={opt.name} type="button" role="radio" aria-checked={selected} title={opt.label} aria-label={opt.label}
              onClick={() => setIcon(selected ? null : opt.name)}
              className={`flex h-10 w-full items-center justify-center rounded-lg border transition-all ${selected ? "border-[var(--accent)] bg-[var(--surface-sunk)] text-[var(--accent)] shadow-[0_0_10px_rgba(54,210,255,.35)]" : "border-[var(--border)] bg-[var(--surface-sunk)] text-[var(--text-muted-3)] hover:text-[var(--accent-tint)]"}`}
            >
              <Ic className="h-5 w-5" strokeWidth={1.75} />
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-[var(--text-muted)]">Tap the selected icon again to use an automatic one.</p>
    </div>
  );

  const tabBtn = (v: "month" | "week", label: string) => (
    <button onClick={() => setView(v)} className={`-mb-px border-b-2 px-1 pb-2.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors ${view === v ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--text-4)] hover:text-[var(--text-white)]"}`}>{label}</button>
  );

  const streakOf = (habitId: string) => getLocalStreakCount(streakLogs.filter((l) => l.habit_id === habitId).map((l) => l.completed_date));
  const bestStreak = habits.reduce((m, h) => Math.max(m, streakOf(h.id)), 0);
  const elapsed = monthDays.filter((d) => !isFuture(d)).length;
  const monthTotal = habits.reduce((s, h) => s + monthCount(h.id), 0);
  const monthPct = habits.length && elapsed ? Math.round((monthTotal / (habits.length * elapsed)) * 100) : 0;
  const goalPct = (h: Habit) => {
    const done = monthCount(h.id);
    const base = h.goal_days && h.goal_days > 0 ? h.goal_days : (isFuture(endOfMonth(monthAnchor)) ? elapsed : monthDays.length);
    return base ? Math.min(100, Math.round((done / base) * 100)) : 0;
  };
  const statBlock = (label: string, value: React.ReactNode, color = "text-[var(--text)]") => (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">{label}</p>
      <p className={`mt-1 flex items-center gap-1.5 text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
  const dot = (habit: Habit, d: Date, size: string) => {
    const logged = isLogged(habit.id, d);
    const future = isFuture(d);
    const c = habit.color || "#36d2ff";
    return (
      <button
        aria-pressed={logged} disabled={future} onClick={() => toggleLog(habit.id, d)}
        aria-label={`${habit.name}, ${format(d, "MMM d")}, ${logged ? "completed" : "not completed"}`}
        className={`mx-auto flex ${size} items-center justify-center rounded-[22%] border transition-colors ${logged ? "" : "border-[color-mix(in_srgb,var(--line)_12%,transparent)] bg-[color-mix(in_srgb,var(--line)_2%,transparent)] hover:border-[var(--accent)]/50"} ${future ? "cursor-not-allowed opacity-25" : ""}`}
        style={logged ? { borderColor: `var(--habit-check, ${c}CC)`, backgroundColor: `var(--habit-check, ${c}12)` } : undefined}
      >
        {logged && <Check className="h-[72%] w-[72%]" color={c} strokeWidth={3.5} />}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-[var(--text)]">Habit Tracker</h2>
        <Button variant="primary" onClick={openCreateModal}><Plus className="w-4 h-4 mr-1.5" /> Add Habit</Button>
      </div>

      <div className="flex gap-6 border-b border-[color-mix(in_srgb,var(--line)_8%,transparent)]">
        {tabBtn("month", "Monthly")}{tabBtn("week", "Weekly")}
      </div>

      {ready && habits.length > 0 && (
        <div className="habit-stats grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 sm:gap-x-10">
          {statBlock(`${format(monthAnchor, "MMMM")} completion`, `${monthPct}%`, "text-[var(--accent)]")}
          {statBlock("Day streak", <><Flame className="h-4 w-4 text-[var(--orange)]" />{bestStreak}</>)}
          {statBlock("Checks this month", monthTotal)}
          {statBlock("Active habits", habits.length, "text-[var(--mint)]")}
        </div>
      )}

      {view === "month" && habits.length > 0 && (
        <div className="mb-4 flex items-center justify-center gap-4">
            <button aria-label="Previous month" onClick={() => setMonthAnchor(addMonths(monthAnchor, -1))} className="rounded-full p-1.5 text-[var(--text-4)] hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--text-white)]"><ChevronLeft className="h-4 w-4" /></button>
            <p className="min-w-[130px] text-center text-sm font-semibold text-[var(--text)]">{format(monthAnchor, "MMMM yyyy")}</p>
            <button aria-label="Next month" onClick={() => setMonthAnchor(addMonths(monthAnchor, 1))} className="rounded-full p-1.5 text-[var(--text-4)] hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--text-white)]"><ChevronRight className="h-4 w-4" /></button>
          </div>
      )}

      {loadFailed ? (
        <div className="space-y-3"><p role="alert">Could not load your habits. Please try again.</p>
          <Button variant="secondary" onClick={refresh}>Retry</Button></div>
      ) : !ready ? (
        <div className="space-y-4">{Array.from({ length: 4 }, (_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : habits.length === 0 ? (
        <EmptyState icon={Flame} title="No habits yet" description="Start building consistent habits!" actionLabel="Add Habit" onAction={openCreateModal} />
      ) : view === "month" ? (
        <div className="habit-matrix">
          <div className="max-w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[1050px] table-fixed border-separate border-spacing-0 text-[var(--text-soft)]" aria-label="Habit matrix for the month">
              <colgroup><col className="w-[140px] sm:w-[196px]" /><col className="w-[40px] sm:w-[46px]" />{monthDays.map((d) => <col key={d.toISOString()} />)}<col className="w-[64px] sm:w-[76px]" /></colgroup>
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 bg-[var(--bg)] pb-2 pr-2" />
                  <th className="pb-2 pr-1 text-right text-[9px] font-medium uppercase tracking-wider text-[var(--text-dim)]">Goal</th>
                  {monthDays.map((d) => (
                    <th key={d.toISOString()} className={`pb-2 text-center text-[9px] font-medium ${isToday(d) ? "text-[var(--accent)]" : "text-[var(--text-dim)]"}`} title={`Week ${getISOWeek(d)}`}>
                      <div>{format(d, "EEEEE")}</div>
                      <div className={`mt-0.5 text-[10px] ${isToday(d) ? "font-bold" : ""}`}>{format(d, "dd")}</div>
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {habits.map((habit, idx) => {
                  const Ic = getHabitIcon(habit);
                  const done = monthCount(habit.id);
                  return (
                    <tr key={habit.id} className="group">
                      <td className="sticky left-0 z-10 border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] bg-[var(--bg)] py-2.5 pr-2">
                        <div className="flex items-center gap-1.5">
                          <HabitActionTrigger habit={habit} onEdit={openEditModal} onDelete={setDeleteHabit} className="flex min-w-0 items-center gap-1.5 text-left">
                            <span className="hidden sm:block w-4 shrink-0 text-[10px] font-medium text-[var(--text-dim)]">{String(idx + 1).padStart(2, "0")}</span>
                            <Ic className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
                            <span className="block min-w-0 break-words text-xs sm:text-sm font-medium text-[var(--text-soft)]">{habit.name}</span>
                          </HabitActionTrigger>
                          <span className="inline-flex shrink-0 items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                            <LinkButton compact href={habit.link} onOpen={() => patchHabit(habit, activityPatch())} />
                          </span>
                        </div>
                      </td>
                      <td className="border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] py-2 pr-1 text-right"><span className="text-[11px] font-semibold text-[color-mix(in_srgb,var(--accent)_90%,transparent)]">{goalPct(habit)}%</span></td>
                      {monthDays.map((d) => (
                        <td key={d.toISOString()} className={`border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] py-2 text-center ${isToday(d) ? "bg-[color-mix(in_srgb,var(--accent)_6%,transparent)]" : ""}`}>{dot(habit, d, "aspect-square w-[78%] max-w-[22px]")}</td>
                      ))}
                      <td className="border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] py-2 pl-2 text-right"><span className="text-xs font-semibold text-[var(--accent)]">{habit.goal_days ? `${done}/${habit.goal_days}` : `${done}/${monthDays.length}`}</span><span className="ml-1 text-[10px] text-[var(--text-dim)]">days</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[10px] text-[var(--text-dim)] xl:hidden">Swipe to see more days. Hold a habit name for actions.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <WeekDayCards habits={habits} weekDays={weekDays} isLogged={isLogged} isFuture={isFuture} onToggle={toggleLog} onEdit={openEditModal} onDelete={setDeleteHabit} />
          <p className="text-xs text-[var(--text-dim)] sm:hidden">Tap a habit to tick it. Hold for actions.</p>
          <p className="hidden text-xs text-[var(--text-dim)] sm:block">Click a day card to open its full list. Hold a habit name for actions.</p>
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
            <label className="block text-sm font-medium text-[var(--text-2)] mb-1.5">Color</label>
            <div className="grid grid-cols-8 gap-x-2.5 gap-y-3.5">
              {(colorOptions.includes(color) ? colorOptions : [color, ...colorOptions]).map((c) => (
                <button
                  key={c} onClick={() => setColor(c)}
                  aria-label={`Color ${c}`} aria-pressed={color === c}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all sm:h-8 sm:w-8 ${color === c ? "scale-110 border-[var(--ring-select)] shadow-[0_0_0_2px_color-mix(in_srgb,var(--line)_25%,transparent)]" : "border-transparent hover:scale-105"}`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check className="h-4 w-4" color="#090D19" strokeWidth={3.5} />}
                </button>
              ))}
            </div>
          </div>
          {iconPicker}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>{editingHabit ? "Save changes" : "Create"}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteHabit} loading={deleting} onClose={() => { if (!deleting) setDeleteHabit(null); }} onConfirm={handleDelete}
        title="Delete habit" itemName={deleteHabit?.name} note="This can't be undone. Its tracking history goes with it." confirmText="Delete" variant="danger" />
    </div>
  );
}
