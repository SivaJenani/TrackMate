"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, BookOpen, Dumbbell, PiggyBank, Palette, Heart, Code2, Briefcase, GraduationCap, Rocket } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { DatePicker } from "@/components/ui/DatePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Tabs } from "@/components/ui/Tabs";
import { formatDate } from "@/lib/utils";
import type { Goal, GoalStatus, Milestone } from "@/types";
import { sortMilestones, hasStoredOrder } from "@/lib/milestone-order";
import toast from "react-hot-toast";
import type { LucideIcon } from "lucide-react";

const SKETCH: Record<string, string> = {
  trend: "M4.4 16.8c2-2.6 3.6-5.2 5.2-6.6 1.4 1.2 2.6 2.4 3.8 3.8 1.8-3.4 3.6-6.2 6.2-8.4 M15.6 5.6h4v4",
  pause: "M9 5.2c.1 4.6-.1 9.2 0 13.6 M15 5.2c-.1 4.6.1 9.2 0 13.6",
  plus: "M12 4.8c.1 4.8-.1 9.6 0 14.4 M4.8 12.1c4.8-.2 9.6.1 14.4-.1",
  done: "M4.6 12.8c1.6 1.4 3.2 3.2 4.7 5.2 3-5.4 6.3-8.8 10.1-12.2",
  calendar: "M4.2 6.6c4-.3 11.4-.3 15.6 0l.2 12.9c-5.2.4-10.5.3-15.8 0z M4.2 10.6h15.8 M8 4.2v3.6 M16 4.2v3.6 M8 14.2h.1 M12 14.2h.1 M16 14.2h.1",
  pencil: "M4.4 19.8l.9-4.2L16.2 4.6c.6-.6 1.6-.6 2.2 0l1 1c.6.6.6 1.6 0 2.2L8.5 18.9z M14.4 6.5l3.2 3.2",
  trash: "M5.2 7.2c4.6.2 9.2.2 13.8 0 M9.4 7V4.8c1.7-.1 3.4-.1 5.1 0V7 M6.6 7.4l.8 12.3c3.1.3 6.1.3 9.2 0l.8-12.3 M10.2 10.6v6 M13.9 10.6v6",
};

function SketchIcon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={SKETCH[name]} />
    </svg>
  );
}

const statusStyle: Record<string, { color: string; label: string }> = {
  active: { color: "#34d399", label: "Active" },
  completed: { color: "#7f9cff", label: "Completed" },
  paused: { color: "#64748b", label: "Paused" },
};

function GoalTargetIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="126 72 228 228" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M267.9 96.3A98 98 0 1 0 318.2 135.6" />
      <path d="M264.6 137.4A59 59 0 1 0 287.6 160.4" />
      <path d="M230.5 169.8A20 20 0 1 0 255.0 195.2" />
      <path d="M236 189 325 100.8" />
      <path d="M293 131.3 283.7 104.7 306.7 80.8 312.8 110.3" />
      <path d="M312.8 110.3 345 119.7 322 142.8 293 131.3" />
    </svg>
  );
}

const rowColors = ["#36d2ff", "#7f9cff", "#b392f0", "#5eead4", "#f0abfc", "#93c5fd"];

const iconRules: [RegExp, LucideIcon][] = [
  [/book|read|study|exam|learn|course|class/i, BookOpen],
  [/gym|fit|health|workout|exercise|run|yoga|weight/i, Dumbbell],
  [/save|money|budget|invest|fund|salary|income/i, PiggyBank],
  [/design|art|draw|paint|creative|music|photo/i, Palette],
  [/code|react|git|program|develop|dsa|python|java|web|app|ship|launch|trackmate|project/i, Code2],
  [/job|career|work|interview|intern|resume|business/i, Briefcase],
  [/degree|college|school|grade|marks|skill/i, GraduationCap],
  [/better|life|self|mind|love|habit/i, Heart],
  [/goal|dream|big/i, Rocket],
];

function goalIcon(title: string): LucideIcon {
  for (const [re, Icon] of iconRules) if (re.test(title)) return Icon;
  return Rocket;
}

const statusOptions = [
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "paused", label: "Paused" },
];

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deleteGoal, setDeleteGoal] = useState<Goal | null>(null);
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newMilestone, setNewMilestone] = useState("");
  const [editingMs, setEditingMs] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [deleteMs, setDeleteMs] = useState<{ goalId: string; milestone: Milestone } | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [status, setStatus] = useState<GoalStatus>("active");
  const [progress, setProgress] = useState(0);

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter !== "all" ? `?status=${filter}` : "";
      const res = await fetch(`/api/goals${params}`);
      if (res.ok) setGoals(await res.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  const openCreateModal = () => {
    setEditingGoal(null); setTitle(""); setDescription(""); setTargetDate(""); setStatus("active"); setProgress(0);
    setModalOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal); setTitle(goal.title); setDescription(goal.description || "");
    setTargetDate(goal.target_date ? goal.target_date.split("T")[0] : "");
    setStatus(goal.status); setProgress(goal.progress);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) return toast.error("Title is required");
    setSaving(true);
    try {
      const body = { title, description: description || null, target_date: targetDate || null, status, progress };
      const res = editingGoal
        ? await fetch(`/api/goals/${editingGoal.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await fetch("/api/goals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { toast.success(editingGoal ? "Goal updated" : "Goal created"); setModalOpen(false); fetchGoals(); }
      else { const err = await res.json(); toast.error(err.error || "Failed"); }
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  const handleDeleteGoal = async () => {
    if (!deleteGoal) return;
    try {
      const res = await fetch(`/api/goals/${deleteGoal.id}`, { method: "DELETE" });
      if (res.ok) { toast.success("Goal deleted"); setDeleteGoal(null); fetchGoals(); }
    } catch { toast.error("Failed to delete"); }
  };

  const addMilestone = async (goalId: string) => {
    if (!newMilestone.trim()) return;
    try {
      const res = await fetch(`/api/goals/${goalId}/milestones`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: newMilestone }),
      });
      if (res.ok) { setNewMilestone(""); fetchGoals(); toast.success("Milestone added"); }
    } catch { toast.error("Failed to add milestone"); }
  };

  const toggleMilestone = async (milestoneId: string, isCompleted: boolean) => {
    try {
      await fetch(`/api/milestones/${milestoneId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: !isCompleted, completed_at: !isCompleted ? new Date().toISOString() : null }),
      });
      fetchGoals();
    } catch { toast.error("Failed to update"); }
  };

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

  const startEditMs = (m: Milestone) => { setEditingMs(m.id); setEditTitle(m.title); };

  const saveMs = async (goalId: string, m: Milestone) => {
    const next = editTitle.trim();
    setEditingMs(null);
    if (!next || next === m.title) return;
    // keep the row where it is while the save goes through
    setGoals((prev) => prev.map((g) => (g.id === goalId ? { ...g, milestones: (g.milestones || []).map((x) => (x.id === m.id ? { ...x, title: next } : x)) } : g)));
    try {
      const res = await fetch(`/api/milestones/${m.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: next }) });
      if (!res.ok) { toast.error("Failed to rename milestone"); fetchGoals(); }
    } catch { toast.error("Failed to rename milestone"); fetchGoals(); }
  };

  const moveMs = async (goalId: string, list: Milestone[], index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= list.length) return;
    const ids = list.map((m) => m.id);
    [ids[index], ids[to]] = [ids[to], ids[index]];
    const byId = new Map(list.map((m) => [m.id, m]));
    const reordered = ids.map((id) => byId.get(id)!).filter(Boolean).map((m, i) => ({ ...m, position: i }));
    setGoals((prev) => prev.map((g) => (g.id === goalId ? { ...g, milestones: reordered } : g)));
    try {
      const res = await fetch(`/api/goals/${goalId}/milestones/reorder`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: ids }),
      });
      if (!res.ok) { toast.error("Could not save the new order"); fetchGoals(); }
    } catch { toast.error("Could not save the new order"); fetchGoals(); }
  };

  const removeMilestone = async () => {
    if (!deleteMs) return;
    const { goalId, milestone } = deleteMs;
    setDeleteMs(null);
    try {
      const res = await fetch(`/api/milestones/${milestone.id}`, { method: "DELETE" });
      if (!res.ok) { toast.error("Failed to delete milestone"); return; }
      fetchGoals();
      undoToast(`"${milestone.title}" deleted`, async () => {
        try {
          const create = await fetch(`/api/goals/${goalId}/milestones`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: milestone.title, ...(typeof milestone.position === "number" ? { position: milestone.position } : {}) }),
          });
          if (!create.ok) { toast.error("Could not restore the milestone"); return; }
          const made = await create.json();
          if (milestone.is_completed && made?.id) {
            await fetch(`/api/milestones/${made.id}`, {
              method: "PUT", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ is_completed: true, completed_at: milestone.completed_at }),
            });
          }
          fetchGoals();
        } catch { toast.error("Could not restore the milestone"); }
      });
    } catch { toast.error("Failed to delete milestone"); }
  };

  const tabs = [
    { id: "all", label: "All" },
    { id: "active", label: "Active" },
    { id: "completed", label: "Completed" },
    { id: "paused", label: "Paused" },
  ];

  const nActive = goals.filter((g) => g.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-[var(--text-strong)]">My Goals</h2>
          {!loading && (
            <p className="mt-1 text-sm text-[var(--text-muted-2)]">
              {goals.length} {goals.length === 1 ? "goal" : "goals"}{filter === "all" && goals.length > 0 && <> · {nActive} active</>}
            </p>
          )}
        </div>
        <Button variant="primary" onClick={openCreateModal}><SketchIcon name="plus" className="mr-1.5 h-4 w-4" /> Create Goal</Button>
      </div>

      {!loading && goals.length > 0 && (() => {
        const avg = Math.round(goals.reduce((t, g) => t + g.progress, 0) / goals.length);
        const nDone = goals.filter((g) => g.status === "completed").length;
        const nPaused = goals.filter((g) => g.status === "paused").length;
        const stats = [
          { n: nDone, label: "Completed", color: "#7f9cff", icon: "done" },
          { n: nActive, label: "Active", color: "#34d399", icon: "trend" },
          { n: nPaused, label: "Paused", color: "#64748b", icon: "pause" },
        ];
        return (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface-2)] px-4 py-3.5 sm:px-5">
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-bold leading-none tabular-nums text-[var(--accent)]">{avg}%</span>
              <span className="text-sm text-[var(--text-muted-2)]">overall progress</span>
            </div>
            <div className="flex flex-wrap gap-1.5 sm:ml-auto sm:gap-2">
              {stats.map((x) => (
                <span key={x.label} className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm" style={{ borderColor: `var(--goal-border, ${x.color}55)`, backgroundColor: `var(--goal-badge, ${x.color}14)`, color: `var(--goal-ink, ${x.color})` }}>
                  <SketchIcon name={x.icon} className="h-3.5 w-3.5" />
                  <span className="font-semibold tabular-nums text-[var(--goal-ink,inherit)]">{x.n}</span>
                  <span className="text-[var(--text-3)]">{x.label}</span>
                </span>
              ))}
            </div>
          </div>
        );
      })()}

      <Tabs className="goal-tabs" tabs={tabs} defaultTab={filter} onChange={setFilter} />

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface-2)]" />)}</div>
      ) : goals.length === 0 ? (
        <EmptyState icon={GoalTargetIcon as unknown as LucideIcon} title="No goals yet" description="Set your first goal and start making progress!" actionLabel="Create Goal" onAction={openCreateModal} />
      ) : (
        <div className="space-y-3">
          {goals.map((goal, i) => {
            const st = statusStyle[goal.status] || statusStyle.active;
            const col = rowColors[i % rowColors.length];
            const Icon = goalIcon(goal.title);
            const ms = sortMilestones(goal.milestones || []);
            const canReorder = hasStoredOrder(ms);
            const done = ms.filter((m) => m.is_completed).length;
            const open = expandedGoal === goal.id;
            const pct = Math.min(100, Math.max(0, Math.round(goal.progress)));
            return (
              <motion.div key={goal.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className="group rounded-2xl border px-4 py-4 transition-colors sm:px-5"
                style={{ borderColor: `var(--goal-border, ${col}40)`, backgroundColor: `var(--goal-surface, ${col}0d)` }}>
                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums" style={{ color: `var(--goal-ink, ${col})`, borderColor: `var(--goal-border, ${col}99)`, backgroundColor: `var(--goal-badge, ${col}1a)` }}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-base font-semibold leading-snug text-[var(--text-strong)]">{goal.title}</h3>
                        {goal.description && <p className="mt-0.5 text-sm text-[var(--text-muted-2)]">{goal.description}</p>}
                      </div>
                      <Icon className="mt-0.5 h-6 w-6 shrink-0" style={{ color: `var(--goal-ink, ${col})` }} strokeWidth={1.6} />
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex flex-1 items-center gap-1" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                        {Array.from({ length: 10 }).map((_, k) => {
                          const fill = Math.min(100, Math.max(0, (pct - k * 10) * 10));
                          return (
                            <span key={k} className="h-2 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--line)_8%,transparent)]">
                              <span className="block h-full rounded-full transition-all duration-500" style={{ width: fill + "%", backgroundColor: `var(--goal-progress, ${col})` }} />
                            </span>
                          );
                        })}
                      </div>
                      <span className="w-9 text-right text-xs font-medium tabular-nums text-[var(--text-3)]">{pct}%</span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted-2)]">
                        <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: `var(--goal-ink, ${st.color})` }}>
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: `var(--goal-progress, ${st.color})` }} />{st.label}
                        </span>
                        {goal.target_date && <span className="inline-flex items-center gap-1 text-[var(--text-3)]"><SketchIcon name="calendar" className="h-3.5 w-3.5" />{formatDate(goal.target_date)}</span>}
                        <button onClick={() => setExpandedGoal(open ? null : goal.id)} className="inline-flex items-center gap-1 transition-colors hover:text-[var(--accent)]">
                          {ms.length === 0 ? "No milestones" : `${done}/${ms.length} milestones`}
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                      <div className="-mr-1.5 flex shrink-0 items-center sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                        <button onClick={() => openEditModal(goal)} aria-label="Edit goal" className="rounded-lg p-1.5 text-[var(--text-muted-2)] hover:text-[var(--accent)]"><SketchIcon name="pencil" className="h-[18px] w-[18px]" /></button>
                        <button onClick={() => setDeleteGoal(goal)} aria-label="Delete goal" className="rounded-lg p-1.5 text-[var(--text-muted-2)] hover:text-red-400"><SketchIcon name="trash" className="h-[18px] w-[18px]" /></button>
                      </div>
                    </div>

                    {open && (
                      <div className="mt-3 border-t border-[color-mix(in_srgb,var(--line)_8%,transparent)] pt-4">
                        {(() => {
                          const cur = ms.findIndex((m) => !m.is_completed);
                          return ms.map((m, k) => {
                            const isDone = m.is_completed;
                            const isCur = k === cur;
                            const editing = editingMs === m.id;
                            return (
                              <div key={m.id} className="ms-row flex gap-3">
                                <div className="flex w-5 shrink-0 flex-col items-center">
                                  <button onClick={() => toggleMilestone(m.id, m.is_completed)} aria-label="Toggle milestone"
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${isDone ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] text-[var(--accent)]" : isCur ? "border-2 border-[var(--accent)] text-[var(--accent)]" : "border-[color-mix(in_srgb,var(--line)_20%,transparent)] text-transparent"}`}>
                                    {isDone ? <SketchIcon name="done" className="h-3 w-3" /> : isCur ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" /> : null}
                                  </button>
                                  <span className={`w-px flex-1 ${isDone ? "bg-[color-mix(in_srgb,var(--accent)_50%,transparent)]" : "bg-[color-mix(in_srgb,var(--line)_10%,transparent)]"}`} />
                                </div>
                                <div className="min-w-0 flex-1 pb-4">
                                  <div className="flex items-center gap-2">
                                    {editing ? (
                                      <input
                                        autoFocus
                                        value={editTitle}
                                        onChange={(e) => setEditTitle(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") { e.preventDefault(); void saveMs(goal.id, m); }
                                          if (e.key === "Escape") { e.preventDefault(); setEditingMs(null); }
                                        }}
                                        onBlur={() => setEditingMs(null)}
                                        aria-label={`Milestone name for ${m.title}`}
                                        className="min-w-0 flex-1 rounded-md border border-[color-mix(in_srgb,var(--accent)_40%,transparent)] bg-[var(--bg)] px-2 py-1 text-sm text-[var(--text-strong)] focus:border-[color-mix(in_srgb,var(--accent)_70%,transparent)] focus:outline-none"
                                      />
                                    ) : (
                                      <button
                                        onClick={() => startEditMs(m)}
                                        className={`min-w-0 break-words text-left text-sm transition-colors hover:text-[var(--text-strong)] ${isDone ? "text-[var(--text-muted-3)] line-through" : isCur ? "font-semibold text-[var(--text-strong)]" : "text-[var(--text-3)]"}`}
                                      >{m.title}</button>
                                    )}
                                    {isCur && !editing && <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]">Next</span>}
                                    <div className="ms-ctl ml-auto flex shrink-0 items-center gap-0.5">
                                      {canReorder && (
                                        <>
                                          <button onClick={() => void moveMs(goal.id, ms, k, -1)} disabled={k === 0} aria-label={`Move ${m.title} up`}
                                            className="rounded p-1 text-[var(--text-dim)] transition-colors hover:text-[var(--accent)] disabled:cursor-default disabled:opacity-25">
                                            <ChevronUp className="h-3.5 w-3.5" />
                                          </button>
                                          <button onClick={() => void moveMs(goal.id, ms, k, 1)} disabled={k === ms.length - 1} aria-label={`Move ${m.title} down`}
                                            className="rounded p-1 text-[var(--text-dim)] transition-colors hover:text-[var(--accent)] disabled:cursor-default disabled:opacity-25">
                                            <ChevronDown className="h-3.5 w-3.5" />
                                          </button>
                                        </>
                                      )}
                                      <button onClick={() => startEditMs(m)} aria-label={`Edit ${m.title}`} className="rounded p-1 text-[var(--text-dim)] transition-colors hover:text-[var(--accent)]">
                                        <SketchIcon name="pencil" className="h-3.5 w-3.5" />
                                      </button>
                                      <button onClick={() => setDeleteMs({ goalId: goal.id, milestone: m })} aria-label={`Delete ${m.title}`} className="rounded p-1 text-[var(--text-dim)] transition-colors hover:text-red-400">
                                        <SketchIcon name="trash" className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          });
                        })()}
                        <div className="flex gap-3">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-[color-mix(in_srgb,var(--line)_20%,transparent)] text-[var(--text-muted-2)]"><SketchIcon name="plus" className="h-3 w-3" /></span>
                          <div className="-mt-1 flex min-w-0 flex-1 gap-2">
                            <input
                              value={newMilestone} onChange={(e) => setNewMilestone(e.target.value)}
                              placeholder="Add milestone..." className="min-w-0 flex-1 rounded-lg border border-[color-mix(in_srgb,var(--line)_9%,transparent)] bg-transparent px-3 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] focus:border-[color-mix(in_srgb,var(--accent)_60%,transparent)] focus:outline-none"
                              onKeyDown={(e) => e.key === "Enter" && addMilestone(goal.id)}
                            />
                            <button onClick={() => addMilestone(goal.id)} className="rounded-lg px-3 text-sm font-medium text-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]">Add</button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingGoal ? "Edit Goal" : "Create Goal"} size="md">
        <div className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Goal title" required />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your goal" />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Status" options={statusOptions} value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)} />
            <DatePicker label="Target Date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-2)] mb-1.5">Progress: {progress}%</label>
            <input type="range" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-[#00B4F0]" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>{editingGoal ? "Update" : "Create"}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteGoal} onClose={() => setDeleteGoal(null)} onConfirm={handleDeleteGoal}
        title="Delete goal" itemName={deleteGoal?.title} note="This can't be undone. Its milestones go with it." confirmText="Delete" variant="danger" />

      <ConfirmDialog isOpen={!!deleteMs} onClose={() => setDeleteMs(null)} onConfirm={removeMilestone}
        title="Delete milestone" itemName={deleteMs?.milestone.title} note="This can't be undone." confirmText="Delete" variant="danger" />
    </div>
  );
}
