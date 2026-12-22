"use client";

import { Menu, Bell } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import Link from "next/link";
import { useEffect, useState } from "react";

interface TopBarProps {
  overHero?: boolean;
  title?: string;
  onMenuClick: () => void;
  notificationCount?: number;
  user?: { name: string; avatar_url: string };
}

export function TopBar({ onMenuClick, notificationCount = 0, user, overHero = false }: TopBarProps) {
  const [atTop, setAtTop] = useState(true);
  // The saved photo lives on the profile row. Keep a local copy so a new photo
  // shows here the moment it is saved, without waiting for a reload.
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || "");
  useEffect(() => { setAvatarUrl(user?.avatar_url || ""); }, [user?.avatar_url]);
  useEffect(() => {
    const onProfile = async () => {
      try {
        const res = await fetch("/api/profile");
        if (!res.ok) return;
        const data = (await res.json()) as { avatar_url?: string | null };
        setAvatarUrl(data.avatar_url || "");
      } catch {
        /* keep the current photo */
      }
    };
    window.addEventListener("trackmate:profile-updated", onProfile);
    return () => window.removeEventListener("trackmate:profile-updated", onProfile);
  }, []);
  useEffect(() => {
    if (!overHero) return;
    const sync = () => setAtTop(window.scrollY <= 4);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [overHero]);

  return (
    <header className={`h-16 border-b flex items-center justify-between px-4 lg:px-6 sticky top-0 z-20 transition-colors ${overHero && atTop ? "bg-transparent border-transparent" : "bg-[color-mix(in_srgb,var(--bg)_85%,transparent)] backdrop-blur-md border-[color-mix(in_srgb,var(--line)_8%,transparent)] lg:border-transparent!"}`}>
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-[var(--text-muted)] hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <div data-compact={overHero && !atTop} className="topbar-actions flex items-center gap-3">
        <Link
          href="/notifications"
          aria-label="Notifications"
          className="relative p-2 rounded-xl text-[var(--text-muted)] hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] transition-colors"
        >
          <Bell className="w-5 h-5" />
          {notificationCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-[var(--err-bg)] text-[var(--err-text)] text-xs rounded-full flex items-center justify-center font-medium">
              {notificationCount > 9 ? "9+" : notificationCount}
            </span>
          )}
        </Link>
        <Link href="/profile" aria-label="Profile" className="hover:opacity-80 transition-opacity">
          <Avatar src={avatarUrl} name={user?.name} size="sm" className="topbar-avatar" />
        </Link>
      </div>
    </header>
  );
}
