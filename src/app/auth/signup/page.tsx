"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { signupErrorMessage } from "@/lib/auth-errors";
import { Button } from "@/components/ui/Button";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { Input } from "@/components/ui/Input";
import { UserPlus } from "lucide-react";

export default function SignUpPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const { signUp } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) return setError("Full name is required");
    if (!email.trim()) return setError("Email is required");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    if (password !== confirmPassword) return setError("Passwords do not match");

    setLoading(true);
    try {
      const signedIn = await signUp(email, password, fullName);
      if (signedIn) router.replace("/dashboard");
      else setCheckEmail(true);
    } catch (err) {
      setError(signupErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (checkEmail) {
    return (
      <div role="status" className="space-y-4 text-center">
        <h1 className="text-2xl font-bold">Check your email</h1>
        <p>Follow the confirmation link in your email before signing in.</p>
        <Link className="inline-block text-[var(--accent)]" href="/auth/login">Sign in</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-xl bg-[color-mix(in_srgb,var(--accent-hover)_10%,transparent)] flex items-center justify-center mx-auto mb-4">
          <UserPlus className="w-6 h-6 text-[var(--accent-hover)]" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text)]">Create Account</h1>
        <p className="text-[var(--text-muted)] mt-1">Start tracking your productivity today</p>
      </div>

      {error && (
        <div className="bg-[var(--err-bg)] text-[var(--err-text)] text-sm rounded-xl px-4 py-3 mb-6">{error}</div>
      )}

      <GoogleButton />

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-[color-mix(in_srgb,var(--line)_12%,transparent)]" />
        <span className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">or</span>
        <span className="h-px flex-1 bg-[color-mix(in_srgb,var(--line)_12%,transparent)]" />
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="John Doe" required />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@example.com" required />
        <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
        <Input label="Confirm Password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" required />
        <Button type="submit" variant="primary" fullWidth loading={loading}>Create Account</Button>
      </form>

      <p className="text-center text-sm text-[var(--text-muted)] mt-6">
        Already have an account?{" "}
        <Link href="/auth/login" className="text-[var(--accent-hover)] font-medium hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
