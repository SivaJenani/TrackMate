"use client";

import { useState, useMemo, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/components/theme/ThemeProvider";

interface DashboardLayoutProps {
  children: React.ReactNode;
  adminPath?: string;
  user: { name: string; email: string; avatar_url: string };
}

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/tasks": "My Tasks",
  "/goals": "Goals",
  "/habits": "Habit Tracker",
  "/calendar": "Calendar",
  "/notifications": "Notifications",
  "/profile": "Profile",
  "/settings": "Settings",
};

export function DashboardLayout({ children, user, adminPath }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      if (localStorage.getItem("trackmate:sidebar-collapsed") === "1") setCollapsed(true);
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem("trackmate:sidebar-collapsed", next ? "1" : "0"); } catch {}
      return next;
    });
  };
  const router = useRouter();
  const { signOut } = useAuth();
  const { theme } = useTheme();

  const title = useMemo(() => pageTitles[pathname] || "Dashboard", [pathname]);

  const handleSignOut = async () => {
    await signOut();
    router.push("/auth/login");
  };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Sidebar
        user={user}
        adminPath={adminPath}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSignOut={handleSignOut}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
      />
      <div className={collapsed ? "lg:pl-[68px] transition-[padding] duration-300" : "lg:pl-64 transition-[padding] duration-300"}>
        <TopBar
          overHero={pathname === "/dashboard"}
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
          user={user}
        />
        <main className="p-4 lg:p-6 w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
