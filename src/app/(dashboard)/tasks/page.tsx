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
import { formatDate, getDaysUntil } from "@/lib/utils";
import { useDebounce } from "@/hooks/useDebounce";
import type { Task, TaskStatus, TaskPriority } from "@/types";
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

  const debouncedSearch = useDebounce(search, 300);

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
    setTitle(""); setDescription(""); setStatus("todo"); setPriority("medium"); setCategory(""); setDeadline("");
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title); setDescription(task.description || ""); setStatus(task.status); setPriority(task.priority);
    setCategory(task.category || ""); setDeadline(task.deadline ? task.deadline.split("T")[0] : "");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) return toast.error("Title is required");
    setSaving(true);
    try {
      const body = { title, description: description || null, status, priority, category: category || null, deadline: deadline || null };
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
              if (task.status !== "todo") meta.push(<span key="s" className={task.status === "in_progress" ? "text-[#9ceaff]" : ""}>{statusLabel[task.status]}</span>);
              if (task.category) meta.push(<span key="c">{task.category}</span>);
              if (task.deadline) meta.push(<span key="d" className={`inline-flex items-center gap-1 font-medium ${overdue ? "text-red-400" : "text-[#dce1d5]"}`}><SketchIcon name={overdue ? "clock" : "calendar"} className="h-3.5 w-3.5" />{overdue ? "Overdue " : "Due "}{formatDate(task.deadline)}</span>);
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
                    <p className={`break-words text-base font-semibold sm:truncate ${done ? "text-[#74848a] line-through" : "text-[#f0f2e9]"}`}>{task.title}</p>
                    {task.description && <p className="mt-0.5 truncate text-xs text-[#86969c]">{task.description}</p>}
                    {meta.length > 0 && (
                      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[#aebbc0]">
                        {meta.map((m, i) => <span key={i}>{m}</span>)}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs font-semibold capitalize max-sm:hidden" style={{ color: done ? "#74848a" : priorityColor[task.priority] ?? "#9baab0" }}>{task.priority}</span>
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
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Task description (optional)" />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Status" options={statusFormOptions} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} />
            <Select label="Priority" options={priorityFormOptions} value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Work" />
            <DatePicker label="Deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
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
