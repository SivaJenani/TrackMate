"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { EditButton } from "@/components/ui/EditButton";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { DatePicker } from "@/components/ui/DatePicker";
import { TimePicker } from "@/components/ui/TimePicker";
import { SearchInput } from "@/components/ui/SearchInput";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatDate, getDaysUntil, normalizeLink } from "@/lib/utils";
import { LinkButton } from "@/components/ui/LinkButton";
import { StatusChip } from "@/components/ui/StatusChip";
import ColorSwatches from "@/components/ui/ColorSwatches";
import { activityPatch, nextPatch, effectiveState } from "@/lib/work-state";
import { format, addDays } from "date-fns";
import { useDebounce } from "@/hooks/useDebounce";
import { getHabitIcon } from "@/lib/habit-icons";
import { getTodayHabits, setHabitToday, onTodayPlanChange, clearTodayPlan } from "@/lib/today-plan";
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
  const [color, setColor] = useState<string | null>(null);
  const [category, setCategory] = useState("");
  const [deadline, setDeadline] = useState("");
  const [remindDate, setRemindDate] = useState("");
  const [remindTime, setRemindTime] = useState("");
  const [plannedToday, setPlannedToday] = useState(false);
  const [quickDeadline, setQuickDeadline] = useState("");
  const [link, setLink] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  // Today blueprint
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickAdding, setQuickAdding] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [habitError, setHabitError] = useState<string | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitDoneIds, setHabitDoneIds] = useState<string[]>([]);
  const [localPlannedIds, setLocalPlannedIds] = useState<string[]>([]);
  // Set the moment she taps, so the row and the count move before the write lands.
  const [optimisticPlan, setOptimisticPlan] = useState<Record<string, boolean>>({});
  const [habitPickerOpen, setHabitPickerOpen] = useState(false);
  // Due today or already overdue is today's work: it shows in today's list even when
  // it was never pulled in by hand. Only tasks due after today sit in Later.
  const dueByToday = (t: Task) => !!t.deadline && getDaysUntil(t.deadline) <= 0;
  const todayTasks = tasks.filter((t) => t.planned_for === todayStr || (t.status !== "completed" && dueByToday(t))).sort((a, b) => {
    const ad = a.status === "completed" ? 1 : 0;
    const bd = b.status === "completed" ? 1 : 0;
    if (ad !== bd) return ad - bd;
    const av = a.deadline ? getDaysUntil(a.deadline) : 9999;
    const bv = b.deadline ? getDaysUntil(b.deadline) : 9999;
    if (av !== bv) return av - bv;
    return a.title.localeCompare(b.title);
  });
  // habits.planned_for wins when the column exists; the per-day browser store is the fallback
  const dbHasPlan = habits.some((h) => Object.prototype.hasOwnProperty.call(h, "planned_for"));
  const plannedHabitIds = useMemo(() => {
    const base = dbHasPlan ? habits.filter((h) => h.planned_for === todayStr).map((h) => h.id) : localPlannedIds;
    const ids = new Set(base);
    for (const [id, on] of Object.entries(optimisticPlan)) {
      if (on) ids.add(id);
      else ids.delete(id);
    }
    return [...ids];
  }, [dbHasPlan, habits, todayStr, localPlannedIds, optimisticPlan]);
  const todayHabits = habits
    .filter((h) => plannedHabitIds.includes(h.id))
    .sort((a, b) => Number(habitDoneIds.includes(a.id)) - Number(habitDoneIds.includes(b.id)));
  const carriedOver = tasks.filter((t) => t.status !== "completed" && t.planned_for && t.planned_for < todayStr);
  const tomorrowStr = format(addDays(new Date(), 1), "yyyy-MM-dd");
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setClock(new Date()), 30000); return () => clearInterval(id); }, []);
  const eveningNow = clock.getHours() >= 20;
  const todayLeft = todayTasks.filter((t) => t.status !== "completed");
  // Only hand-picked rows can be moved: a row that is here because it is due today
  // would come straight back, so it is left alone.
  const movableToday = todayLeft.filter((t) => t.planned_for === todayStr);
  const undoToast = (label: string, onUndo: () => void) => {
    toast.custom(
      (t) => (
        <div className="flex items-center gap-3 rounded-xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface-2)] px-3.5 py-2.5">
          <span className="text-[12.5px] leading-4 text-[var(--text-soft)]">{label}</span>
          <button
            onClick={() => { toast.dismiss(t.id); onUndo(); }}
            className="text-[12.5px] font-semibold leading-4 text-[var(--accent)] hover:underline"
          >
            Undo
          </button>
        </div>
      ),
      { duration: 6000 }
    );
  };

  const setPlanned = async (task: Task, on: boolean) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planned_for: on ? todayStr : null }) });
      if (res.ok) {
        fetchTasks();
        if (!on) undoToast(`"${task.title}" removed from today`, () => { void setPlanned(task, true); });
      } else toast.error("Failed to update plan");
    } catch { toast.error("Failed to update plan"); }
  };
  const movePlan = async (list: Task[], date: string | null) => { await Promise.all(list.map((t) => fetch(`/api/tasks/${t.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planned_for: date }) }))); fetchTasks(); };
  const patchTask = async (task: Task, patch: Record<string, unknown>) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? ({ ...t, ...patch } as Task) : t)));
    try { await fetch(`/api/tasks/${task.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }); } catch { toast.error("Failed to update status"); }
  };
  const tasksDone = todayTasks.filter((t) => t.status === "completed").length;
  const habitsDone = todayHabits.filter((h) => habitDoneIds.includes(h.id)).length;
  const todayDone = tasksDone + habitsDone;
  const planTotal = todayTasks.length + todayHabits.length;

  const fetchHabits = useCallback(async () => {
    try {
      const [h, l] = await Promise.all([
        fetch("/api/habits"),
        fetch(`/api/habits/logs?startDate=${todayStr}&endDate=${todayStr}`),
      ]);
      if (h.ok) setHabits(await h.json());
      if (l.ok) setHabitDoneIds(((await l.json()) as HabitLog[]).map((x) => x.habit_id));
    } catch (err) {
      console.error(err);
    }
  }, [todayStr]);

  useEffect(() => {
    setLocalPlannedIds(getTodayHabits(todayStr));
    return onTodayPlanChange(() => setLocalPlannedIds(getTodayHabits(todayStr)));
  }, [todayStr]);

  useEffect(() => { fetchHabits(); }, [fetchHabits]);

  // One-time move: picks that only exist in this browser go into the database once the column is there.
  const migrated = useRef(false);
  useEffect(() => {
    if (!dbHasPlan || migrated.current || habits.length === 0) return;
    const inDb = habits.filter((h) => h.planned_for === todayStr).length;
    if (inDb > 0) { migrated.current = true; return; }
    const inBrowser = getTodayHabits(todayStr).filter((id) => habits.some((h) => h.id === id));
    if (inBrowser.length === 0) { migrated.current = true; return; }
    migrated.current = true;
    void (async () => {
      const saved = await Promise.all(
        inBrowser.map((id) =>
          fetch(`/api/habits/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planned_for: todayStr }) })
            .then((r) => r.ok)
            .catch(() => false)
        )
      );
      if (saved.every(Boolean)) clearTodayPlan(todayStr);
      fetchHabits();
    })();
  }, [dbHasPlan, habits, todayStr, fetchHabits]);

  const toggleHabitDone = async (habit: Habit) => {
    const done = habitDoneIds.includes(habit.id);
    setHabitDoneIds((prev) => (done ? prev.filter((id) => id !== habit.id) : [...prev, habit.id]));
    try {
      await fetch(`/api/habits/${habit.id}/log`, {
        method: done ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: todayStr }),
      });
    } catch { toast.error("Failed to update habit"); }
    fetchHabits();
  };

  const pickHabit = async (habit: Habit, on: boolean) => {
    // the browser store is always written, so a missing column still behaves
    setHabitToday(habit.id, todayStr, on);
    setOptimisticPlan((prev) => ({ ...prev, [habit.id]: on }));
    if (!dbHasPlan) return;
    let stored = false;
    try {
      const res = await fetch(`/api/habits/${habit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planned_for: on ? todayStr : null }),
      });
      stored = res.ok;
      if (!res.ok && on) setHabitError(`Couldn't add "${habit.name}" to your account. Try again in a moment.`);
      if (res.ok) setHabitError(null);
    } catch {
      // column missing or write failed: the pick above still holds for this device
      if (on) setHabitError(`Couldn't reach the server for "${habit.name}". It's on this device for today.`);
    }
    await fetchHabits();
    if (stored) setOptimisticPlan((prev) => { const next = { ...prev }; delete next[habit.id]; return next; });
  };

  const dropHabit = (habit: Habit) => {
    void pickHabit(habit, false);
    undoToast(`"${habit.name}" removed from today`, () => { void pickHabit(habit, true); });
  };

  const addToday = async () => {
    const t = quickTitle.trim();
    if (!t) { setQuickError("Enter the task"); return; }
    setQuickError(null);
    setQuickAdding(true);
    try {
      const res = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: t, status: "todo", priority: "medium", planned_for: todayStr, deadline: quickDeadline || null }) });
      if (res.ok) { setQuickTitle(""); setQuickDeadline(""); fetchTasks(); }
      else setQuickError("Couldn't add that task. Try again in a moment.");
    } catch { setQuickError("Couldn't reach the server. Check your connection and try again."); }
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
    setTitle(""); setDescription(""); setStatus("todo"); setPriority("medium"); setCategory(""); setDeadline(""); setRemindDate(""); setRemindTime(""); setPlannedToday(false); setLink(""); setColor(null);
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title); setDescription(task.description || ""); setStatus(task.status); setPriority(task.priority);
    setCategory(task.category || ""); setDeadline(task.deadline ? task.deadline.split("T")[0] : ""); setPlannedToday(task.planned_for === todayStr); setLink(task.link || ""); setColor(task.color || null);
    if (task.remind_at) {
      const at = new Date(task.remind_at);
      setRemindDate(format(at, "yyyy-MM-dd"));
      setRemindTime(format(at, "HH:mm"));
    } else { setRemindDate(""); setRemindTime(""); }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) return toast.error("Title is required");
    const cleanLink = normalizeLink(link);
    if (link.trim() && !cleanLink) return toast.error("Enter a valid link (website like https://example.com, or an app link)");
    setSaving(true);
    try {
      // A title-only edit must preserve the original deadline time.
      const savedDeadline = editingTask?.deadline?.split("T")[0] === deadline ? editingTask.deadline : deadline || null;
      const remindAt = remindDate ? new Date(`${remindDate}T${remindTime || "09:00"}`).toISOString() : null;
      const body: Record<string, unknown> = {
        title, description: description || null, status, priority, color: color || null, category: category || null,
        deadline: savedDeadline, link: cleanLink,
        planned_for: plannedToday ? todayStr : (editingTask?.planned_for === todayStr ? null : editingTask?.planned_for ?? null),
        remind_at: remindAt,
      };
      if ((editingTask?.remind_at ?? null) !== remindAt) body.reminder_sent_at = null;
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
      if (res.ok) {
        fetchTasks();
        // A finished row can drop out of Later or the overdue list, which reads
        // like it vanished. Say it was completed and offer the way back.
        if (newStatus === "completed") undoToast("Task completed", () => { void toggleStatus({ ...task, status: "completed" }); });
      }
    } catch { toast.error("Failed to update"); }
  };

  const openCount = tasks.filter((t) => t.status !== "completed").length;
  const reminderLabel = (t: Task) => {
    if (!t.remind_at) return null;
    const at = new Date(t.remind_at);
    const sameDay = format(at, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
    return sameDay ? format(at, "h:mm a") : format(at, "MMM d, h:mm a");
  };
  const ReminderChip = ({ task }: { task: Task }) => {
    const label = reminderLabel(task);
    if (!label) return null;
    return (
      <span className="inline-flex items-center gap-1 text-[var(--text-muted-3)]" title={`Reminder set for ${format(new Date(task.remind_at as string), "EEE, MMM d, h:mm a")}`}>
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" />
          <path d="M10.3 20a2 2 0 0 0 3.4 0" />
        </svg>
        {label}
      </span>
    );
  };

  const overdueCount = tasks.filter((t) => t.deadline && t.status !== "completed" && getDaysUntil(t.deadline) < 0).length;

  const pct = planTotal ? Math.round((todayDone / planTotal) * 100) : 0;
  const laterTasks = tasks.filter((t) => t.planned_for !== todayStr && t.status !== "completed" && !dueByToday(t));
  const deadlineInfo = (t: Task) => {
    if (!t.deadline) return null;
    const days = getDaysUntil(t.deadline);
    if (days < 0) return { label: `Overdue · ${Math.abs(days)}d`, cls: "font-semibold text-[var(--task-date,#f0a0a0)]" };
    if (days === 0) return { label: "Due today", cls: "text-[var(--accent)]" };
    if (days === 1) return { label: "Tomorrow", cls: "text-[var(--task-date,#9baab0)]" };
    return { label: format(new Date(t.deadline), "EEE, MMM d"), cls: "text-[var(--task-date,#7d8e94)]" };
  };

  const laterList = laterTasks.length > 0 ? (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Later · {laterTasks.length}</p>
        <p className="text-[11px] text-[var(--text-dim)]">+ Today pulls one in</p>
      </div>
      <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_5%,transparent)] overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface)]">
        {laterTasks.slice(0, 6).map((task) => {
          const d = deadlineInfo(task);
          return (
            <li key={task.id} className="px-3 py-2.5">
              <div className="flex items-center justify-between gap-1">
                <button onClick={() => openEditModal(task)} className="block min-w-0 flex-1 truncate text-left text-sm text-[var(--text-4)] hover:text-[var(--text-strong)]">{task.title}</button>
                <EditButton kind="task" name={task.title} onClick={() => openEditModal(task)} />
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
              <span className={`text-[11px] ${d ? d.cls : "text-[var(--text-dim)]"}`}>{d ? d.label : "No deadline"}</span>
              <button onClick={() => setPlanned(task, true)} aria-label="Add to today" className="shrink-0 rounded-full border border-[color-mix(in_srgb,var(--line)_15%,transparent)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted-2)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">+ Today</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  ) : null;

  return (
    <div className="task-workspace mx-auto flex w-full max-w-5xl flex-col gap-4 lg:min-h-[calc(100vh-7rem)]">
      <header className="shrink-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold leading-7 tracking-[-0.01em] text-[var(--text-strong)]">Tasks</h1>
            <p className="mt-0.5 text-[11.5px] leading-4 text-[var(--text-muted-3)]">{format(new Date(), "EEEE, MMM d")}</p>
          </div>
          <p className="shrink-0 text-[11.5px] leading-4 text-[var(--text-muted-3)]">
            <span className="font-semibold text-[var(--accent)]">{pct}%</span>
            <span className="mx-1.5 text-[var(--text-faint)]">·</span>
            {todayDone} of {planTotal} done
          </p>
        </div>
        <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--line)_6%,transparent)]">
          <div className="h-full rounded-full bg-[color-mix(in_srgb,var(--accent)_60%,transparent)] transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </header>

      <div className="grid min-w-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_268px] lg:items-stretch">
        <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface-2)]">
          <form onSubmit={(e) => { e.preventDefault(); addToday(); }} className="flex shrink-0 flex-col gap-2 border-b border-[color-mix(in_srgb,var(--line)_5%,transparent)] px-2.5 py-2 sm:flex-row sm:items-center">
            <input
              value={quickTitle}
              onChange={(e) => { setQuickTitle(e.target.value); if (quickError) setQuickError(null); }}
              placeholder="Type a task name, then press Enter"
              aria-label="Task name"
              className="min-w-0 flex-1 rounded-lg border border-[color-mix(in_srgb,var(--line)_14%,transparent)] bg-[var(--bg)] px-3 py-2 text-[13.5px] leading-5 text-[var(--text-strong)] placeholder-[var(--text-muted)] transition-colors focus:border-[color-mix(in_srgb,var(--accent)_60%,transparent)] focus:outline-none"
            />
            <div className="flex shrink-0 items-center gap-1.5">
              <label className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--line)_14%,transparent)] bg-[var(--bg)] px-2 py-1.5">
                <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-dim)]">Due</span>
                <input
                  type="date"
                  value={quickDeadline}
                  onChange={(e) => setQuickDeadline(e.target.value)}
                  aria-label="Due date"
                  className="w-[118px] shrink-0 border-0 bg-transparent p-0 text-[12px] leading-4 text-[var(--text-strong)] focus:outline-none"
                />
              </label>
              <Button variant="primary" type="submit" loading={quickAdding}>Add</Button>
              <button
                type="button"
                onClick={() => setHabitPickerOpen((v) => !v)}
                aria-expanded={habitPickerOpen}
                aria-controls="habit-picker"
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium leading-4 transition-colors ${habitPickerOpen ? "bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent)]" : "text-[var(--text-muted-3)] hover:bg-[color-mix(in_srgb,var(--line)_4%,transparent)] hover:text-[var(--accent)]"}`}
              >
                Habits
                {plannedHabitIds.length > 0 && (
                  <>
                    <span className={`h-[3px] w-[3px] rounded-full ${habitPickerOpen ? "bg-[color-mix(in_srgb,var(--accent)_70%,transparent)]" : "bg-[#4d5a60]"}`} />
                    <span className="tabular-nums">{plannedHabitIds.length} in today</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <AnimatePresence initial={false}>
            {habitPickerOpen && (
              <motion.div
                key="habit-picker"
                id="habit-picker"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 0.61, 0.36, 1] }}
                className="overflow-hidden border-b border-[color-mix(in_srgb,var(--line)_5%,transparent)]"
              >
                <div className="px-2.5 py-2">
                  <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Pick habits for today</p>
              {habits.length === 0 ? (
                <p className="px-1 py-1.5 text-[11.5px] leading-4 text-[var(--text-dim)]">No habits yet - add them on the Habits page.</p>
              ) : (
                <ul className="space-y-0.5">
                  {habits.map((habit) => {
                    const on = plannedHabitIds.includes(habit.id);
                    const Ic = getHabitIcon(habit);
                    const c = habit.color || "#36d2ff";
                    return (
                      <li key={habit.id}>
                        {on ? (
                          // Picked habits show a plain state label, not a control: the
                          // only way out is the task row's own remove action.
                          <div
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left"
                            aria-label={`${habit.name} is in today`}
                          >
                            <Ic className="h-3.5 w-3.5 shrink-0" style={{ color: c }} strokeWidth={2} />
                            <span className="min-w-0 flex-1 truncate text-[12.5px] leading-5 text-[var(--text-muted-3)]">{habit.name}</span>
                            <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium leading-4 text-[var(--accent)]">
                              <SketchIcon name="done" className="h-3 w-3" />
                              In today
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void pickHabit(habit, true)}
                            aria-label={`Add ${habit.name} to today`}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--line)_4%,transparent)]"
                          >
                            <Ic className="h-3.5 w-3.5 shrink-0" style={{ color: c }} strokeWidth={2} />
                            <span className="min-w-0 flex-1 truncate text-[12.5px] leading-5 text-[var(--text-soft)]">{habit.name}</span>
                            <span className="shrink-0 text-[11px] font-medium leading-4 text-[var(--text-dim)]">+ Add</span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {habitError && (
                <p role="alert" className="px-1 pt-1.5 text-[11px] leading-4" style={{ color: "var(--danger)" }}>
                  {habitError}
                </p>
              )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {todayTasks.length === 0 && todayHabits.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-14 text-center">
              <p className="text-[13px] text-[var(--text-4)]">Nothing planned for today yet.</p>
              <p className="mt-1 text-[11px] text-[var(--text-dim)]">Type above and press Add - it lands here straight away.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_5%,transparent)]">
              {todayTasks.map((task) => {
                const done = task.status === "completed";
                const d = deadlineInfo(task);
                return (
                  <li key={task.id} className="relative flex items-center gap-3 px-3.5 py-3">
                    <button
                      onClick={() => toggleStatus(task)}
                      aria-label={done ? "Mark as not completed" : "Mark as completed"}
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${done ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--checked-ink,var(--text))]" : "border-[color-mix(in_srgb,var(--line)_20%,transparent)] hover:border-[color-mix(in_srgb,var(--accent)_70%,transparent)]"}`}
                    >
                      {done && <SketchIcon name="done" className="h-3 w-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <button onClick={() => openEditModal(task)} className={`block min-w-0 flex-1 truncate text-left text-[13.5px] font-medium leading-5 ${done ? "text-[var(--text-dim)] line-through" : "text-[var(--text-bright)] hover:text-[var(--text-white)]"}`}>{task.title}</button>
                        <EditButton kind="task" name={task.title} onClick={() => openEditModal(task)} />
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-4">
                        <span className={`font-medium ${d ? d.cls : "text-[var(--text-dim)]"}`}>{d ? d.label : "No deadline"}</span>
                        {task.remind_at && <><span className="text-[var(--text-faint)]">·</span><ReminderChip task={task} /></>}
                        {!done && <><span className="text-[var(--text-faint)]">·</span><StatusChip item={task} onClick={() => patchTask(task, nextPatch(effectiveState(task)))} /></>}
                        {task.link && <><span className="text-[var(--text-faint)]">·</span><LinkButton href={task.link} onOpen={() => patchTask(task, activityPatch())} /></>}
                      </div>
                    </div>
                    {task.planned_for === todayStr && (
                      <button onClick={() => setPlanned(task, false)} aria-label="Remove from today" className="shrink-0 rounded-md p-1 text-[var(--text-faint)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--err-text)]">
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                      </button>
                    )}
                  </li>
                );
              })}
              {todayHabits.map((habit) => {
                const done = habitDoneIds.includes(habit.id);
                const Ic = getHabitIcon(habit);
                const c = habit.color || "#36d2ff";
                return (
                  <li key={habit.id} className="flex items-center gap-3 px-3.5 py-3">
                    <button
                      onClick={() => toggleHabitDone(habit)}
                      aria-label={done ? `Mark ${habit.name} as not done` : `Complete ${habit.name}`}
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${done ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--checked-ink,var(--text))]" : "border-[color-mix(in_srgb,var(--line)_20%,transparent)] hover:border-[color-mix(in_srgb,var(--accent)_70%,transparent)]"}`}
                    >
                      {done && <SketchIcon name="done" className="h-3 w-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <span className={`block w-full truncate text-[13.5px] font-medium leading-5 ${done ? "text-[var(--text-dim)] line-through" : "text-[var(--text-bright)]"}`}>{habit.name}</span>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-4">
                        <span className="font-medium text-[var(--accent)]">Due today</span>
                        <span className="text-[var(--text-faint)]">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--text-muted-3)]"><Ic className="h-3 w-3 shrink-0" style={{ color: c }} strokeWidth={2} />Habit</span>
                      </div>
                    </div>
                    <button onClick={() => dropHabit(habit)} aria-label="Remove from today" className="shrink-0 rounded-md p-1 text-[var(--text-faint)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--err-text)]">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {eveningNow && movableToday.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] px-3.5 py-2 text-[11px] text-[var(--text-muted-3)]">
              <span>{todayLeft.length} not finished today.</span>
              <button onClick={() => movePlan(movableToday, tomorrowStr)} className="font-medium text-[color-mix(in_srgb,var(--accent)_80%,transparent)] hover:text-[var(--accent)]">Move to tomorrow</button>
            </div>
          )}
          <div className="border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] px-3.5 py-2 text-[11px] leading-4 text-[var(--text-faint-2)]">
            {Math.max(planTotal - todayDone, 0)} left today
          </div>
        </section>

        <aside className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface)] lg:max-h-[calc(100vh-9rem)] lg:self-start">
          <div className="shrink-0 px-3.5 pb-3 pt-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Today at a glance</p>
            <dl className="mt-2 space-y-1.5">
              {[
                { l: "Done", v: `${todayDone} of ${planTotal}`, c: "text-[var(--accent)]" },
                { l: "Left", v: `${Math.max(planTotal - todayDone, 0)}`, c: "text-[var(--text-strong)]" },
                { l: "Overdue", v: `${overdueCount}`, c: overdueCount ? "text-[var(--err-text)]" : "text-[var(--text-strong)]" },
                { l: "Habits today", v: `${habitsDone} of ${todayHabits.length}`, c: "text-[var(--text-soft)]" },
              ].map((r) => (
                <div key={r.l} className="flex items-baseline justify-between gap-3">
                  <dt className="text-[11.5px] leading-4 text-[var(--text-muted-3)]">{r.l}</dt>
                  <dd className={`text-[11.5px] font-semibold leading-4 ${r.c}`}>{r.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {laterTasks.length === 0 ? (
            <p className="border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] px-3.5 pb-3.5 pt-3 text-[11px] leading-4 text-[var(--text-dim)]">Nothing later - anything you add shows up here.</p>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-2 border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] px-3.5 pb-1 pt-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Later · {laterTasks.length}</p>
                <span className="text-[10px] text-[var(--text-faint-2)]">+ Today pulls one in</span>
              </div>
              <ul className="flex-1 divide-y divide-[color-mix(in_srgb,var(--line)_4%,transparent)] overflow-y-auto">
                {laterTasks.map((task) => {
                  const d = deadlineInfo(task);
                  return (
                    <li key={task.id} className="px-3.5 py-2">
                      <div className="flex items-center justify-between gap-1">
                        <button onClick={() => openEditModal(task)} className="block min-w-0 flex-1 truncate text-left text-[12.5px] leading-5 text-[var(--text-4)] hover:text-[var(--text-strong)]">{task.title}</button>
                        <EditButton kind="task" name={task.title} onClick={() => openEditModal(task)} />
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className={`text-[11px] leading-4 ${d ? d.cls : "text-[var(--text-dim)]"}`}>{d ? d.label : "No deadline"}</span>
                          {task.remind_at && <ReminderChip task={task} />}
                        </span>
                        <button onClick={() => setPlanned(task, true)} aria-label="Add to today" className="shrink-0 text-[11px] font-medium leading-4 text-[color-mix(in_srgb,var(--accent)_80%,transparent)] transition-colors hover:text-[var(--accent)]">+ Today</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </aside>
      </div>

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
          <div className="grid grid-cols-2 gap-4">
            <DatePicker label="Remind me" value={remindDate} onChange={(e) => setRemindDate(e.target.value)} />
            <TimePicker label="At" value={remindTime} onChange={(e) => setRemindTime(e.target.value)} disabled={!remindDate} />
          </div>
          {remindDate && (
            <p className="-mt-1 text-[11px] leading-4 text-[var(--text-dim-2)]">
              You will get a notification in your Inbox at {remindTime ? format(new Date(`${remindDate}T${remindTime}`), "h:mm a") : "9:00 AM"}.
            </p>
          )}
          <ColorSwatches value={color} onChange={setColor} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--text-muted-2)]">Quick:</span>
            {[{ l: "Today", v: todayStr }, { l: "Tomorrow", v: format(addDays(new Date(), 1), "yyyy-MM-dd") }, { l: "Next week", v: format(addDays(new Date(), 7), "yyyy-MM-dd") }, { l: "No deadline", v: "" }].map((c) => {
              const on = deadline === c.v;
              return <button key={c.l} type="button" onClick={() => setDeadline(c.v)} className={`rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors ${on ? "border-[color-mix(in_srgb,var(--accent)_50%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]" : "border-[color-mix(in_srgb,var(--line)_10%,transparent)] text-[var(--text-muted-3)] hover:border-[color-mix(in_srgb,var(--accent)_40%,transparent)] hover:text-[var(--accent)]"}`}>{c.l}</button>;
            })}
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text-dim)]">
            <input type="checkbox" checked={plannedToday} onChange={(e) => setPlannedToday(e.target.checked)} className="h-4 w-4 accent-[#36d2ff]" />
            Add to Today&apos;s Plan
          </label>
          <div className="flex items-center justify-between gap-3 pt-2">
            {editingTask ? (
              <button
                type="button"
                onClick={() => { setDeleteTask(editingTask); setModalOpen(false); }}
                className="rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-[#f0a0a0]/80 transition-colors hover:bg-[color-mix(in_srgb,var(--line)_4%,transparent)] hover:text-[var(--err-text)]"
              >
                Delete task
              </button>
            ) : <span />}
            <div className="flex gap-3">
              <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleSave} loading={saving}>{editingTask ? "Save changes" : "Create"}</Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTask}
        onClose={() => setDeleteTask(null)}
        onConfirm={handleDelete}
        title="Delete task"
        itemName={deleteTask?.title}
        note="This can't be undone."
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
