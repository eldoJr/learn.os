"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Logo } from "./ui";

/** Centered card for sign-in and sign-up. Sends signed-in users to the dashboard. */
export function AuthShell({ title, footer, children }: { title: string; footer: React.ReactNode; children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-lv8 px-lv6 py-lv11">
      <Link href="/" aria-label="LearnOS home">
        <Logo />
      </Link>
      <div className="w-full max-w-sm rounded-2xl bg-surface p-lv8 shadow-raised">
        <h1 className="mb-lv7 text-xl font-bold">{title}</h1>
        {children}
      </div>
      <p className="text-sm text-ink-sub">{footer}</p>
    </main>
  );
}
