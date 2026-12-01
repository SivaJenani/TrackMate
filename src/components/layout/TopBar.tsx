"use client";

import { Menu, Bell, Activity } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navItems } from "./Sidebar";

interface TopBarProps {
  title: string;
  onMenuClick: () => void;
  onDesktopMenuClick?: () => void;
  desktopOpen?: boolean;
  notificationCount?: number;
  user?: { name: string; avatar_url: string };
}

export function TopBar({ title, onMenuClick, onDesktopMenuClick, desktopOpen = true, notificationCount = 0, user }: TopBarProps) {
  const pathname = usePathname();
  return (
    <div className="sticky top-0 z-20 px-3 lg:px-6 pt-3">
      <header className="h-16 bg-[#0E1424] border border-white/10 rounded-2xl shadow-lg shadow-black/40 flex items-center justify-between px-3 lg:px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-xl text-[#8fa0a6] hover:bg-white/5 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          {!desktopOpen && (
            <>
              <button
                onClick={onDesktopMenuClick}
                aria-label="Open sidebar"
                className="hidden lg:block p-2 rounded-xl text-[#8fa0a6] hover:bg-white/5 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="hidden lg:flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#00B4F0] flex items-center justify-center">
                  <Activity className="w-4 h-4 text-white" />
                </div>
                <div className="leading-tight">
                  <span className="block text-base font-bold text-white">TrackMate</span>
                  <span className="block text-[9px] font-semibold tracking-[0.18em] text-[#36D2FF]">SMART TRACKING</span>
                </div>
              </div>
            </>
          )}
          <h1 className={cn("text-lg font-semibold text-[#ecf0e5] truncate", !desktopOpen && "lg:hidden")}>{title}</h1>
        </div>

        {!desktopOpen && (
          <nav className="hidden lg:flex items-center gap-1 bg-white/5 rounded-full p-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-sm font-semibold transition-colors",
                    isActive ? "bg-[#36D2FF]/15 text-[#36D2FF]" : "text-gray-400 hover:text-white"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-3">
          <Link
            href="/notifications"
            className="relative p-2 rounded-xl text-[#8fa0a6] hover:bg-white/5 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {notificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                {notificationCount > 9 ? "9+" : notificationCount}
              </span>
            )}
          </Link>
          <Link href="/profile" className="hover:opacity-80 transition-opacity">
            <Avatar src={user?.avatar_url} name={user?.name} size="sm" />
          </Link>
        </div>
      </header>
    </div>
  );
}
