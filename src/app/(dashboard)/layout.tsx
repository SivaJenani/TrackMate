"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ReminderWatcher } from "@/components/reminders/ReminderWatcher";
import { PushSetup } from "@/components/reminders/PushSetup";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const userId = user?.id;
  const [adminNav, setAdminNav] = useState<{ userId: string; path: string } | null>(null);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    void fetch('/api/admin-navigation', { cache: 'no-store', signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data: { path?: unknown } | null) => {
        if (!controller.signal.aborted && typeof data?.path === 'string' && /^\/manage-[a-f0-9]{32}$/.test(data.path)) {
          setAdminNav({ userId, path: data.path });
        }
      }).catch(() => {});
    return () => controller.abort();
  }, [userId]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/auth/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[var(--accent-hover)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[var(--text-muted)] font-medium">Loading TrackMate...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <DashboardLayout
      adminPath={adminNav?.userId === user.id ? adminNav.path : undefined}
      user={{
        name: user.user_metadata?.full_name || user.email?.split("@")[0] || "User",
        email: user.email || "",
        avatar_url: user.user_metadata?.avatar_url || "",
      }}
    >
      <ReminderWatcher />
      <PushSetup />
      {children}
    </DashboardLayout>
  );
}
