// Force dynamic rendering for auth pages (they use Supabase client which requires valid env vars)
export const dynamic = "force-dynamic";

import LogoMark from "@/components/layout/Logo";
import Link from "next/link";
import { supabaseConfig } from "@/lib/supabase/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-4">
      <Link href="/" className="flex items-center gap-2.5 mb-8">
        <LogoMark className="w-10 h-10" />
        <span className="text-2xl font-bold text-[var(--text)]">TrackMate</span>
      </Link>
      <div className="auth-card w-full max-w-md bg-[var(--surface-2)] rounded-2xl shadow-xl shadow-black/30 border border-[color-mix(in_srgb,var(--line)_8%,transparent)] p-8">
        {supabaseConfig() ? children : (
          <p role="alert">Sign-in is temporarily unavailable. Please try again later.</p>
        )}
      </div>
    </div>
  );
}
