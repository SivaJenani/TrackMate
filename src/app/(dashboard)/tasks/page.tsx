"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { DatePicker } from "@/components/ui/DatePicker";
import { SearchInput } from "@/components/ui/SearchInput";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatDate, getDaysUntil, normalizeLink, getLocalStreakCount } from "@/lib/utils";
import { LinkButton } from "@/components/ui/LinkButton";
import { StatusChip } from "@/components/ui/StatusChip";
import { activityPatch, nextPatch, effectiveState } from "@/lib/work-state";
import { format, addDays } from "date-fns";
import { useDebounce } from "@/hooks/useDebounce";
import { getHabitIcon } from "@/lib/habit-icons";
import type { Task, TaskStatus, TaskPriority, Habit, HabitLog } from "@/types";
import toast from "react-hot-toast";

const statusTabs = [
  { value: "all", label: "All" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

const priorityOptions = [
  { value: "all", label: "All priority" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const statusFormOptions = [
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

const priorityFormOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];


// Hand-drawn style icons, redrawn as SVG after her "90 Mini Icons" sheet (round caps, slightly uneven strokes).
const SKETCH: Record<string, string> = {
  plus: "M12 4.8c.1 4.8-.1 9.6 0 14.4 M4.8 12.1c4.8-.2 9.6.1 14.4-.1",
  done: "M4.6 12.8c1.6 1.4 3.2 3.2 4.7 5.2 3-5.4 6.3-8.8 10.1-12.2",
  calendar: "M4.2 6.6c4-.3 11.4-.3 15.6 0l.2 12.9c-5.2.4-10.5.3-15.8 0z M4.2 10.6h15.8 M8 4.2v3.6 M16 4.2v3.6 M8 14.2h.1 M12 14.2h.1 M16 14.2h.1",
  clock: "M12 20.2a7.6 7.6 0 10-.1-15.2 7.6 7.6 0 00.1 15.2z M12 8.6v3.7l2.6 1.6 M5.2 4.2L3.4 6 M18.8 4.2L20.6 6",
  pencil: "M4.4 19.8l.9-4.2L16.2 4.6c.6-.6 1.6-.6 2.2 0l1 1c.6.6.6 1.6 0 2.2L8.5 18.9z M14.4 6.5l3.2 3.2",
  trash: "M5.2 7.2c4.6.2 9.2.2 13.8 0 M9.4 7V4.8c1.7-.1 3.4-.1 5.1 0V7 M6.6 7.4l.8 12.3c3.1.3 6.1.3 9.2 0l.8-12.3 M10.2 10.6v6 M13.9 10.6v6",
  homework: "M6.2 3.6c3.1-.1 6.2 0 9.3 0L19 7.1l-.1 13.3c-4.2.2-8.5.2-12.7 0z M15.4 3.7v3.6c1.1.1 2.3.1 3.5 0 M9.2 11.2h6.8 M9.2 14.2h6.8 M9.2 17.2h4.4",
};
type SketchName = keyof typeof SKETCH;

function SketchIcon({ name, className = "h-4 w-4" }: { name: SketchName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={SKETCH[name]} />
    </svg>
  );
}

const priorityColor: Record<string, string> = { high: "#36d2ff", medium: "#7f9cff", low: "#64748b" };
const statusLabel: Record<string, string> = { todo: "To Do", in_progress: "In Progress", completed: "Completed" };

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTask, setDeleteTask] = useState<Task | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [category, setCategory] = useState("");
  const [deadline, setDeadline] = useState("");
  const [plannedToday, setPlannedToday] = useState(false);
  const [link, setLink] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  // Today blueprint
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickAdding, setQuickAdding] = useState(false);
  const todayTasks = tasks.filter((t) => t.planned_for === todayStr);
  const carriedOver = tasks.filter((t) => t.status !== "completed" && t.planned_for && t.planned_for < todayStr);
  const tomorrowStr = format(addDays(new Date(), 1), "yyyy-MM-dd");
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setClock(new Date()), 30000); return () => clearInterval(id); }, []);
  const eveningNow = clock.getHours() >= 20;
  const todayLeft = todayTasks.filter((t) => t.status !== "completed");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const fetchHabits = useCallback(async () => {
    try {
      const day = format(new Date(), "yyyy-MM-dd");
      const streakStart = format(addDays(new Date(), -84), "yyyy-MM-dd");
      const [h, l] = await Promise.all([fetch("/api/habits"), fetch(`/api/habits/logs?startDate=${streakStart}&endDate=${day}`)]);
      if (h.ok) setHabits(await h.json());
      if (l.ok) setHabitLogs(await l.json());
    } catch (err) { console.error(err); }
  }, []);
  useEffect(() => { fetchHabits(); }, [fetchHabits]);
  const planHabits = habits;
  const habitDone = (id: string) => habitLogs.some((l) => l.habit_id === id && l.completed_date === todayStr);
  const habitStreak = (id: string) => getLocalStreakCount(habitLogs.filter((l) => l.habit_id === id).map((l) => l.completed_date));
  const habitLastDone = (id: string): string | null => { const days = habitLogs.filter((l) => l.habit_id === id).map((l) => l.completed_date).sort(); return days.length ? days[days.length - 1] : null; };
  const toggleHabit = async (h: Habit) => {
    const logged = habitDone(h.id);
    // optimistic update, then sync
    setHabitLogs((prev) => logged ? prev.filter((l) => !(l.habit_id === h.id && l.completed_date === todayStr)) : [...prev, { id: `tmp-${h.id}`, habit_id: h.id, user_id: h.user_id, completed_date: todayStr, created_at: new Date().toISOString() }]);
    try {
      const res = await fetch(`/api/habits/${h.id}/log`, { method: logged ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: todayStr }) });
      if (!res.ok) throw new Error();
    } catch { toast.error("Failed to update habit"); }
    fetchHabits();
  };
  const setPlanned = async (task: Task, on: boolean) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planned_for: on ? todayStr : null }) });
      if (res.ok) fetchTasks(); else toast.error("Failed to update plan");
    } catch { toast.error("Failed to update plan"); }
  };
  const movePlan = async (list: Task[], date: string | null) => { await Promise.all(list.map((t) => fetch(`/api/tasks/${t.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planned_for: date }) }))); fetchTasks(); };
  const patchTask = async (task: Task, patch: Record<string, unknown>) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? ({ ...t, ...patch } as Task) : t)));
    try { await fetch(`/api/tasks/${task.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }); } catch { toast.error("Failed to update status"); }
  };
  const patchHabit = async (h: Habit, patch: Record<string, unknown>) => {
    setHabits((prev) => prev.map((x) => (x.id === h.id ? ({ ...x, ...patch } as Habit) : x)));
    try { await fetch(`/api/habits/${h.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }); } catch { toast.error("Failed to update status"); }
  };
  const tasksDone = todayTasks.filter((t) => t.status === "completed").length;
  const habitsDoneCount = planHabits.filter((h) => habitDone(h.id)).length;
  const todayDone = tasksDone + habitsDoneCount;
  const planTotal = todayTasks.length + planHabits.length;

  const addToday = async () => {
    const t = quickTitle.trim();
    if (!t) return;
    setQuickAdding(true);
    try {
      const res = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: t, status: "todo", priority: "medium", planned_for: todayStr }) });
      if (res.ok) { setQuickTitle(""); fetchTasks(); } else toast.error("Failed to add");
    } catch { toast.error("Failed to add"); }
    finally { setQuickAdding(false); }
  };

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (priorityFilter !== "all") params.set("priority", priorityFilter);
      if (debouncedSearch) params.set("search", debouncedSearch);
      params.set("sortBy", "created_at");
      params.set("sortOrder", "desc");

      const res = await fetch(`/api/tasks?${params}`);
      if (res.ok) setTasks(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, debouncedSearch]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle(""); setDescription(""); setStatus("todo"); setPriority("medium"); setCategory(""); setDeadline(""); setPlannedToday(false); setLink("");
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title); setDescription(task.description || ""); setStatus(task.status); setPriority(task.priority);
    setCategory(task.category || ""); setDeadline(task.deadline ? task.deadline.split("T")[0] : ""); setPlannedToday(task.planned_for === todayStr); setLink(task.link || "");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) return toast.error("Title is required");
    const cleanLink = normalizeLink(link);
    if (link.trim() && !cleanLink) return toast.error("Enter a valid link (website like https://example.com, or an app link)");
    setSaving(true);
    try {
      const body = { title, description: description || null, status, priority, category: category || null, deadline: deadline || null, link: cleanLink, planned_for: plannedToday ? todayStr : (editingTask?.planned_for === todayStr ? null : editingTask?.planned_for ?? null) };
      const res = editingTask
        ? await fetch(`/api/tasks/${editingTask.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

      if (res.ok) {
        toast.success(editingTask ? "Task updated" : "Task created");
        setModalOpen(false);
        fetchTasks();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to save");
      }
    } catch { toast.error("Failed to save task"); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTask) return;
    try {
      const res = await fetch(`/api/tasks/${deleteTask.id}`, { method: "DELETE" });
      if (res.ok) { toast.success("Task deleted"); setDeleteTask(null); fetchTasks(); }
    } catch { toast.error("Failed to delete"); }
  };

  const toggleStatus = async (task: Task) => {
    const newStatus = task.status === "completed" ? "todo" : "completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
      if (res.ok) fetchTasks();
    } catch { toast.error("Failed to update"); }
  };

  const openCount = tasks.filter((t) => t.status !== "completed").length;
  const overdueCount = tasks.filter((t) => t.deadline && t.status !== "completed" && getDaysUntil(t.deadline) < 0).length;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-[#f0f2e9]">My Tasks</h2>
          <p className="mt-1 text-sm text-[#86969c]">
            {openCount} open{overdueCount > 0 && <span className="text-red-400"> · {overdueCount} overdue</span>}
          </p>
        </div>
        <Button variant="primary" onClick={openCreateModal}><SketchIcon name="plus" className="mr-1.5 h-4 w-4" /> Add Task</Button>
      </div>

      <section className="rounded-2xl border border-white/[0.08] bg-[#0F1424] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#f0f2e9]">Today&apos;s Plan</h3>
            <p className="mt-0.5 text-xs text-[#86969c]">{format(new Date(), "EEEE, MMM d")}</p>
          </div>
          <span className="text-sm font-semibold text-[#36d2ff]">{todayDone}/{planTotal} done</span>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); addToday(); }} className="mt-3 flex gap-2">
          <input value={quickTitle} onChange={(e) => setQuickTitle(e.target.value)} placeholder="Add something to do today..." className="min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[#090D19] px-3.5 py-2 text-sm text-[#f0f2e9] placeholder-[#5f6e74] focus:border-[#36d2ff] focus:outline-none" />
          <Button variant="primary" type="submit" loading={quickAdding}>Add</Button>
        </form>
        {todayTasks.length === 0 ? (
          <p className="mt-3 text-sm text-[#86969c]">No tasks picked for today yet. Use &quot;+ Today&quot; on any task below, or type one above.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {todayTasks.map((task) => {
              const done = task.status === "completed";
              return (
                <li key={task.id} className="group flex items-center gap-3 py-2.5">
                  <button onClick={() => toggleStatus(task)} aria-label={done ? "Mark as not completed" : "Mark as completed"} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${done ? "border-[#36d2ff] bg-[#36d2ff] text-[#05080B]" : "border-white/25 hover:border-[#36d2ff]"}`}>{done && <SketchIcon name="done" className="h-3.5 w-3.5" />}</button>
                  <div className="min-w-0 flex-1">
                    <span className={`block break-words text-sm ${done ? "text-[#74848a] line-through" : "text-[#f0f2e9]"}`}>{task.title}</span>
                    {(!done || task.link) && (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {!done && <StatusChip item={task} onClick={() => patchTask(task, nextPatch(effectiveState(task)))} />}
                        <LinkButton className="sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100" href={task.link} onOpen={() => patchTask(task, activityPatch())} />
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold capitalize" style={{ color: done ? "#74848a" : priorityColor[task.priority] }}>{task.priority}</span>
                  <button onClick={() => setPlanned(task, false)} aria-label="Remove from today" className="shrink-0 rounded-md p-1 text-[#86969c] hover:text-red-400"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
                </li>
              );
            })}
          </ul>
        )}
        {planHabits.length > 0 && (
          <div className="mt-4 border-t border-white/[0.08] pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#86969c]">Habits · {habitsDoneCount}/{planHabits.length}</p>
            <ul className="mt-1 divide-y divide-white/[0.06]">
              {planHabits.map((h) => {
                const done = habitDone(h.id);
                const Ic = getHabitIcon(h);
                return (
                  <li key={h.id} className="group flex items-center gap-3 py-2.5">
                    <button onClick={() => toggleHabit(h)} aria-label={done ? "Mark habit as not done" : "Mark habit as done"} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${done ? "border-transparent bg-[#0aa5c9] text-white" : "border-white/25 hover:border-[#36d2ff]"}`}>{done && <SketchIcon name="done" className="h-3.5 w-3.5" />}</button>
                    <Ic className="h-4 w-4 shrink-0 text-[#36d2ff]" />
                    <div className="min-w-0 flex-1">
                      <span className={`block break-words text-sm ${done ? "text-[#74848a] line-through" : "text-[#f0f2e9]"}`}>{h.name}</span>
                      {(!done || h.link || habitStreak(h.id) >= 2) && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {(!done || habitStreak(h.id) >= 2) && <StatusChip item={h} streak={habitStreak(h.id)} lastDone={habitLastDone(h.id)} onClick={() => patchHabit(h, nextPatch(effectiveState(h)))} />}
                          <LinkButton className="sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100" href={h.link} onOpen={() => patchHabit(h, activityPatch())} />
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {eveningNow && todayLeft.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#36d2ff]/20 bg-[#36d2ff]/[0.06] px-3.5 py-2.5 text-xs text-[#9ceaff]">
            <span>{todayLeft.length} task{todayLeft.length > 1 ? "s" : ""} not finished today.</span>
            <button onClick={() => movePlan(todayLeft, tomorrowStr)} className="font-semibold text-[#36d2ff] hover:underline">Move to tomorrow</button>
          </div>
        )}
        {carriedOver.length > 0 && (
          <div className="mt-4 border-t border-white/[0.08] pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-red-400">Couldn&apos;t complete earlier · {carriedOver.length}</p>
            <ul className="mt-1 divide-y divide-white/[0.06]">
              {carriedOver.map((task) => (
                <li key={task.id} className="group flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm text-[#f0f2e9]">{task.title}</p>
                    <p className="text-xs text-red-400">Not completed on {format(new Date(`${task.planned_for}T00:00:00`), "EEE, MMM d")}</p>
                  </div>
                  <button onClick={() => setPlanned(task, true)} className="shrink-0 rounded-full border border-[#36d2ff]/50 px-2.5 py-1 text-xs font-medium text-[#36d2ff] hover:bg-[#36d2ff]/10">Move to today</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="min-w-0 flex-1"><SearchInput value={search} onChange={setSearch} placeholder="Search tasks..." className="w-full" /></div>
          <div className="sm:w-44"><Select options={priorityOptions} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} /></div>
        </div>
        <div className="flex gap-5 overflow-x-auto border-b border-white/[0.08] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {statusTabs.map((t) => {
            const active = statusFilter === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setStatusFilter(t.value)}
                aria-pressed={active}
                className={`-mb-px shrink-0 border-b-2 pb-2.5 text-sm font-medium transition-colors ${active ? "border-[#36d2ff] text-[#36d2ff]" : "border-transparent text-[#86969c] hover:text-white"}`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#0F1424]">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[68px] animate-pulse" />)}
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#36d2ff]/10 text-[#36d2ff]"><SketchIcon name="homework" className="h-6 w-6" /></span>
          <div>
            <p className="text-sm font-semibold text-[#f0f2e9]">No tasks found</p>
            <p className="mt-1 text-xs text-[#86969c]">Create your first task to get started!</p>
          </div>
          <Button variant="primary" onClick={openCreateModal}><SketchIcon name="plus" className="mr-1.5 h-4 w-4" /> Add Task</Button>
        </div>
      ) : (
        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0F1424]">
          <AnimatePresence initial={false}>
            {tasks.map((task) => {
              const done = task.status === "completed";
              const overdue = !!task.deadline && !done && getDaysUntil(task.deadline) < 0;
              const meta: React.ReactNode[] = [];
              if (task.planned_for === todayStr) meta.push(<span key="t" className="inline-flex items-center gap-1 font-medium text-[#36d2ff]"><span className="h-1.5 w-1.5 rounded-full bg-[#36d2ff]" />Today</span>);
              if (task.status === "completed") meta.push(<span key="s">{statusLabel[task.status]}</span>);
              if (task.category) meta.push(<span key="c">{task.category}</span>);
              if (task.deadline) meta.push(<span key="d" className={`inline-flex items-center gap-1 font-medium ${overdue ? "text-red-400" : "text-[#dce1d5]"}`}><SketchIcon name={overdue ? "clock" : "calendar"} className="h-3.5 w-3.5" />{overdue ? "Overdue " : "Due "}{formatDate(task.deadline)}</span>);
              if (!done) meta.push(<StatusChip key="st" item={task} onClick={() => patchTask(task, nextPatch(effectiveState(task)))} />);
              if (task.link) meta.push(<LinkButton key="l" className="sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100" href={task.link} onOpen={() => patchTask(task, activityPatch())} />);
              return (
                <motion.li key={task.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="group flex items-center gap-3 border-l-2 px-4 py-4 transition-colors hover:bg-white/[0.02] sm:px-5" style={{ borderLeftColor: done ? "transparent" : priorityColor[task.priority] ?? "transparent" }}>
                  <button
                    onClick={() => toggleStatus(task)}
                    aria-label={done ? "Mark as not completed" : "Mark as completed"}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${done ? "border-[#36d2ff] bg-[#36d2ff] text-[#05080B]" : "border-white/25 hover:border-[#36d2ff]"}`}
                  >
                    {done && <SketchIcon name="done" className="h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p onClick={() => { if (!done) patchTask(task, activityPatch()); }} className={`cursor-default break-words text-base font-semibold sm:truncate ${done ? "text-[#74848a] line-through" : "text-[#f0f2e9]"}`}>{task.title}</p>
                    {task.description && <p className="mt-0.5 truncate text-xs text-[#86969c]">{task.description}</p>}
                    {meta.length > 0 && (
                      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[#aebbc0]">
                        {meta.map((m, i) => <span key={i}>{m}</span>)}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs font-semibold capitalize max-sm:hidden" style={{ color: done ? "#74848a" : priorityColor[task.priority] ?? "#9baab0" }}>{task.priority}</span>
                  {!done && (
                    <button onClick={() => setPlanned(task, task.planned_for !== todayStr)} aria-label={task.planned_for === todayStr ? "Remove from today" : "Add to today"} className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${task.planned_for === todayStr ? "border-[#36d2ff] bg-[#36d2ff]/15 text-[#36d2ff]" : "border-white/15 text-[#86969c] hover:border-[#36d2ff] hover:text-[#36d2ff]"}`}>{task.planned_for === todayStr ? "Today ✓" : "+ Today"}</button>
                  )}
                  <div className="flex shrink-0 items-center sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                    <button onClick={() => openEditModal(task)} aria-label="Edit task" className="rounded-lg p-1.5 text-[#86969c] hover:text-[#36d2ff]"><SketchIcon name="pencil" className="h-[18px] w-[18px]" /></button>
                    <button onClick={() => setDeleteTask(task)} aria-label="Delete task" className="rounded-lg p-1.5 text-[#86969c] hover:text-red-400"><SketchIcon name="trash" className="h-[18px] w-[18px]" /></button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingTask ? "Edit Task" : "Create Task"} size="md">
        <div className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" required />
          <Input label="Link (optional)" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://... (website or app link)" inputMode="url" />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Task description (optional)" />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Status" options={statusFormOptions} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} />
            <Select label="Priority" options={priorityFormOptions} value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Work" />
            <DatePicker label="Deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#86969c]">Quick:</span>
            {[{ l: "Today", v: todayStr }, { l: "Tomorrow", v: format(addDays(new Date(), 1), "yyyy-MM-dd") }, { l: "Next week", v: format(addDays(new Date(), 7), "yyyy-MM-dd") }, { l: "No deadline", v: "" }].map((c) => {
              const on = deadline === c.v;
              return <button key={c.l} type="button" onClick={() => setDeadline(c.v)} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${on ? "border-[#36d2ff] bg-[#36d2ff]/15 text-[#36d2ff]" : "border-gray-200 text-gray-500 hover:border-[#36d2ff] hover:text-[#36d2ff]"}`}>{c.l}</button>;
            })}
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-300">
            <input type="checkbox" checked={plannedToday} onChange={(e) => setPlannedToday(e.target.checked)} className="h-4 w-4 accent-[#36d2ff]" />
            Add to Today&apos;s Plan
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>{editingTask ? "Update" : "Create"}</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTask}
        onClose={() => setDeleteTask(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTask?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
