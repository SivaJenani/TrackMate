"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, CheckSquare, Flame,
  CalendarDays, Bell, Settings, X, LogOut, 
} from "lucide-react";
import { cn } from "@/lib/utils";
import LogoMark from "@/components/layout/Logo";

function SidebarToggleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className={className} aria-hidden="true">
      <rect x="2.5" y="3" width="15" height="14" rx="4" />
      <path d="M7 8v4" />
    </svg>
  );
}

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

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Goals", href: "/goals", icon: GoalTargetIcon },
  { label: "Habits", href: "/habits", icon: Flame },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Notifications", href: "/notifications", icon: Bell },
];

interface SidebarProps {
  user: { name: string; email: string; avatar_url: string };
  isOpen: boolean;
  onClose: () => void;
  onSignOut?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({ user, isOpen, onClose, onSignOut, collapsed = false, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();

  // Logo colours follow the theme. Dark keeps the original mark exactly.
  // ?logo=0|1|2|3 pins a light-mode variant so they can be compared side by side.
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [logoVariant, setLogoVariant] = useState("1");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("logo");
    if (q) setLogoVariant(q);
    const read = () => setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  const LIGHT_LOGOS: Record<string, { ring: string; accent: string }> = {
    "0": { ring: "#FFFFFF", accent: "#36D2FF" },
    "1": { ring: "var(--accent)", accent: "var(--accent)" },
    "2": { ring: "#34D399", accent: "#34D399" },
    "3": { ring: "#0F172A", accent: "#0F172A" },
    "4": { ring: "#0F172A", accent: "#36D2FF" },
  };
  const logo = theme === "light"
    ? (LIGHT_LOGOS[logoVariant] || LIGHT_LOGOS["1"])
    : { ring: "#FFFFFF", accent: "#36D2FF" };

  const label = (rail: boolean) =>
    cn(
      "overflow-hidden whitespace-nowrap transition-[opacity,max-width] duration-300 ease-in-out",
      rail ? "max-w-0 opacity-0" : "max-w-[160px] opacity-100"
    );

  const itemClass = (active: boolean, extra = "") =>
    cn(
      "flex items-center gap-3 h-10 px-[10px] rounded-xl text-sm font-medium transition-colors duration-200",
      active ? "bg-[var(--accent)]/15 text-[var(--accent)]" : "text-[var(--text-muted)] hover:text-white hover:bg-[var(--surface-5)]",
      extra
    );

  const renderContent = (rail: boolean, drawer = false) => (
    <div className="flex flex-col h-full w-full bg-[var(--bg)] text-[var(--text-white)]">
      {/* Header: logo (becomes the expand button in the rail) + collapse toggle */}
      <div className="flex items-center h-[68px] px-[13px] shrink-0">
        <button
          type="button"
          onClick={rail ? onToggleCollapse : undefined}
          aria-label={rail ? "Expand sidebar" : "TrackMate"}
          title={rail ? "Expand sidebar" : undefined}
          tabIndex={rail ? 0 : -1}
          className={cn(
            "group relative w-10 h-10 shrink-0 rounded-full flex items-center justify-center transition-colors",
            rail ? "cursor-pointer hover:bg-[color-mix(in_srgb,var(--line)_10%,transparent)] hover:rounded-full" : "cursor-default"
          )}
        >
          <span
            className={cn(
              "w-9 h-9 flex items-center justify-center transition-opacity duration-200",
              rail && "group-hover:opacity-0"
            )}
          >
            <LogoMark className="w-8 h-8" ring={logo.ring} accent={logo.accent} />
          </span>
          {rail && (
            <SidebarToggleIcon className="absolute w-5 h-5 text-[var(--text-white)] opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          )}
        </button>
        <span className={cn("ml-3 text-lg font-semibold tracking-tight", label(rail))}>TrackMate</span>
        {drawer ? (
          <button onClick={onClose} aria-label="Close menu" className="ml-auto mr-1 text-[var(--text-muted)] hover:text-[var(--text-white)]">
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            tabIndex={rail ? -1 : 0}
            className={cn(
              "ml-auto mr-1 w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-white)] hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] transition-[opacity,colors] duration-300",
              rail && "opacity-0 pointer-events-none"
            )}
          >
            <SidebarToggleIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-[13px] py-2 space-y-1 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              title={rail ? item.label : undefined}
              aria-label={item.label}
              className={itemClass(isActive)}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className={label(rail)}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-[13px] pb-4 pt-3 space-y-1 overflow-hidden">
        <Link
          href="/settings"
          onClick={onClose}
          title={rail ? "Settings" : undefined}
          aria-label="Settings"
          className={itemClass(false)}
        >
          <Settings className="w-5 h-5 shrink-0" />
          <span className={label(rail)}>Settings</span>
        </Link>
        <button
          onClick={onSignOut}
          title={rail ? "Sign Out" : undefined}
          aria-label="Sign Out"
          className={itemClass(false, "w-full hover:!text-red-400")}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span className={label(rail)}>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:fixed lg:left-0 lg:top-0 lg:bottom-0 z-30 bg-[var(--bg)] overflow-hidden transition-[width] duration-300 ease-in-out",
          collapsed ? "lg:w-[68px]" : "lg:w-64"
        )}
      >
        {renderContent(collapsed)}
      </aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", bounce: 0.1, duration: 0.4 }}
              className="fixed inset-y-0 left-0 w-64 z-50 lg:hidden"
            >
              {renderContent(false, true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
