"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function RegisterPage() {
  const { register } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await register({
        name: String(f.get("name")),
        email: String(f.get("email")),
        password: String(f.get("password")),
        role: f.get("role") === "INSTRUCTOR" ? "INSTRUCTOR" : "STUDENT",
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      footer={
        <>
          Already registered?{" "}
          <Link href="/login" className="font-bold text-accent-text underline-offset-2 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-lv7">
        {error && <Notice>{error}</Notice>}
        <Field label="Full name" name="name" required minLength={2} maxLength={80} autoComplete="name" enterKeyHint="next" />
        <Field
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
        />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          hint="At least 8 characters."
          enterKeyHint="next"
        />
        <fieldset className="flex flex-col gap-lv3">
          <legend className="mb-lv2 text-sm font-bold text-ink-sub">I want to</legend>
          {[
            ["STUDENT", "Learn from courses"],
            ["INSTRUCTOR", "Teach and publish courses"],
          ].map(([value, text]) => (
            <label key={value} className="flex min-h-10 cursor-pointer items-center gap-lv4 rounded-lg border border-line-mid px-lv5 text-sm has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
              <input type="radio" name="role" value={value} defaultChecked={value === "STUDENT"} className="accent-accent" />
              {text}
            </label>
          ))}
        </fieldset>
        <Button type="submit" size="large" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
