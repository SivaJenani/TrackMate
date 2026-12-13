"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { DatePicker } from "@/components/ui/DatePicker";
import ColorSwatches from "@/components/ui/ColorSwatches";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addMonths, subMonths, eachDayOfInterval, isSameMonth, isToday, isSameDay, isBefore, startOfDay,
} from "date-fns";
import type { Task, TaskPriority } from "@/types";
import { taskAccent, taskChipTint } from "@/lib/priority-color";

type Filter = "all" | "pending" | "completed" | "overdue";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "completed", label: "Completed" },
  { id: "overdue", label: "Overdue" },
];

const MAX_CHIPS = 3;

function isOverdue(t: Task) {
  return t.status !== "completed" && !!t.deadline && isBefore(new Date(t.deadline), startOfDay(new Date()));
}

function chipStyle(t: Task) {
  if (t.status === "completed") return "bg-white/[0.04] border-white/10 text-[var(--text-muted)] line-through decoration-white/30";
  return "";
}

function accentOf(t: Task) {
  return taskAccent(t, isOverdue(t));
}

function dotStyle(t: Task) {
  return { backgroundColor: accentOf(t) };
}

function timeOf(t: Task) {
  if (!t.deadline) return "";
  const d = new Date(t.deadline);
  if (d.getUTCHours() === 0 && d.getUTCMinutes() === 0) return "";
  return format(d, "h:mm a");
}

const MONTH_SLUGS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [mobileDay, setMobileDay] = useState<Date>(new Date());

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [color, setColor] = useState<string | null>(null);
  const [deadline, setDeadline] = useState("");

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks");
      if (res.ok) setTasks(await res.json());
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const openAdd = () => {
    setTitle(""); setDescription(""); setPriority("medium"); setColor(null);
    setDeadline(format(mobileDay, "yyyy-MM-dd"));
    setAddOpen(true);
  };

  const handleAdd = async () => {
    if (!title.trim()) return toast.error("Title is required");
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description: description || null, status: "todo", priority, color: color || null, category: null, deadline: deadline || null }),
      });
      if (res.ok) {
        toast.success("Task created");
        setAddOpen(false);
        if (deadline) setMobileDay(new Date(deadline + "T00:00:00"));
        fetchTasks();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to save");
      }
    } catch { toast.error("Failed to save task"); }
    finally { setSaving(false); }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end: endOfWeek(monthEnd, { weekStartsOn: 1 }),
  });
  const weeks = days.length / 7;

  const visible = useMemo(() => tasks.filter((t) => {
    if (!t.deadline) return false;
    if (filter === "pending") return t.status !== "completed";
    if (filter === "completed") return t.status === "completed";
    if (filter === "overdue") return isOverdue(t);
    return true;
  }), [tasks, filter]);

  const getTasksForDay = (date: Date) =>
    visible
      .filter((t) => isSameDay(new Date(t.deadline as string), date))
      .sort((a, b) => new Date(a.deadline as string).getTime() - new Date(b.deadline as string).getTime());

  const mobileTasks = getTasksForDay(mobileDay);
  const selectedTasks = selectedDate ? getTasksForDay(selectedDate) : [];
  const now = new Date();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-[var(--text)]">Calendar</h2>
        <div className="mt-4 inline-flex gap-0.5 rounded-xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[color-mix(in_srgb,var(--line)_2%,transparent)] p-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-2.5 py-1.5 text-[13px] sm:px-3 sm:text-sm font-medium transition-colors ${
                filter === f.id ? "bg-[color-mix(in_srgb,var(--line)_9%,transparent)] text-[var(--text)]" : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface)]">
        {/* Month header */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/month-icons/${MONTH_SLUGS[currentMonth.getMonth()]}.svg`}
              alt={`${format(currentMonth, "MMMM")} illustration`}
              width={64}
              height={64}
              className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
            />
            {isSameMonth(currentMonth, now) && (
              <div className="flex w-12 flex-col items-center overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[color-mix(in_srgb,var(--line)_3%,transparent)]">
                <span className="w-full bg-[color-mix(in_srgb,var(--line)_6%,transparent)] py-0.5 text-center text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  {format(now, "MMM")}
                </span>
                <span className="py-0.5 text-lg font-bold leading-6 text-[var(--text)]">{format(now, "d")}</span>
              </div>
            )}
            <div>
              <p className="text-lg font-semibold text-[var(--text)]">{format(currentMonth, "MMMM yyyy")}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {format(monthStart, "MMM d, yyyy")} - {format(monthEnd, "MMM d, yyyy")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
          <div className="flex items-center overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[color-mix(in_srgb,var(--line)_3%,transparent)]">
            <button
              aria-label="Previous month"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 text-[var(--text-2)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_6%,transparent)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCurrentMonth(new Date())}
              className="border-x border-[color-mix(in_srgb,var(--line)_10%,transparent)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_6%,transparent)]"
            >
              Today
            </button>
            <button
              aria-label="Next month"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 text-[var(--text-2)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_6%,transparent)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[color-mix(in_srgb,var(--line)_3%,transparent)] px-3 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:border-[color-mix(in_srgb,var(--accent)_50%,transparent)] hover:text-[var(--accent)]"
          >
            <Plus className="h-4 w-4" /> Add task
          </button>
          </div>
        </div>

        {/* Month strip: Jan to Dec for the year in view */}
        <div className="flex items-center gap-1 border-t border-[color-mix(in_srgb,var(--line)_7%,transparent)] px-2 py-2">
          <button aria-label="Previous year" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear() - 1, currentMonth.getMonth(), 1))} className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--text-white)]"><ChevronLeft className="h-4 w-4" /></button>
          <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {Array.from({ length: 12 }, (_, m) => {
              const month = new Date(currentMonth.getFullYear(), m, 1);
              const selected = isSameMonth(month, currentMonth);
              const thisMonth = month.getFullYear() === now.getFullYear() && m === now.getMonth();
              return (
                <button
                  key={m}
                  onClick={() => setCurrentMonth(month)}
                  aria-pressed={selected}
                  aria-label={format(month, "MMMM yyyy")}
                  className={`relative min-w-0 flex-1 rounded-lg px-1 pb-2 pt-1.5 text-[11px] font-semibold transition-colors sm:text-xs ${selected ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--text-3)] hover:bg-[color-mix(in_srgb,var(--line)_6%,transparent)] hover:text-[var(--text-white)]"}`}
                >
                  <span className="sm:hidden">{format(month, "MMMMM")}</span>
                  <span className="hidden sm:inline">{format(month, "MMM")}</span>
                  {thisMonth && <span className={`absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${selected ? "bg-[var(--on-accent)]" : "bg-[var(--accent)]"}`} />}
                </button>
              );
            })}
          </div>
          <button aria-label="Next year" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear() + 1, currentMonth.getMonth(), 1))} className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--text-white)]"><ChevronRight className="h-4 w-4" /></button>
        </div>

        {/* Week headers */}
        <div className="grid grid-cols-7 border-y border-[color-mix(in_srgb,var(--line)_7%,transparent)]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
            <div key={d} className={`py-2 text-center text-xs font-medium text-[var(--text-muted)] ${i < 6 ? "border-r border-[color-mix(in_srgb,var(--line)_7%,transparent)]" : ""}`}>
              {d}
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7" style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}>
          {days.map((day, i) => {
            const dayTasks = getTasksForDay(day);
            const inMonth = isSameMonth(day, currentMonth);
            const today = isToday(day);
            const col = i % 7;
            const lastRow = i >= days.length - 7;
            return (
              <div
                key={day.toISOString()}
                onClick={() => {
                  setMobileDay(day);
                  if (dayTasks.length > 0 && typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches) setSelectedDate(day);
                }}
                className={`min-h-[58px] p-1 pt-1.5 sm:min-h-[104px] sm:p-1.5 ${col < 6 ? "border-r" : ""} ${lastRow ? "" : "border-b"} border-[color-mix(in_srgb,var(--line)_7%,transparent)] ${
                  inMonth ? "" : "bg-[color-mix(in_srgb,var(--line)_2%,transparent)]"
                } ${dayTasks.length > 0 ? "cursor-pointer transition-colors hover:bg-[color-mix(in_srgb,var(--line)_3%,transparent)]" : ""}`}
              >
                <div className="mb-1 flex justify-center sm:justify-start">
                  <span
                    className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-xs font-semibold sm:h-6 sm:min-w-6 ${
                      today ? "bg-[var(--accent)] text-[var(--on-accent)]" : inMonth ? "text-[var(--text)]" : "text-[var(--text-dim-2)]"
                    } ${!today && isSameDay(day, mobileDay) ? "ring-1 ring-[var(--accent)] sm:ring-0" : ""}`}
                  >
                    {format(day, "d")}
                  </span>
                </div>

                {/* Desktop chips */}
                <div className={`hidden space-y-1 sm:block ${inMonth ? "" : "opacity-50"}`}>
                  {dayTasks.slice(0, MAX_CHIPS).map((t) => {
                    const accent = accentOf(t);
                    const done = t.status === "completed";
                    return (
                      <div
                        key={t.id}
                        className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] ${done ? "line-through opacity-60" : ""}`}
                        style={done ? { backgroundColor: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.10)" } : taskChipTint(accent)}
                      >
                        <span className="h-2.5 w-[2px] shrink-0 rounded-full" style={{ backgroundColor: accent }} />
                        <span className={`truncate font-semibold ${done ? "text-[var(--text-muted)]" : "text-[var(--text-bright)]"}`}>{t.title}</span>
                        {timeOf(t) && <span className="ml-auto shrink-0 text-[10px] opacity-60">{timeOf(t)}</span>}
                      </div>
                    );
                  })}
                  {dayTasks.length > MAX_CHIPS && (
                    <p className="px-1 text-[11px] font-medium text-[var(--text-muted)]">{dayTasks.length - MAX_CHIPS} more...</p>
                  )}
                </div>

                {/* Mobile dots */}
                <div className={`flex flex-wrap justify-center gap-0.5 sm:hidden ${inMonth ? "" : "opacity-50"}`}>
                  {dayTasks.slice(0, 4).map((t) => (
                    <span key={t.id} className="h-1.5 w-1.5 rounded-full" style={dotStyle(t)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile: selected day list */}
      <div className="space-y-3 sm:hidden">
        <div className="flex items-baseline justify-between">
          <h3 className="text-base font-semibold text-[var(--text)]">
            {isToday(mobileDay) ? "Today" : format(mobileDay, "EEEE")}
            <span className="ml-2 text-sm font-normal text-[var(--text-muted)]">{format(mobileDay, "MMM d, yyyy")}</span>
          </h3>
          <span className="text-xs text-[var(--text-muted)]">{mobileTasks.length} {mobileTasks.length === 1 ? "task" : "tasks"}</span>
        </div>
        {mobileTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[color-mix(in_srgb,var(--line)_10%,transparent)] py-8 text-center text-sm text-[var(--text-muted)]">No tasks on this day</div>
        ) : (
          mobileTasks.map((t) => (
            <div key={t.id} className="flex items-stretch gap-3 rounded-xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[color-mix(in_srgb,var(--line)_3%,transparent)] p-3">
              <span className={`w-1 shrink-0 rounded-full ${dotStyle(t)}`} />
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold ${t.status === "completed" ? "text-[var(--text-muted)] line-through" : "text-[var(--text)]"}`}>{t.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  {timeOf(t) && <span>{timeOf(t)}</span>}
                  <span className="capitalize">{t.priority} priority</span>
                  <span>{isOverdue(t) ? "Overdue" : t.status === "completed" ? "Completed" : "Pending"}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add task" size="md">
        <div className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" required />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Task description (optional)" />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Priority" options={[{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }]} value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} />
            <DatePicker label="Date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <ColorSwatches value={color} onChange={setColor} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAdd} loading={saving}>Create</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!selectedDate}
        onClose={() => setSelectedDate(null)}
        title={selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : ""}
        size="md"
      >
        {selectedTasks.length === 0 ? (
          <p className="py-8 text-center text-[var(--text-muted)]">No tasks for this day.</p>
        ) : (
          <div className="space-y-3">
            {selectedTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between gap-3 rounded-xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[color-mix(in_srgb,var(--line)_3%,transparent)] p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--text)]">{task.title}</p>
                  {task.description && <p className="mt-0.5 text-xs text-[var(--text-muted)]">{task.description}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Badge variant={task.priority}>{task.priority}</Badge>
                  <Badge variant={task.status}>{task.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
