"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckSquare, Target, Flame, Info, CheckCheck, Trash2, ArrowRight, ChevronLeft } from "lucide-react";
import { formatRelativeDate } from "@/lib/utils";
import { format } from "date-fns";
import type { Notification } from "@/types";
import toast from "react-hot-toast";

const typeMeta = {
  task: { icon: CheckSquare, label: "Task", tint: "bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent)]", href: "/tasks", cta: "Open tasks" },
  goal: { icon: Target, label: "Goal", tint: "bg-[var(--ok-bg)] text-[var(--ok-text)]", href: "/goals", cta: "Open goals" },
  habit: { icon: Flame, label: "Habit", tint: "bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]", href: "/habits", cta: "Open habits" },
  system: { icon: Info, label: "Update", tint: "bg-[var(--wash)] text-[var(--text-3)]", href: "/dashboard", cta: "Go to dashboard" },
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [selected, setSelected] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) setItems(await res.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const markRead = async (id: string) => {
    setItems((l) => l.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    try { await fetch(`/api/notifications/${id}`, { method: "PUT" }); } catch { load(); }
  };
  const markAllRead = async () => {
    setItems((l) => l.map((n) => ({ ...n, is_read: true })));
    try { await fetch("/api/notifications/read-all", { method: "PUT" }); toast.success("All marked as read"); }
    catch { toast.error("Failed"); load(); }
  };
  const remove = async (id: string) => {
    setItems((l) => l.filter((n) => n.id !== id));
    setSelected(null);
    try { await fetch(`/api/notifications/${id}`, { method: "DELETE" }); } catch { toast.error("Failed"); load(); }
  };
  const open = (n: Notification) => {
    setSelected((s) => (s === n.id ? null : n.id));
    if (!n.is_read) markRead(n.id);
  };

  const unread = items.filter((n) => !n.is_read).length;
  const shown = filter === "unread" ? items.filter((n) => !n.is_read || n.id === selected) : items;
  const current = items.find((n) => n.id === selected) ?? shown[0] ?? null;

  const Detail = ({ n }: { n: Notification }) => {
    const m = typeMeta[n.type] || typeMeta.system;
    const Icon = m.icon;
    return (
      <div>
        <div className="flex items-center gap-3">
          <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${m.tint}`}><Icon className="h-6 w-6" /></div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-dim-2)]">{m.label}</p>
            <p className="text-xs text-[var(--text-muted)]">{format(new Date(n.created_at), "EEE, d MMM · h:mm a")}</p>
          </div>
        </div>
        <h3 className="mt-4 text-xl font-semibold text-[var(--text)]">{n.title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-2)]">{n.message}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={m.href} className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">{m.cta} <ArrowRight className="h-4 w-4" /></Link>
          <button onClick={() => remove(n.id)} className="flex items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] px-4 py-2 text-sm font-medium text-[var(--text-2)] hover:border-red-400/40 hover:text-red-300"><Trash2 className="h-4 w-4" /> Dismiss</button>
        </div>
      </div>
    );
  };

  return (
    <div className="inbox-workspace mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[var(--text)]">Inbox</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{unread > 0 ? `${unread} unread of ${items.length}` : `${items.length} notifications, all read`}</p>
        </div>
        <button onClick={markAllRead} disabled={unread === 0} className="mark-read flex items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[color-mix(in_srgb,var(--line)_3%,transparent)] px-3 py-2 text-sm font-medium text-[var(--text)] hover:border-[color-mix(in_srgb,var(--accent)_50%,transparent)] hover:text-[var(--accent)] disabled:pointer-events-none disabled:opacity-40">
          <CheckCheck className="h-4 w-4" /> Mark all read
        </button>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface)] md:grid md:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div className="md:border-r md:border-[color-mix(in_srgb,var(--line)_7%,transparent)]">
          <div className="flex gap-1 border-b border-[color-mix(in_srgb,var(--line)_7%,transparent)] p-2">
            {(["all", "unread"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`flex-1 rounded-lg py-1.5 text-sm font-medium capitalize ${filter === f ? "bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent)]" : "text-[var(--text-muted)] hover:text-[var(--text)]"}`}>
                {f}{f === "unread" && unread > 0 ? ` · ${unread}` : ""}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="space-y-px p-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-[color-mix(in_srgb,var(--line)_3%,transparent)]" />)}</div>
          ) : shown.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]"><Bell className="h-5 w-5" /></div>
              <p className="font-semibold text-[var(--text)]">Inbox zero</p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">Nothing new right now.</p>
            </div>
          ) : (
            shown.map((n) => {
              const m = typeMeta[n.type] || typeMeta.system;
              const Icon = m.icon;
              const active = current?.id === n.id;
              const expanded = selected === n.id;
              return (
                <div key={n.id} className="border-b border-[color-mix(in_srgb,var(--line)_6%,transparent)] last:border-b-0">
                  <button onClick={() => open(n)} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--line)_3%,transparent)] ${active ? "md:bg-[color-mix(in_srgb,var(--accent)_7%,transparent)]" : ""}`}>
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${m.tint}`}><Icon className="h-4 w-4" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`truncate text-sm ${!n.is_read ? "font-semibold text-[var(--text)]" : "text-[var(--text-2)]"}`}>{n.title}</p>
                        <span className="shrink-0 text-[11px] text-[var(--text-dim-2)]">{formatRelativeDate(n.created_at).replace(" ago", "").replace("minutes", "min").replace("minute", "min").replace("hours", "h").replace("hour", "h")}</span>
                      </div>
                      <p className="truncate text-[13px] text-[var(--text-muted)]">{n.message}</p>
                    </div>
                    {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />}
                  </button>
                  {expanded && (
                    <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[color-mix(in_srgb,var(--line)_2%,transparent)] px-4 py-4 md:hidden">
                      <p className="text-sm leading-relaxed text-[var(--text-2)]">{n.message}</p>
                      <div className="mt-3 flex gap-2">
                        <Link href={m.href} className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-ink)]">{m.cta} <ArrowRight className="h-4 w-4" /></Link>
                        <button onClick={() => remove(n.id)} aria-label="Dismiss" className="rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] px-3 text-[var(--text-2)] hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
        <div className="hidden p-6 md:block">
          {current ? <Detail n={current} /> : <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center text-sm text-[var(--text-dim-2)]"><ChevronLeft className="mb-2 h-5 w-5" />Pick a notification</div>}
        </div>
      </div>
    </div>
  );
}
