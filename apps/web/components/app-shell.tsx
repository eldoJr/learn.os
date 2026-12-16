"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Icon, type IconName } from "./icons";
import { Logo } from "./ui";

type NavItem = { href: string; label: string; icon: IconName };

const STUDENT_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home" },
  { href: "/courses", label: "Browse courses", icon: "compass" },
  { href: "/certificates", label: "Certificates", icon: "award" },
];
const INSTRUCTOR_NAV: NavItem[] = [
  { href: "/instructor", label: "My courses", icon: "chart" },
  { href: "/instructor/new", label: "Create course", icon: "plus" },
];

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-10 items-center gap-lv4 rounded-lg px-lv5 text-sm transition-colors duration-300 ${
        active ? "bg-accent-soft font-bold text-accent-text" : "font-bold text-ink-sub hover:bg-tint"
      }`}
    >
      <Icon name={item.icon} size={15} />
      {item.label}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (!user) {
    return (
      <div className="grid flex-1 place-items-center text-xs text-ink-sub" role="status">
        Loading…
      </div>
    );
  }

  const isActive = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
  const teaches = user.role !== "STUDENT";
  const close = () => setOpen(false);
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-lv1">
      <p className="px-lv5 pb-lv2 text-xs font-bold text-ink-faint">Learn</p>
      {STUDENT_NAV.map((i) => (
        <NavLink key={i.href} item={i} active={isActive(i.href)} onNavigate={close} />
      ))}
      {teaches && (
        <>
          <p className="mt-lv8 px-lv5 pb-lv2 text-xs font-bold text-ink-faint">Teach</p>
          {INSTRUCTOR_NAV.map((i) => (
            <NavLink key={i.href} item={i} active={isActive(i.href)} onNavigate={close} />
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-surface p-lv6 md:flex print:hidden">
        <Link href="/dashboard" className="mb-lv8 px-lv5 pt-lv2" aria-label="LearnOS dashboard">
          <Logo />
        </Link>
        {nav}
        <div className="mt-auto flex items-center gap-lv3 rounded-xl bg-tint p-lv3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs capitalize text-ink-sub">{user.role.toLowerCase()}</p>
          </div>
          <button
            type="button"
            aria-label="Sign out"
            title="Sign out"
            className="grid size-8 place-items-center rounded-full text-ink-sub hover:bg-tint-2"
            onClick={async () => {
              await logout();
              router.replace("/login");
            }}
          >
            <Icon name="logout" size={15} />
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-lv4 border-b border-line bg-surface/95 px-lv6 backdrop-blur md:px-lv10 print:hidden">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full hover:bg-tint md:hidden"
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" />
          </button>
          <search className="w-full max-w-md">
            <form action="/courses" method="GET" className="relative">
              <label htmlFor="global-search" className="sr-only">
                Search courses
              </label>
              <Icon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-sub" />
              <input
                id="global-search"
                name="q"
                type="search"
                placeholder="Search courses"
                className="field-input !min-h-10 !pl-9 text-sm"
              />
            </form>
          </search>
        </header>

        {open && (
          <div className="fixed inset-0 z-30 md:hidden print:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-[var(--color-overlay-medium)]" onClick={close} />
            <div id="mobile-nav" role="dialog" aria-label="Menu" className="absolute inset-y-0 left-0 flex w-72 flex-col bg-surface p-lv6 shadow-pop">
              <div className="mb-lv8 flex items-center justify-between px-lv5 pt-lv2">
                <Logo />
                <button type="button" aria-label="Close menu" onClick={close} className="grid size-8 place-items-center rounded-full hover:bg-tint">
                  <Icon name="x" size={15} />
                </button>
              </div>
              {nav}
              <button
                type="button"
                className="mt-auto flex min-h-10 items-center gap-lv4 rounded-lg px-lv5 text-sm font-bold text-ink-sub hover:bg-tint"
                onClick={async () => {
                  await logout();
                  router.replace("/login");
                }}
              >
                <Icon name="logout" size={15} />
                Sign out
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-5xl flex-1 px-lv6 py-lv8 md:px-lv10 md:py-lv10 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  );
}
