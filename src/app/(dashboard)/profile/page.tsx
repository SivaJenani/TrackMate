"use client";

import { useEffect, useState } from "react";
import { CheckSquare, Target, Flame, Percent, Loader2, User as UserIcon, IdCard } from "lucide-react";
import { SplitLayout } from "@/components/ui/SplitLayout";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { formatDate } from "@/lib/utils";
import type { DashboardStats } from "@/types";
import toast from "react-hot-toast";

const field = "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] outline-none transition-colors focus:border-[var(--accent)]/60 disabled:cursor-not-allowed disabled:text-[var(--text-muted)]";

export default function ProfilePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saved, setSaved] = useState({ name: "", avatar: "" });
  const [memberSince, setMemberSince] = useState("");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [p, s] = await Promise.all([fetch("/api/profile"), fetch("/api/dashboard")]);
        if (p.ok) {
          const d = await p.json();
          setFullName(d.full_name || "");
          setAvatarUrl(d.avatar_url || "");
          setSaved({ name: d.full_name || "", avatar: d.avatar_url || "" });
          setMemberSince(d.created_at);
        }
        if (s.ok) setStats(await s.json());
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  const dirty = fullName !== saved.name || avatarUrl !== saved.avatar;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, avatar_url: avatarUrl || null }),
      });
      if (res.ok) {
        toast.success("Profile updated");
        setSaved({ name: fullName, avatar: avatarUrl });
        window.dispatchEvent(new Event("trackmate:profile-updated"));
        router.refresh();
      }
      else toast.error("Failed to update profile");
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  const handleRemovePhoto = async () => {
    setSaving(true);
    const previous = avatarUrl;
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, avatar_url: null }),
      });
      if (!res.ok) throw new Error("remove failed");
      if (previous) {
        // Best effort: drop the uploaded file too. The photo is already cleared.
        void fetch("/api/profile/avatar", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: previous }),
        }).catch(() => {});
      }
      setAvatarUrl("");
      setSaved({ name: fullName, avatar: "" });
      toast.success("Photo removed");
      window.dispatchEvent(new Event("trackmate:profile-updated"));
      router.refresh();
    } catch {
      toast.error("Could not remove the photo");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[var(--accent)] border-t-transparent" /></div>;
  }

  const display = fullName || user?.email?.split("@")[0] || "User";
  const statItems = [
    { label: "Tasks done", value: stats?.completed_tasks ?? 0, icon: CheckSquare },
    { label: "Active goals", value: stats?.active_goals ?? 0, icon: Target },
    { label: "Day streak", value: stats?.current_streak ?? 0, icon: Flame },
    { label: "Productivity", value: `${Math.round(stats?.productivity_percentage ?? 0)}%`, icon: Percent },
  ];

  return (
    <SplitLayout
      title="Profile"
      subtitle="Your account and progress."
      items={[
        { id: "overview", label: "Overview", desc: "Progress at a glance", icon: UserIcon },
        { id: "details", label: "Details", desc: "Name, email, avatar", icon: IdCard },
      ]}
      active={tab}
      onChange={setTab}
    >
      {tab === "overview" ? (
      <div className="rounded-2xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex items-center gap-4 sm:gap-5">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={display} className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-[color-mix(in_srgb,var(--accent)_40%,transparent)] sm:h-20 sm:w-20" />
          ) : (
            <DefaultAvatar className="h-16 w-16 ring-2 ring-[color-mix(in_srgb,var(--accent)_30%,transparent)] sm:h-20 sm:w-20" label={display ? `${display} profile picture` : "Default profile picture"} />
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-[var(--text)] sm:text-xl">{display}</p>
            <p className="truncate text-sm text-[var(--text-muted)]">{user?.email}</p>
            {memberSince && <p className="mt-1 text-xs text-[var(--text-dim-2)]">Member since {formatDate(memberSince)}</p>}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[color-mix(in_srgb,var(--line)_7%,transparent)] bg-[color-mix(in_srgb,var(--line)_7%,transparent)] sm:grid-cols-4">
          {statItems.map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-[var(--surface)] px-4 py-3">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]"><Icon className="h-3.5 w-3.5 text-[var(--accent)]" />{label}</div>
              <p className="mt-1 text-xl font-semibold text-[var(--text)]">{value}</p>
            </div>
          ))}
        </div>
      </div>

      ) : (
      <div className="rounded-2xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface)] p-5 sm:p-6">
        <h3 className="text-base font-semibold text-[var(--text)]">Personal details</h3>
        <p className="mt-0.5 text-sm text-[var(--text-muted)]">How you appear in TrackMate.</p>
        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">Full name</span>
            <input className={field} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">Email</span>
            <input className={field} value={user?.email || ""} disabled />
          </label>
          <AvatarPicker value={avatarUrl} name={display} onChange={setAvatarUrl} onRemove={handleRemovePhoto} />
        </div>
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
      </div>
      )}
    </SplitLayout>
  );
}
