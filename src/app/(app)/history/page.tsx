"use client";

import Link from "next/link";
import { ArrowLeft, Wrench } from "lucide-react";
import { useClassRescue } from "@/components/ClassRescueContext";

export default function HistoryPage() {
  const { appliedHistory } = useClassRescue();

  return (
    <section className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Applied Rescue History
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            All disruptions and repairs applied during this session
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>

      {appliedHistory.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
          No rescues applied yet. Go to{" "}
          <Link href="/dashboard" className="font-semibold text-indigo-600 underline">
            Dashboard
          </Link>{" "}
          to report a disruption and apply a fix.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {appliedHistory.map((plan, idx) => (
            <div
              key={plan.disruption.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  #{appliedHistory.length - idx} · {plan.disruption.name} (
                  {plan.disruption.type}) unavailable{" "}
                  {plan.disruption.periods.join(", ")}
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                  {plan.conflicts.length} clashes
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Message: &ldquo;{plan.disruption.rawMessage}&rdquo;
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {plan.proposedChanges.map((c) => (
                  <li key={c.entryId} className="flex flex-wrap items-center gap-2">
                    <span>
                      • <strong>{c.className} {c.subject}:</strong>{" "}
                      {c.after
                        ? `${c.before.time}/${c.before.faculty}/${c.before.room} → ${c.after.time}/${c.after.faculty}/${c.after.room}`
                        : "Impossible to reschedule"}
                    </span>
                    {c.isRepair && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-900/70 dark:text-indigo-200">
                        <Wrench className="h-3 w-3" />
                        Repaired old fix
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
