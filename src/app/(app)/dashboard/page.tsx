"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  MessageCircle,
  MessageSquareText,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Wrench,
  XCircle,
} from "lucide-react";
import { useClassRescue } from "@/components/ClassRescueContext";
import { Tilt3D } from "@/components/Tilt3D";
import {
  INITIAL_TIMETABLE,
  KNOWN_ROOMS,
  KNOWN_TEACHERS,
  ROOM_INFO,
} from "@/lib/data";
import {
  getFreeResourcesByPeriod,
  getTeacherWorkload,
} from "@/lib/scheduler";
import { PERIODS } from "@/lib/types";
import type { TimetableEntry } from "@/lib/types";

const QUICK_MESSAGES = [
  { label: "Teacher on leave", text: "Patil is absent 11-12" },
  { label: "Lab PCs down", text: "Lab 2 is unavailable 11-12" },
  { label: "Kulkarni out 12-1", text: "Kulkarni is out 12-1" },
  { label: "Room 301 closed", text: "Room 301 closed 10-11" },
  { label: "Unclear message", text: "Patil is absent" },
];

export default function DashboardPage() {
  const [copied, setCopied] = useState(false);
  const {
    timetable,
    disruptions,
    pendingPlan,
    appliedEntryIds,
    editingEntryId,
    setEditingEntryId,
    noticeLang,
    setNoticeLang,
    input,
    setInput,
    parsing,
    messages,
    apiStatus,
    previewConflicts,
    activeClashCount,
    hasHardPreviewClash,
    previewTimetable,
    activeNotice,
    affectedCount,
    fixedCount,
    notFixedCount,
    submitMessage,
    selectOption,
    manualEdit,
    applyPlan,
    rejectPlan,
  } = useClassRescue();

  const originalMap = new Map(INITIAL_TIMETABLE.map((e) => [e.id, e]));
  const freeByPeriod = getFreeResourcesByPeriod(
    pendingPlan ? pendingPlan.updatedTimetable : timetable,
    pendingPlan ? pendingPlan.allDisruptions : disruptions
  );
  const workload = getTeacherWorkload(
    pendingPlan ? pendingPlan.updatedTimetable : timetable
  );

  function isCellChanged(
    entry: TimetableEntry,
    field: "time" | "faculty" | "room"
  ): boolean {
    const orig = originalMap.get(entry.id);
    if (!orig) return false;
    return entry[field] !== orig[field];
  }

  function getEntryStatus(
    entry: TimetableEntry
  ): "normal" | "changed" | "unresolved" {
    const unresolved = pendingPlan?.proposedChanges.some(
      (c) => c.entryId === entry.id && c.kind === "impossible"
    );
    if (unresolved) return "unresolved";
    const changed =
      appliedEntryIds.has(entry.id) ||
      isCellChanged(entry, "time") ||
      isCellChanged(entry, "faculty") ||
      isCellChanged(entry, "room");
    return changed ? "changed" : "normal";
  }

  async function handleCopy() {
    if (!activeNotice) return;
    try {
      await navigator.clipboard.writeText(activeNotice);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitMessage();
  }

  return (
    <>
      {/* KPI Cards: 3D Tilting Tiles */}
      <section className="scene-3d grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <Tilt3D maxTilt={9} className="rounded-3xl">
          <div className="card-3d rounded-3xl border border-white/80 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Total Classes
              </span>
              <span className="icon-3d flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#3da5f5] to-[#2563eb] text-white">
                <CalendarDays className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white">
              {timetable.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {timetable.filter((t) => t.isLab).length} lab ·{" "}
              {timetable.filter((t) => !t.isLab).length} theory
            </p>
          </div>
        </Tilt3D>

        <Tilt3D maxTilt={9} className="rounded-3xl">
          <div className="card-3d rounded-3xl border border-white/80 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Affected
              </span>
              <span className="icon-3d flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff9457] to-[#ea580c] text-white">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-[#e05d2c] dark:text-orange-400">
              {affectedCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {disruptions.length} disruption{disruptions.length === 1 ? "" : "s"} logged
            </p>
          </div>
        </Tilt3D>

        <Tilt3D maxTilt={9} className="rounded-3xl">
          <div className="card-3d rounded-3xl border border-white/80 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Fixed
              </span>
              <span className="icon-3d flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#34d399] to-[#059669] text-white">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-[#16a34a] dark:text-emerald-400">
              {fixedCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {activeClashCount === 0 ? "0 clashes verified" : `${activeClashCount} clash`}
            </p>
          </div>
        </Tilt3D>

        <Tilt3D maxTilt={9} className="rounded-3xl">
          <div className="card-3d rounded-3xl border border-white/80 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Not Fixed
              </span>
              <span className="icon-3d flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#fb7185] to-[#e11d48] text-white">
                <XCircle className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-rose-600 dark:text-rose-400">
              {notFixedCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              No invented resources
            </p>
          </div>
        </Tilt3D>
      </section>

      {/* Free Resource Panel */}
      <section className="rounded-3xl border border-white/80 bg-white/95 p-5 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Free Resource Panel (Live per Period)
          </h2>
          {disruptions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {disruptions.map((d) => (
                <span
                  key={d.id}
                  className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:ring-rose-800"
                >
                  Out: {d.name} ({d.periods.join(", ")})
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {PERIODS.map((period) => {
            const free = freeByPeriod[period];
            return (
              <div
                key={period}
                className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <p className="text-xs font-bold text-indigo-700 dark:text-indigo-400">
                  {period}
                </p>
                <div className="mt-2 space-y-1.5 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      Teachers:
                    </span>
                    {free.teachers.length > 0 ? (
                      free.teachers.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-indigo-100 px-2 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                        >
                          {t} ({workload[t] ?? 0})
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      Rooms:
                    </span>
                    {free.rooms.length > 0 ? (
                      free.rooms.map((r) => (
                        <span
                          key={r}
                          className="rounded-full bg-teal-100 px-2 py-0.5 font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                        >
                          {r}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Timetables & Suggestions */}
        <div className="space-y-6 xl:col-span-7">
          {/* Today's Timetable */}
          <section className="overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Today&apos;s Timetable
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {appliedEntryIds.size > 0
                    ? "Active schedule (changes highlighted)"
                    : "Original schedule"}
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {timetable.length} classes
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Time</th>
                    <th className="px-4 py-2.5">Class</th>
                    <th className="px-4 py-2.5">Subject</th>
                    <th className="px-4 py-2.5">Faculty</th>
                    <th className="px-4 py-2.5">Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {timetable.map((entry) => {
                    const orig = originalMap.get(entry.id);
                    const isChanged = appliedEntryIds.has(entry.id);
                    return (
                      <tr
                        key={entry.id}
                        className={
                          isChanged
                            ? "bg-amber-50/70 dark:bg-amber-950/30"
                            : "bg-emerald-50/20 hover:bg-slate-50/70 dark:bg-transparent dark:hover:bg-slate-800/40"
                        }
                      >
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isChanged
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isChanged ? "bg-amber-500" : "bg-emerald-500"
                              }`}
                            />
                            {isChanged ? "Changed" : "Normal"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                          {entry.time}
                          {orig && entry.time !== orig.time && (
                            <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                              {orig.time}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                          {entry.className}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {entry.subject}
                          {entry.isLab && (
                            <span className="ml-2 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-semibold text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                              LAB
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {entry.faculty}
                          {orig && entry.faculty !== orig.faculty && (
                            <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                              {orig.faculty}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {entry.room}
                          {orig && entry.room !== orig.room && (
                            <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                              {orig.room}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Affected Classes & Suggestions */}
          {pendingPlan && (
            <section className="rounded-3xl border border-white/80 bg-white/95 p-5 shadow-lg shadow-indigo-950/6 dark:border-indigo-900 dark:bg-slate-900/95">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Affected Classes &amp; Suggestion
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-200">
                      {pendingPlan.disruption.name}
                    </strong>{" "}
                    ({pendingPlan.disruption.type}) unavailable at{" "}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {pendingPlan.disruption.periods.join(", ")}
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={rejectPlan}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={applyPlan}
                    disabled={
                      hasHardPreviewClash ||
                      pendingPlan.proposedChanges.every((c) => c.after === null)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {pendingPlan.requiresMoveApproval
                      ? "Approve Move & Apply"
                      : "Apply Fix"}
                  </button>
                </div>
              </div>

              {pendingPlan.proposedChanges.length === 0 ? (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                  No classes are affected. Click Apply to save this unavailability in memory.
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {pendingPlan.proposedChanges.map((change) => (
                    <div
                      key={change.entryId}
                      className={`rounded-xl border p-4 ${
                        change.kind === "impossible"
                          ? "border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/40"
                          : change.kind === "move"
                            ? "border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/40"
                            : "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/40"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {change.kind === "impossible" ? (
                            <XCircle className="h-4 w-4 text-rose-600" />
                          ) : change.kind === "move" ? (
                            <ArrowRightLeft className="h-4 w-4 text-amber-600" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          )}
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {change.className} · {change.subject}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              change.kind === "impossible"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-900/70 dark:text-rose-200"
                                : change.kind === "move"
                                  ? "bg-amber-100 text-amber-900 dark:bg-amber-900/70 dark:text-amber-200"
                                  : "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200"
                            }`}
                          >
                            {change.kind === "impossible"
                              ? "Not fixed"
                              : change.kind === "move"
                                ? "Move (Approval)"
                                : "Same-time"}
                          </span>
                          {change.isRepair && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-900/70 dark:text-indigo-200">
                              <Wrench className="h-3 w-3" />
                              Repaired old fix
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingEntryId(
                              editingEntryId === change.entryId
                                ? null
                                : change.entryId
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          {editingEntryId === change.entryId
                            ? "Close edit"
                            : "Manual edit"}
                        </button>
                      </div>

                      {change.options.length > 1 && (
                        <div className="mt-3">
                          <p className="mb-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Choose an option (sorted by lowest teacher workload):
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {change.options.map((opt, idx) => {
                              const selected = change.selectedOptionId === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => selectOption(change.entryId, opt.id)}
                                  className={`rounded-xl px-3 py-1.5 text-left text-xs transition ${
                                    selected
                                      ? "bg-indigo-600 text-white shadow-sm"
                                      : "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-indigo-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                                  }`}
                                >
                                  <span className="font-semibold">
                                    Option {idx + 1}: {opt.faculty} · {opt.room} ({opt.time})
                                  </span>
                                  <span
                                    className={`ml-1.5 text-[10px] ${
                                      selected
                                        ? "text-indigo-100"
                                        : "text-slate-500 dark:text-slate-400"
                                    }`}
                                  >
                                    {opt.teacherLoad} class{opt.teacherLoad === 1 ? "" : "es"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {editingEntryId === change.entryId && (
                        <div className="mt-3 grid gap-2 rounded-xl border border-slate-200 bg-white/90 p-3 dark:border-slate-700 dark:bg-slate-800/90 sm:grid-cols-3">
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            Period
                            <select
                              value={change.after?.time ?? change.before.time}
                              onChange={(e) =>
                                manualEdit(change.entryId, "time", e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                            >
                              {PERIODS.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            Faculty
                            <select
                              value={change.after?.faculty ?? change.before.faculty}
                              onChange={(e) =>
                                manualEdit(change.entryId, "faculty", e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                            >
                              {KNOWN_TEACHERS.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            Room
                            <select
                              value={change.after?.room ?? change.before.room}
                              onChange={(e) =>
                                manualEdit(change.entryId, "room", e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                            >
                              {KNOWN_ROOMS.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                  {ROOM_INFO[r].isLab ? " (Lab)" : ""}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      )}

                      {change.after && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                          <span className="rounded-md bg-white/80 px-2 py-1 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                            Before: {change.before.time} · {change.before.faculty} · {change.before.room}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="rounded-md bg-white px-2 py-1 font-semibold text-slate-900 ring-1 ring-slate-300 dark:bg-slate-900 dark:text-white dark:ring-slate-600">
                            After: {change.after.time} · {change.after.faculty} · {change.after.room}
                          </span>
                        </div>
                      )}

                      <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        <strong>Reason:</strong> {change.reason}
                      </p>

                      {change.rejectedReasons.length > 0 && (
                        <details
                          open
                          className="mt-3 rounded-xl border border-slate-200/80 bg-white/80 p-3 text-xs dark:border-slate-700 dark:bg-slate-900/70"
                        >
                          <summary className="flex cursor-pointer items-center gap-1.5 font-semibold text-slate-800 select-none dark:text-slate-200">
                            <HelpCircle className="h-3.5 w-3.5 text-indigo-500" />
                            Why not? ({change.rejectedReasons.length} rejected)
                          </summary>
                          <ul className="mt-2 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                            {change.rejectedReasons.map((rej, idx) => (
                              <li
                                key={`${rej.entity}-${idx}`}
                                className="flex flex-wrap items-center gap-1.5"
                              >
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                                  {rej.entity}
                                </span>
                                <span className="text-slate-400">·</span>
                                <span>{rej.reason}</span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {previewConflicts.length > 0 && (
                <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                  <p className="mb-1 flex items-center gap-1.5 font-bold">
                    <ShieldAlert className="h-4 w-4" />
                    Clash detected — resolve before applying:
                  </p>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {previewConflicts.map((c, idx) => (
                      <li key={idx}>{c.message}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Updated Timetable */}
          {(pendingPlan || appliedEntryIds.size > 0) && (
            <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white/95 shadow-xs dark:border-emerald-900 dark:bg-slate-900/95">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-5 py-3.5 dark:border-emerald-900 dark:bg-emerald-950/40">
                <div>
                  <h2 className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
                    {pendingPlan
                      ? "Updated Timetable (Preview)"
                      : "Updated Timetable (Applied)"}
                  </h2>
                  <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                    Green normal · Yellow changed · Red not fixed
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    hasHardPreviewClash
                      ? "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200"
                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                  }`}
                >
                  {hasHardPreviewClash
                    ? `${previewConflicts.length} clash`
                    : "0 clashes verified"}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase dark:bg-slate-800/70 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Time</th>
                      <th className="px-4 py-2.5">Class</th>
                      <th className="px-4 py-2.5">Subject</th>
                      <th className="px-4 py-2.5">Faculty</th>
                      <th className="px-4 py-2.5">Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {previewTimetable.map((entry) => {
                      const orig = originalMap.get(entry.id);
                      const status = getEntryStatus(entry);
                      return (
                        <tr
                          key={entry.id}
                          className={
                            status === "unresolved"
                              ? "bg-rose-50/80 dark:bg-rose-950/40"
                              : status === "changed"
                                ? "bg-amber-50/70 dark:bg-amber-950/30"
                                : "bg-emerald-50/30 dark:bg-transparent"
                          }
                        >
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                status === "unresolved"
                                  ? "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200"
                                  : status === "changed"
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                                    : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                              }`}
                            >
                              {status === "unresolved"
                                ? "Not fixed"
                                : status === "changed"
                                  ? "Changed"
                                  : "Normal"}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                            {entry.time}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                            {entry.className}
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                            {entry.subject}
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                            {entry.faculty}
                            {orig && entry.faculty !== orig.faculty && (
                              <span className="ml-1 text-[11px] text-slate-400">
                                (was {orig.faculty})
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                            {entry.room}
                            {orig && entry.room !== orig.room && (
                              <span className="ml-1 text-[11px] text-slate-400">
                                (was {orig.room})
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* Right: Chat & WhatsApp Notice */}
        <div className="space-y-6 xl:col-span-5">
          <section className="flex flex-col rounded-3xl border border-white/80 bg-white/95 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#eaf3ff] text-[#2563eb] dark:bg-sky-950 dark:text-sky-300">
                <MessageSquareText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Chat · Report a Disruption
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {apiStatus.geminiConfigured
                    ? "Gemini extracts JSON · Rules compute the fix"
                    : "Local parser extracts JSON · Rules compute the fix"}
                </p>
              </div>
            </div>

            <div className="max-h-88 space-y-3 overflow-y-auto px-5 py-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-2xs ${
                      msg.role === "user"
                        ? "bg-[#3da5f5] font-medium text-white shadow-sky-500/20"
                        : msg.isError
                          ? "border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                          : msg.isQuestion
                            ? "border border-amber-200 bg-[#fff8eb] text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                            : "border border-slate-100 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.parsed && (
                    <details className="mt-1.5 max-w-[92%] text-[11px] text-slate-500 dark:text-slate-400">
                      <summary className="cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200">
                        View extracted JSON{" "}
                        {msg.source === "local-fallback"
                          ? "(local parser)"
                          : "(gemini)"}
                      </summary>
                      <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-900 p-2.5 text-[11px] text-slate-100">
                        {JSON.stringify(msg.parsed, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
              {parsing && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Parsing disruption message...
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
              <p className="mb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Quick message buttons
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MESSAGES.map((qm) => (
                  <button
                    key={qm.label}
                    type="button"
                    onClick={() => void submitMessage(qm.text)}
                    disabled={parsing}
                    className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100 disabled:opacity-50 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-800 dark:hover:bg-indigo-900"
                  >
                    {qm.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2 border-t border-slate-100 p-3.5 dark:border-slate-800"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter message (e.g. Patil absent 11-12)..."
                disabled={parsing}
                className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#3da5f5] focus:bg-white focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={parsing || !input.trim()}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white shadow-md transition hover:bg-slate-800 disabled:opacity-50 dark:bg-[#3da5f5] dark:hover:bg-sky-400"
                aria-label="Send disruption message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-white/80 bg-white/95 p-5 shadow-lg shadow-indigo-950/6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Student Notice (WhatsApp)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Share in English, Hindi, or Marathi
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {activeNotice && (
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(activeNotice)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!activeNotice}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-3 flex gap-1.5">
              {(
                [
                  { id: "en", label: "English" },
                  { id: "hi", label: "हिंदी" },
                  { id: "mr", label: "मराठी" },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setNoticeLang(l.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    noticeLang === l.id
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            {activeNotice ? (
              <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-emerald-200 bg-[#e7ffdb]/80 p-4 font-sans text-xs leading-relaxed text-slate-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100">
                {activeNotice}
              </pre>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                Report a disruption to generate a short WhatsApp-style notice.
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
