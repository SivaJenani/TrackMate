"use client";

import { useEffect, useState } from "react";
import { Mail, Bell, CheckSquare, Flame, Target, Loader2, AlertTriangle, ShieldCheck } from "lucide-react";
import { SplitLayout } from "@/components/ui/SplitLayout";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import PrivacyChoicesPanel from "@/components/admin/PrivacyChoicesPanel";
import toast from "react-hot-toast";

type Settings = {
  email_notifications: boolean;
  push_notifications: boolean;
  task_reminders: boolean;
  habit_reminders: boolean;
  goal_reminders: boolean;
  theme: string;
};
type BoolKey = Exclude<keyof Settings, "theme">;

const channels: { key: BoolKey; label: string; desc: string; icon: typeof Mail }[] = [
  { key: "email_notifications", label: "Email notifications", desc: "Get updates in your inbox", icon: Mail },
  { key: "push_notifications", label: "Push notifications", desc: "Browser alerts while TrackMate is open", icon: Bell },
];
const reminders: { key: BoolKey; label: string; desc: string; icon: typeof Mail }[] = [
  { key: "task_reminders", label: "Task reminders", desc: "Before a task deadline", icon: CheckSquare },
  { key: "habit_reminders", label: "Habit reminders", desc: "A daily nudge to log your habits", icon: Flame },
  { key: "goal_reminders", label: "Goal reminders", desc: "When a goal date is approaching", icon: Target },
];

function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-[var(--accent)]" : "bg-[color-mix(in_srgb,var(--line)_15%,transparent)]"}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-[var(--surface-2)] shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [initial, setInitial] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [tab, setTab] = useState("channels");

  useEffect(() => {
    (async () => {
      let s: Settings = { email_notifications: true, push_notifications: true, task_reminders: true, habit_reminders: true, goal_reminders: true, theme: "dark" };
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const d = await res.json();
          s = {
            email_notifications: d.email_notifications ?? true,
            push_notifications: d.push_notifications ?? true,
            task_reminders: d.task_reminders ?? true,
            habit_reminders: d.habit_reminders ?? true,
            goal_reminders: d.goal_reminders ?? true,
            theme: d.theme || "dark",
          };
        }
      } catch (err) { console.error(err); }
      if (process.env.NEXT_PUBLIC_TRACKMATE_ANALYTICS === "true" && new URLSearchParams(window.location.search).get("section") === "privacy") setTab("privacy");
      setSettings(s);
      setInitial(JSON.stringify(s));
    })();
  }, []);

  if (!settings) {
    return <div className="flex justify-center py-20"><div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[var(--accent)] border-t-transparent" /></div>;
  }

  const dirty = JSON.stringify(settings) !== initial;
  const set = (k: BoolKey, v: boolean) => setSettings((s) => (s ? { ...s, [k]: v } : s));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      if (res.ok) { toast.success("Settings saved"); setInitial(JSON.stringify(settings)); }
      else toast.error("Failed to save settings");
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  const Section = ({ title, desc, rows }: { title: string; desc: string; rows: typeof channels }) => (
    <section className="overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface)]">
      <div className="px-5 pt-5 pb-3 sm:px-6">
        <h3 className="text-base font-semibold text-[var(--text)]">{title}</h3>
        <p className="mt-0.5 text-sm text-[var(--text-muted)]">{desc}</p>
      </div>
      {rows.map(({ key, label, desc: d, icon: Icon }) => (
        <div key={key} className="flex items-center gap-3 border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] px-5 py-3.5 sm:px-6">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--line)_5%,transparent)] text-[var(--accent)]"><Icon className="h-4 w-4" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[var(--text)]">{label}</p>
            <p className="text-xs text-[var(--text-muted)]">{d}</p>
          </div>
          <Switch checked={settings[key]} onChange={(v) => set(key, v)} />
        </div>
      ))}
    </section>
  );

  const saveBtn = (
    <button
      onClick={handleSave}
      disabled={!dirty || saving}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
    >
      {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
    </button>
  );

  return (
    <SplitLayout
      title="Settings"
      subtitle="Choose how and when TrackMate reaches you."
      items={[
        { id: "channels", label: "Channels", desc: "Email and push", icon: Bell },
        { id: "reminders", label: "Reminders", desc: "Tasks, habits, goals", icon: CheckSquare },
        ...(process.env.NEXT_PUBLIC_TRACKMATE_ANALYTICS === "true" ? [{ id: "privacy", label: "Privacy choices", desc: "Optional analytics", icon: ShieldCheck }] : []),
        { id: "danger", label: "Account", desc: "Delete account", icon: AlertTriangle },
      ]}
      active={tab}
      onChange={setTab}
    >
      <div className="space-y-4">
        {tab === "channels" && Section({ title: "Channels", desc: "Where you want to be notified.", rows: channels })}
        {tab === "reminders" && Section({ title: "Reminders", desc: "What you want to be reminded about.", rows: reminders })}
        {tab === "privacy" && <PrivacyChoicesPanel />}
        {(tab === "channels" || tab === "reminders") && <div className="flex justify-end">{saveBtn}</div>}
        {tab === "danger" && (
      <section className="rounded-2xl border border-red-400/20 bg-[var(--err-bg)]0/[0.04] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--err-bg)]0/10 text-red-300"><AlertTriangle className="h-4 w-4" /></div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-[var(--text)]">Delete account</h3>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">Permanently remove your account and all your data. This can&apos;t be undone.</p>
            <button onClick={() => setShowDelete(true)} className="mt-4 rounded-lg border border-red-400/40 px-4 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-[var(--err-bg)]0/10">Delete account</button>
          </div>
        </div>
      </section>

        )}
      </div>
      <ConfirmDialog
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={() => { setShowDelete(false); toast.error("Account deletion is handled through Supabase dashboard."); }}
        title="Delete account"
        note="This can't be undone."
        confirmText="Delete my account"
        variant="danger"
      />
    </SplitLayout>
  );
}
