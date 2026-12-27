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
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ring-1 transition hover:-translate-y-0.5 ${s.color}`}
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
      className="scene-3d pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      {/* Glossy 3D floating spheres */}
      <div
        className="animate-float-3d-slow absolute -top-10 left-[14%] h-40 w-40 rounded-full opacity-75 blur-[1px]"
        style={{
          background:
            "radial-gradient(circle at 30% 28%, #ffffff 0%, #93c5fd 38%, #4f46e5 100%)",
          boxShadow: "0 30px 60px -15px rgba(79, 70, 229, 0.45)",
        }}
      />
      <div
        className="animate-float-3d absolute right-[8%] bottom-[10%] h-48 w-48 rounded-full opacity-70 blur-[1px]"
        style={{
          background:
            "radial-gradient(circle at 32% 28%, #fff7ed 0%, #fdba74 42%, #f97316 100%)",
          boxShadow: "0 32px 64px -16px rgba(249, 115, 22, 0.4)",
        }}
      />
      <div
        className="animate-float-3d-slow absolute bottom-[18%] left-[7%] h-24 w-24 rounded-full opacity-75"
        style={{
          background:
            "radial-gradient(circle at 30% 25%, #ecfdf5 0%, #6ee7b7 45%, #10b981 100%)",
          boxShadow: "0 20px 40px -12px rgba(16, 185, 129, 0.4)",
        }}
      />

      {/* 3D Floating Campus Badges */}
      <div className="animate-float-3d card-3d absolute top-14 left-10 hidden items-center gap-2.5 rounded-2xl border border-white/85 bg-white/90 px-4 py-2.5 text-xs font-bold text-slate-800 backdrop-blur-md lg:flex">
        <span className="icon-3d flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#3da5f5] to-[#2563eb] text-white">
          <GraduationCap className="h-4 w-4" />
        </span>
        Campus Academic Portal
      </div>
      <div className="animate-float-3d-slow card-3d absolute top-16 right-12 hidden items-center gap-2.5 rounded-2xl border border-white/85 bg-white/90 px-4 py-2.5 text-xs font-bold text-slate-800 backdrop-blur-md lg:flex">
        <span className="icon-3d flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff9457] to-[#ea580c] text-white">
          <FlaskConical className="h-4 w-4" />
        </span>
        Lab-Safe Scheduling
      </div>
      <div className="animate-float-3d card-3d absolute bottom-14 left-16 hidden items-center gap-2.5 rounded-2xl border border-white/85 bg-white/90 px-4 py-2.5 text-xs font-bold text-slate-800 backdrop-blur-md lg:flex">
        <span className="icon-3d flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#34d399] to-[#059669] text-white">
          <BookOpen className="h-4 w-4" />
        </span>
        Semester III · 2026
      </div>
      <div className="animate-float-3d-slow card-3d absolute right-14 bottom-20 hidden items-center gap-2.5 rounded-2xl border border-white/85 bg-white/90 px-4 py-2.5 text-xs font-bold text-slate-800 backdrop-blur-md lg:flex">
        <span className="icon-3d flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#a78bfa] to-[#6d28d9] text-white">
          <Bell className="h-4 w-4" />
        </span>
        Zero Double-Bookings
      </div>
    </div>
  );
}
