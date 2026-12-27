"use client";

import { useClassRescue } from "@/components/ClassRescueContext";
import { CollegeBadgeStrip } from "@/components/CollegeStickers";
import {
  KNOWN_ROOMS,
  KNOWN_TEACHERS,
  ROOM_INFO,
  TEACHER_AVAILABILITY,
} from "@/lib/data";
import { buildUnavailabilityMap, getTeacherWorkload } from "@/lib/scheduler";
import { PERIODS } from "@/lib/types";

export default function AvailabilityPage() {
  const { timetable, disruptions } = useClassRescue();
  const unavailMap = buildUnavailabilityMap(disruptions);
  const workload = getTeacherWorkload(timetable);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/80 bg-white/95 p-5 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Faculty &amp; Room Availability
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Strict availability matrix updated with remembered disruptions
            </p>
          </div>
          <CollegeBadgeStrip />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Faculty Availability &amp; Daily Workload
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-500 uppercase dark:bg-slate-800/70 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Faculty</th>
                  <th className="px-2 py-3 text-center">Load</th>
                  {PERIODS.map((p) => (
                    <th key={p} className="px-3 py-3 text-center">
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {KNOWN_TEACHERS.map((teacher) => (
                  <tr key={teacher}>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white">
                      {teacher}
                    </td>
                    <td className="px-2 py-3 text-center font-bold text-indigo-700 dark:text-indigo-400">
                      {workload[teacher] ?? 0}
                    </td>
                    {PERIODS.map((period) => {
                      const isOut =
                        unavailMap.teachers.get(teacher)?.has(period) ?? false;
                      const teaching = timetable.find(
                        (e) => e.faculty === teacher && e.time === period
                      );
                      const listedFree =
                        TEACHER_AVAILABILITY[teacher]?.includes(period) ?? false;
                      return (
                        <td key={period} className="px-2 py-3 text-center">
                          {isOut ? (
                            <span className="inline-block rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-800 dark:bg-rose-900/70 dark:text-rose-200">
                              Out
                            </span>
                          ) : teaching ? (
                            <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                              {teaching.className}
                            </span>
                          ) : listedFree ? (
                            <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200">
                              Free
                            </span>
                          ) : (
                            <span className="text-slate-300 dark:text-slate-600">
                              —
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Room &amp; Lab Availability
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-500 uppercase dark:bg-slate-800/70 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Room</th>
                  {PERIODS.map((p) => (
                    <th key={p} className="px-3 py-3 text-center">
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {KNOWN_ROOMS.map((room) => {
                  const info = ROOM_INFO[room];
                  return (
                    <tr key={room}>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white">
                        {info.name}
                        {info.isLab && (
                          <span className="ml-2 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                            LAB
                          </span>
                        )}
                      </td>
                      {PERIODS.map((period) => {
                        const isOut =
                          unavailMap.rooms.get(room)?.has(period) ?? false;
                        const booked = timetable.find(
                          (e) => e.room === room && e.time === period
                        );
                        const listedFree = info.freePeriods.includes(period);
                        return (
                          <td key={period} className="px-2 py-3 text-center">
                            {isOut ? (
                              <span className="inline-block rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-800 dark:bg-rose-900/70 dark:text-rose-200">
                                Out
                              </span>
                            ) : booked ? (
                              <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                                {booked.className}
                              </span>
                            ) : listedFree ? (
                              <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200">
                                Free
                              </span>
                            ) : (
                              <span className="text-slate-300 dark:text-slate-600">
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
