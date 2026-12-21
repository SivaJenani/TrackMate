"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function PasswordPage() {
  const { updatePassword } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password"));
    if (password !== fields.get("confirmation")) {
      setError("Passwords do not match.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updatePassword(password);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your password. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="mx-auto max-w-md space-y-5 rounded-2xl bg-[var(--surface)] p-6">
    <h1 className="text-xl font-bold">Set a new password</h1>
    {saved ? <div className="space-y-4">
      <p role="status">Your password has been updated.</p>
      <Link className="text-[var(--accent)]" href="/dashboard">Continue to dashboard</Link>
    </div> : <form onSubmit={submit} className="space-y-4">
      <Input label="New password" name="password" type="password" autoComplete="new-password" minLength={6} required />
      <Input label="Confirm new password" name="confirmation" type="password" autoComplete="new-password" minLength={6} required />
      {error && <p role="alert">{error}</p>}
      <Button type="submit" loading={saving}>Update password</Button>
    </form>}
  </section>;
}
