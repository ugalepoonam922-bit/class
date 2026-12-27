"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_TIMETABLE } from "@/lib/data";
import {
  buildWhatsAppNotice,
  computeRescuePlan,
  expandTimeRangeToPeriods,
  validateTimetable,
} from "@/lib/scheduler";
import { PERIODS } from "@/lib/types";
import type {
  Conflict,
  Disruption,
  NoticeLanguage,
  ParsedDisruption,
  Period,
  ProposedChange,
  RescuePlan,
  TimetableEntry,
} from "@/lib/types";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  parsed?: ParsedDisruption;
  source?: "gemini" | "local-fallback";
  isQuestion?: boolean;
  isError?: boolean;
}

interface Snapshot {
  timetable: TimetableEntry[];
  disruptions: Disruption[];
  appliedEntryIds: Set<string>;
  appliedHistory: RescuePlan[];
}

interface ApiStatus {
  checked: boolean;
  geminiConfigured: boolean;
  model: string;
}

interface ClassRescueContextValue {
  username: string;
  darkMode: boolean;
  toggleDarkMode: () => void;
  timetable: TimetableEntry[];
  disruptions: Disruption[];
  pendingPlan: RescuePlan | null;
  appliedHistory: RescuePlan[];
  appliedEntryIds: Set<string>;
  canUndo: boolean;
  editingEntryId: string | null;
  setEditingEntryId: (id: string | null) => void;
  noticeLang: NoticeLanguage;
  setNoticeLang: (lang: NoticeLanguage) => void;
  input: string;
  setInput: (val: string) => void;
  parsing: boolean;
  messages: ChatMessage[];
  apiStatus: ApiStatus;
  liveConflicts: Conflict[];
  previewConflicts: Conflict[];
  activeClashCount: number;
  hasHardPreviewClash: boolean;
  previewTimetable: TimetableEntry[];
  activeNotice: string;
  affectedCount: number;
  fixedCount: number;
  notFixedCount: number;
  submitMessage: (overrideMessage?: string) => Promise<void>;
  selectOption: (entryId: string, optionId: string) => void;
  manualEdit: (
    entryId: string,
    field: "time" | "faculty" | "room",
    value: string
  ) => void;
  applyPlan: () => void;
  rejectPlan: () => void;
  undo: () => void;
  reset: () => void;
}

const ClassRescueContext = createContext<ClassRescueContextValue | null>(null);

export function useClassRescue(): ClassRescueContextValue {
  const ctx = useContext(ClassRescueContext);
  if (!ctx) {
    throw new Error("useClassRescue must be used inside ClassRescueProvider");
  }
  return ctx;
}

export function ClassRescueProvider({
  username,
  children,
}: {
  username: string;
  children: ReactNode;
}) {
  const [darkMode, setDarkMode] = useState(false);
  const [timetable, setTimetable] =
    useState<TimetableEntry[]>(INITIAL_TIMETABLE);
  const [disruptions, setDisruptions] = useState<Disruption[]>([]);
  const [pendingPlan, setPendingPlan] = useState<RescuePlan | null>(null);
  const [appliedHistory, setAppliedHistory] = useState<RescuePlan[]>([]);
  const [appliedEntryIds, setAppliedEntryIds] = useState<Set<string>>(
    new Set()
  );
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [noticeLang, setNoticeLang] = useState<NoticeLanguage>("en");
  const [input, setInput] = useState("");
  const [parsing, setParsing] = useState(false);
  const [apiStatus, setApiStatus] = useState<ApiStatus>({
    checked: false,
    geminiConfigured: false,
    model: "gemini-helium",
  });
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Click a quick button or describe a teacher/room unavailability. I'll parse the JSON, rank conflict-free options by teacher workload, and explain why others were rejected.",
    },
  ]);

  useEffect(() => {
    const saved = window.localStorage.getItem("classrescue_theme");
    const isDark = saved === "dark";
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("classrescue_theme", next ? "dark" : "light");
  }

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean; model?: string }) => {
        if (!active) return;
        setApiStatus({
          checked: true,
          geminiConfigured: Boolean(data.geminiConfigured),
          model: data.model || "gemini-helium",
        });
      })
      .catch(() => {
        if (!active) return;
        setApiStatus({
          checked: true,
          geminiConfigured: false,
          model: "gemini-helium",
        });
      });
    return () => {
      active = false;
    };
  }, []);

  const liveConflicts = validateTimetable(timetable, disruptions);
  const previewConflicts = pendingPlan ? pendingPlan.conflicts : liveConflicts;
  const activeClashCount = previewConflicts.length;
  const hasHardPreviewClash = previewConflicts.some(
    (c) =>
      c.type === "teacher" ||
      c.type === "room" ||
      c.type === "class" ||
      c.type === "lab-mismatch"
  );
  const previewTimetable = pendingPlan ? pendingPlan.updatedTimetable : timetable;
  const lastAppliedPlan = appliedHistory.length > 0 ? appliedHistory[0] : null;
  const activeChangesForNotice =
    pendingPlan?.proposedChanges ?? lastAppliedPlan?.proposedChanges ?? null;
  const activeNotice = activeChangesForNotice
    ? buildWhatsAppNotice(activeChangesForNotice, noticeLang)
    : "";

  const affectedCount = pendingPlan
    ? pendingPlan.affectedEntryIds.length
    : appliedHistory.reduce((sum, p) => sum + p.affectedEntryIds.length, 0);
  const fixedCount = pendingPlan
    ? pendingPlan.proposedChanges.filter((c) => c.after !== null).length
    : appliedEntryIds.size;
  const notFixedCount = pendingPlan
    ? pendingPlan.proposedChanges.filter((c) => c.kind === "impossible").length
    : appliedHistory.reduce(
        (sum, p) =>
          sum + p.proposedChanges.filter((c) => c.kind === "impossible").length,
        0
      );

  function rebuildPlan(
    basePlan: RescuePlan,
    nextChanges: ProposedChange[]
  ): RescuePlan {
    const changeMap = new Map(nextChanges.map((c) => [c.entryId, c]));
    const updatedTimetable = basePlan.updatedTimetable
      .map((entry) => {
        const ch = changeMap.get(entry.id);
        if (!ch || !ch.after) return entry;
        return {
          ...entry,
          time: ch.after.time,
          faculty: ch.after.faculty,
          room: ch.after.room,
        };
      })
      .sort((a, b) => {
        const pDiff = PERIODS.indexOf(a.time) - PERIODS.indexOf(b.time);
        if (pDiff !== 0) return pDiff;
        return a.className.localeCompare(b.className);
      });

    const conflicts = validateTimetable(
      updatedTimetable,
      basePlan.allDisruptions
    );

    return {
      ...basePlan,
      proposedChanges: nextChanges,
      updatedTimetable,
      conflicts,
      requiresMoveApproval: nextChanges.some((c) => c.requiresApproval),
      hasImpossible: nextChanges.some((c) => c.kind === "impossible"),
      whatsappNotice: buildWhatsAppNotice(nextChanges, noticeLang),
    };
  }

  function selectOption(entryId: string, optionId: string) {
    if (!pendingPlan) return;
    const nextChanges = pendingPlan.proposedChanges.map((ch) => {
      if (ch.entryId !== entryId) return ch;
      const opt = ch.options.find((o) => o.id === optionId);
      if (!opt) return ch;
      const after = { time: opt.time, faculty: opt.faculty, room: opt.room };
      const changedFields: Array<"time" | "faculty" | "room"> = [];
      if (ch.before.time !== after.time) changedFields.push("time");
      if (ch.before.faculty !== after.faculty) changedFields.push("faculty");
      if (ch.before.room !== after.room) changedFields.push("room");
      return {
        ...ch,
        kind: opt.kind,
        requiresApproval: opt.requiresApproval,
        after,
        changedFields,
        selectedOptionId: opt.id,
        reason: ch.isRepair ? `Repairing earlier fix: ${opt.reason}` : opt.reason,
      };
    });
    setPendingPlan(rebuildPlan(pendingPlan, nextChanges));
  }

  function manualEdit(
    entryId: string,
    field: "time" | "faculty" | "room",
    value: string
  ) {
    if (!pendingPlan) return;
    const nextChanges = pendingPlan.proposedChanges.map((ch) => {
      if (ch.entryId !== entryId) return ch;
      const baseAfter = ch.after ?? { ...ch.before };
      const after = { ...baseAfter, [field]: value } as {
        time: Period;
        faculty: string;
        room: string;
      };
      const changedFields: Array<"time" | "faculty" | "room"> = [];
      if (ch.before.time !== after.time) changedFields.push("time");
      if (ch.before.faculty !== after.faculty) changedFields.push("faculty");
      if (ch.before.room !== after.room) changedFields.push("room");
      const isMove = ch.before.time !== after.time;
      return {
        ...ch,
        kind: isMove ? ("move" as const) : ("same-time" as const),
        requiresApproval: isMove,
        after,
        changedFields,
        selectedOptionId: null,
        reason: "Manual override by coordinator — live clash check active.",
      };
    });
    setPendingPlan(rebuildPlan(pendingPlan, nextChanges));
  }

  async function submitMessage(overrideMessage?: string) {
    const message = (overrideMessage ?? input).trim();
    if (!message || parsing) return;

    setEditingEntryId(null);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: message },
    ]);
    if (!overrideMessage) setInput("");
    setParsing(true);

    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = (await res.json()) as {
        parsed?: ParsedDisruption;
        source?: "gemini" | "local-fallback";
        error?: string;
      };

      if (!res.ok || !data.parsed) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: data.error || "Could not parse that message. Please try again.",
            isError: true,
          },
        ]);
        return;
      }

      const parsed = data.parsed;

      if (parsed.needsClarification || !parsed.type || !parsed.name) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text:
              parsed.question ||
              "Could you clarify which teacher or room is unavailable and for which period?",
            parsed,
            source: data.source,
            isQuestion: true,
          },
        ]);
        return;
      }

      const periods = expandTimeRangeToPeriods(parsed.fromTime, parsed.toTime);
      if (periods.length === 0) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: `Which period is ${parsed.name} unavailable? Use 10-11, 11-12, 12-1, or a range like 10-12.`,
            parsed,
            source: data.source,
            isQuestion: true,
          },
        ]);
        return;
      }

      const newDisruption: Disruption = {
        id: `d-${Date.now()}`,
        type: parsed.type,
        name: parsed.name,
        periods,
        fromTime: parsed.fromTime ?? "",
        toTime: parsed.toTime ?? "",
        rawMessage: message,
        timestamp: Date.now(),
      };

      const plan = computeRescuePlan(
        timetable,
        disruptions,
        newDisruption,
        INITIAL_TIMETABLE
      );
      setPendingPlan(plan);

      const summaryParts: string[] = [];
      if (plan.affectedEntryIds.length === 0) {
        summaryParts.push(
          `Parsed: ${newDisruption.name} (${newDisruption.type}) unavailable ${periods.join(", ")}. No scheduled classes are affected.`
        );
      } else {
        summaryParts.push(
          `Found ${plan.affectedEntryIds.length} affected class${plan.affectedEntryIds.length > 1 ? "es" : ""}` +
            (plan.repairedEntryIds.length > 0
              ? ` (repairing ${plan.repairedEntryIds.length} earlier fix).`
              : ".")
        );
        if (plan.requiresMoveApproval) {
          summaryParts.push("Period move proposed — approval required.");
        }
        if (plan.hasImpossible) {
          summaryParts.push("Cannot reschedule without inventing resources.");
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: summaryParts.join(" "),
          parsed,
          source: data.source,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: "Network error while contacting /api/parse.",
          isError: true,
        },
      ]);
    } finally {
      setParsing(false);
    }
  }

  function applyPlan() {
    if (!pendingPlan) return;
    const checks = validateTimetable(
      pendingPlan.updatedTimetable,
      pendingPlan.allDisruptions
    );
    const blocking = checks.some(
      (c) =>
        c.type === "teacher" ||
        c.type === "room" ||
        c.type === "class" ||
        c.type === "lab-mismatch"
    );
    if (blocking) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: `Cannot apply due to clash: ${checks.map((c) => c.message).join(" ")}`,
          isError: true,
        },
      ]);
      return;
    }

    setUndoStack((prev) => [
      ...prev,
      {
        timetable,
        disruptions,
        appliedEntryIds: new Set(appliedEntryIds),
        appliedHistory,
      },
    ]);

    const nextChanged = new Set(appliedEntryIds);
    for (const change of pendingPlan.proposedChanges) {
      if (change.after) nextChanged.add(change.entryId);
    }

    setTimetable(pendingPlan.updatedTimetable);
    setDisruptions(pendingPlan.allDisruptions);
    setAppliedEntryIds(nextChanged);
    setAppliedHistory((prev) => [pendingPlan, ...prev]);
    setPendingPlan(null);
    setEditingEntryId(null);

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: "Fix applied with 0 clashes and unavailability saved to memory. Copy or share the WhatsApp notice below.",
      },
    ]);
  }

  function rejectPlan() {
    if (!pendingPlan) return;
    setPendingPlan(null);
    setEditingEntryId(null);
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: "Proposed fix rejected. Timetable was not changed.",
      },
    ]);
  }

  function undo() {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setTimetable(prevSnapshot.timetable);
    setDisruptions(prevSnapshot.disruptions);
    setAppliedEntryIds(prevSnapshot.appliedEntryIds);
    setAppliedHistory(prevSnapshot.appliedHistory);
    setPendingPlan(null);
    setEditingEntryId(null);
    setMessages((prev) => [
      ...prev,
      {
        id: `undo-${Date.now()}`,
        role: "assistant",
        text: "Reverted to the previous timetable snapshot.",
      },
    ]);
  }

  function reset() {
    setTimetable(INITIAL_TIMETABLE);
    setDisruptions([]);
    setPendingPlan(null);
    setAppliedHistory([]);
    setAppliedEntryIds(new Set());
    setUndoStack([]);
    setEditingEntryId(null);
    setMessages([
      {
        id: `reset-${Date.now()}`,
        role: "assistant",
        text: "Timetable, history, and unavailability memory have been reset to today's original schedule.",
      },
    ]);
  }

  return (
    <ClassRescueContext.Provider
      value={{
        username,
        darkMode,
        toggleDarkMode,
        timetable,
        disruptions,
        pendingPlan,
        appliedHistory,
        appliedEntryIds,
        canUndo: undoStack.length > 0,
        editingEntryId,
        setEditingEntryId,
        noticeLang,
        setNoticeLang,
        input,
        setInput,
        parsing,
        messages,
        apiStatus,
        liveConflicts,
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
        undo,
        reset,
      }}
    >
      {children}
    </ClassRescueContext.Provider>
  );
}
