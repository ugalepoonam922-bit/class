"use client";

import {
  Bell,
  BookOpen,
  Building2,
  FlaskConical,
  GraduationCap,
} from "lucide-react";

export function CollegeBadgeStrip({ compact = false }: { compact?: boolean }) {
  const stickers = [
    {
      icon: GraduationCap,
      label: "Dept. of CS & IT",
      color:
        "bg-[#eaf3ff] text-[#2563eb] ring-[#cfe3ff] dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/70",
    },
    {
      icon: Building2,
      label: "Academic Block",
      color:
        "bg-[#fff2eb] text-[#d95826] ring-[#ffd8c4] dark:bg-orange-950/50 dark:text-orange-300 dark:ring-orange-800/60",
    },
    {
      icon: BookOpen,
      label: "SY-A & SY-B",
      color:
        "bg-[#ecfdf3] text-[#15803d] ring-[#c7f0d8] dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60",
    },
    {
      icon: FlaskConical,
      label: "Labs 1 & 2",
      color:
        "bg-[#f5f0ff] text-[#6d28d9] ring-[#e3d5ff] dark:bg-purple-950/50 dark:text-purple-300 dark:ring-purple-800/60",
    },
    {
      icon: Bell,
      label: "10 AM – 1 PM",
      color:
        "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {(compact ? stickers.slice(0, 3) : stickers).map((s) => {
        const Icon = s.icon;
        return (
          <span
            key={s.label}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${s.color}`}
          >
            <Icon className="h-3.5 w-3.5" />
            {s.label}
          </span>
        );
      })}
    </div>
  );
}

export function FloatingCollegeStickers() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      <div className="absolute top-10 left-10 hidden items-center gap-2 rounded-2xl border border-white/80 bg-white/85 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-lg shadow-indigo-900/10 backdrop-blur-md lg:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#eaf3ff] text-[#2563eb]">
          <GraduationCap className="h-4 w-4" />
        </span>
        Campus Academic Portal
      </div>
      <div className="absolute top-14 right-12 hidden items-center gap-2 rounded-2xl border border-white/80 bg-white/85 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-lg shadow-indigo-900/10 backdrop-blur-md lg:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#fff2eb] text-[#e05d2c]">
          <FlaskConical className="h-4 w-4" />
        </span>
        Lab-Safe Scheduling
      </div>
      <div className="absolute bottom-12 left-12 hidden items-center gap-2 rounded-2xl border border-white/80 bg-white/85 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-lg shadow-indigo-900/10 backdrop-blur-md lg:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#ecfdf3] text-[#16a34a]">
          <BookOpen className="h-4 w-4" />
        </span>
        Semester III · 2026
      </div>
      <div className="absolute right-12 bottom-12 hidden items-center gap-2 rounded-2xl border border-white/80 bg-white/85 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-lg shadow-indigo-900/10 backdrop-blur-md lg:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#f5f0ff] text-[#6d28d9]">
          <Bell className="h-4 w-4" />
        </span>
        Zero Double-Bookings
      </div>
    </div>
  );
}
