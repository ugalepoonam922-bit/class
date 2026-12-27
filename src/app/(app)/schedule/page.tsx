"use client";

import { BookOpen, FlaskConical } from "lucide-react";
import { useClassRescue } from "@/components/ClassRescueContext";
import { CollegeBadgeStrip } from "@/components/CollegeStickers";
import { Tilt3D } from "@/components/Tilt3D";
import { KNOWN_CLASSES } from "@/lib/data";
import { PERIODS } from "@/lib/types";

export default function SchedulePage() {
  const { timetable, appliedEntryIds } = useClassRescue();

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/80 bg-white/95 p-5 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Visual Period × Class Schedule Matrix
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Live timetable across all periods — Green normal · Yellow changed · Purple lab
            </p>
          </div>
          <CollegeBadgeStrip compact />
        </div>
      </div>

      <section className="overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="overflow-x-auto p-6">
          <div className="grid min-w-[580px] grid-cols-[120px_1fr_1fr] gap-4">
            <div />
            {KNOWN_CLASSES.map((cls) => (
              <div
                key={cls}
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-50 py-3 text-sm font-bold tracking-wider text-indigo-900 uppercase dark:bg-indigo-950/70 dark:text-indigo-200"
              >
                <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                {cls}
              </div>
            ))}
            {PERIODS.map((period) => (
              <div key={period} className="contents">
                <div className="flex items-center justify-center rounded-xl bg-slate-100 px-3 py-6 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {period}
                </div>
                {KNOWN_CLASSES.map((cls) => {
                  const slot = timetable.find(
                    (e) => e.time === period && e.className === cls
                  );
                  if (!slot) {
                    return (
                      <div
                        key={`${period}-${cls}`}
                        className="flex items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-xs font-medium text-slate-400 dark:border-slate-700 dark:bg-slate-800/40"
                      >
                        Free Period
                      </div>
                    );
                  }
                  const changed = appliedEntryIds.has(slot.id);
                  return (
                    <Tilt3D key={`${period}-${cls}`} maxTilt={8} className="rounded-2xl">
                      <div
                        className={`card-3d rounded-2xl border p-5 ${
                          changed
                            ? "border-amber-300 bg-amber-50/85 dark:border-amber-700 dark:bg-amber-950/45"
                            : slot.isLab
                              ? "border-purple-200 bg-purple-50/75 dark:border-purple-800 dark:bg-purple-950/45"
                              : "border-emerald-200 bg-emerald-50/45 dark:border-emerald-900 dark:bg-emerald-950/25"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-bold text-slate-900 dark:text-white">
                            {slot.subject}
                          </span>
                          {slot.isLab && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                              <FlaskConical className="h-3 w-3" />
                              LAB
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                          Faculty:{" "}
                          <strong className="text-slate-900 dark:text-white">
                            {slot.faculty}
                          </strong>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                          Room:{" "}
                          <strong className="text-slate-900 dark:text-white">
                            {slot.room}
                          </strong>
                        </p>
                        {changed && (
                          <span className="mt-2.5 inline-block rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                            Updated
                          </span>
                        )}
                      </div>
                    </Tilt3D>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
