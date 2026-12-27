"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Undo2,
  Users,
} from "lucide-react";
import { useClassRescue } from "./ClassRescueContext";
import { CollegeBadgeStrip } from "./CollegeStickers";
import { Tilt3D } from "./Tilt3D";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/schedule", label: "Schedule Grid", icon: CalendarDays },
  { href: "/availability", label: "Availability", icon: Users },
  { href: "/history", label: "Change History", icon: History },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    username,
    darkMode,
    toggleDarkMode,
    apiStatus,
    activeClashCount,
    appliedHistory,
    canUndo,
    undo,
    reset,
  } = useClassRescue();

  const currentNav =
    NAV_ITEMS.find((n) => pathname.startsWith(n.href)) ?? NAV_ITEMS[0];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[1520px] flex-col gap-4 p-3 sm:p-5 lg:flex-row lg:gap-5 lg:p-6">
      {/* Floating Rounded 3D Sidebar */}
      <aside className="card-3d flex w-full flex-col rounded-3xl border border-white/80 bg-white/92 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/92 lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between px-5 py-5 lg:border-b lg:border-slate-100 dark:lg:border-slate-800">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="icon-3d flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3da5f5] to-[#2563eb] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
                ClassRescue
              </p>
              <p className="text-[11px] font-medium text-[#2563eb] dark:text-sky-400">
                College Portal
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded-xl bg-slate-100 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Out
            </button>
          </div>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:px-3.5 lg:py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#3da5f5] text-white shadow-md shadow-sky-500/25"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {item.href === "/history" && appliedHistory.length > 0 && (
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                    }`}
                  >
                    {appliedHistory.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Warm Coral 3D Tilting Highlight Card */}
        <div className="hidden px-4 pb-3 lg:block">
          <Tilt3D maxTilt={10} className="rounded-2xl">
            <div className="rounded-2xl bg-gradient-to-br from-[#ff9457] via-[#ff7e47] to-[#f05623] p-4 text-white shadow-lg shadow-orange-500/30">
              <p className="text-xs font-bold tracking-wide uppercase opacity-90">
                Step by step
              </p>
              <p className="mt-1 text-sm font-bold leading-snug">
                Clash-free rescue in seconds
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/90">
                Report disruption → Review options → Apply &amp; notify students.
              </p>
            </div>
          </Tilt3D>
        </div>

        <div className="hidden border-t border-slate-100 p-4 dark:border-slate-800 lg:block">
          <div className="mb-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Coordinator
            </p>
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {username}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus.geminiConfigured ? "bg-emerald-500" : "bg-[#3da5f5]"
                }`}
              />
              {apiStatus.geminiConfigured
                ? `Gemini (${apiStatus.model})`
                : "Local parser ready"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Panel */}
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/80 bg-white/92 px-5 py-4 shadow-xl shadow-indigo-950/8 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/92 sm:px-6">
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {currentNav.label}
            </h1>
            <div className="hidden sm:block">
              <CollegeBadgeStrip compact />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ring-1 ${
                activeClashCount === 0
                  ? "bg-[#ecfdf3] text-[#15803d] ring-[#b7ebd0] dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-700"
                  : "bg-rose-50 text-rose-700 ring-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:ring-rose-700"
              }`}
            >
              {activeClashCount === 0 ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
              {activeClashCount === 0
                ? "0 clashes"
                : `${activeClashCount} clash${activeClashCount > 1 ? "es" : ""}`}
            </span>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:inline-flex"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {darkMode ? "Light" : "Dark"}
            </button>

            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>

            <button
              type="button"
              onClick={reset}
              className="btn-3d inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-5">{children}</main>
      </div>
    </div>
  );
}
