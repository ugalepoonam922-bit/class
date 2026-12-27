import {
  INITIAL_TIMETABLE,
  KNOWN_ROOMS,
  KNOWN_TEACHERS,
  ROOM_INFO,
  TEACHER_AVAILABILITY,
} from "./data";
import type {
  Conflict,
  Disruption,
  FixOption,
  NoticeLanguage,
  Period,
  ProposedChange,
  RejectedReason,
  RescuePlan,
  TimetableEntry,
} from "./types";
import { PERIODS } from "./types";

const PERIOD_HOURS: Record<Period, [number, number]> = {
  "10-11": [10, 11],
  "11-12": [11, 12],
  "12-1": [12, 13],
};

function getOriginalMap(
  base: TimetableEntry[] = INITIAL_TIMETABLE
): Map<string, TimetableEntry> {
  return new Map(base.map((entry) => [entry.id, entry]));
}

export function parseHourToken(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase();
  const match = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!match) return null;

  let hour = Number(match[1]);
  const meridiem = match[3];

  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;

  if (!meridiem && hour === 1) hour = 13;

  return hour;
}

export function expandTimeRangeToPeriods(
  fromTime: string | null,
  toTime: string | null
): Period[] {
  if (!fromTime) return [];

  const rangeMatch = fromTime.trim().match(/^(.+?)\s*[-–to]+\s*(.+)$/i);
  let startHour: number | null;
  let endHour: number | null;

  if (rangeMatch && (!toTime || toTime.trim() === fromTime.trim())) {
    startHour = parseHourToken(rangeMatch[1]);
    endHour = parseHourToken(rangeMatch[2]);
  } else {
    startHour = parseHourToken(fromTime);
    endHour = toTime ? parseHourToken(toTime) : null;

    if (startHour !== null && endHour === null) {
      endHour = startHour + 1;
    }
  }

  if (startHour === null || endHour === null || endHour <= startHour) {
    return [];
  }

  return PERIODS.filter((period) => {
    const [pStart, pEnd] = PERIOD_HOURS[period];
    return startHour! < pEnd && endHour! > pStart;
  });
}

export function resolveEntityName(
  type: "teacher" | "room",
  rawName: string | null
): string | null {
  if (!rawName) return null;
  const trimmed = rawName.trim();
  const normalized = trimmed
    .toLowerCase()
    .replace(/^(prof\.?|dr\.?|mr\.?|ms\.?|mrs\.?|room|rm\.?)\s+/i, "")
    .trim();

  if (type === "teacher") {
    const exact = KNOWN_TEACHERS.find((t) => t.toLowerCase() === normalized);
    if (exact) return exact;
    const partial = KNOWN_TEACHERS.find(
      (t) =>
        normalized.includes(t.toLowerCase()) ||
        t.toLowerCase().includes(normalized)
    );
    return partial ?? null;
  }

  const compact = normalized.replace(/\s+/g, "");
  const exact = KNOWN_ROOMS.find(
    (r) =>
      r.toLowerCase() === normalized ||
      r.toLowerCase().replace(/\s+/g, "") === compact
  );
  return exact ?? null;
}

export function buildUnavailabilityMap(disruptions: Disruption[]): {
  teachers: Map<string, Set<Period>>;
  rooms: Map<string, Set<Period>>;
} {
  const teachers = new Map<string, Set<Period>>();
  const rooms = new Map<string, Set<Period>>();

  for (const d of disruptions) {
    const targetMap = d.type === "teacher" ? teachers : rooms;
    if (!targetMap.has(d.name)) targetMap.set(d.name, new Set());
    const set = targetMap.get(d.name)!;
    for (const p of d.periods) set.add(p);
  }

  return { teachers, rooms };
}

function isTeacherUnavailable(
  teacher: string,
  period: Period,
  unavail: ReturnType<typeof buildUnavailabilityMap>
): boolean {
  return unavail.teachers.get(teacher)?.has(period) ?? false;
}

function isRoomUnavailable(
  room: string,
  period: Period,
  unavail: ReturnType<typeof buildUnavailabilityMap>
): boolean {
  return unavail.rooms.get(room)?.has(period) ?? false;
}

function isTeacherEligible(
  teacher: string,
  period: Period,
  entry: TimetableEntry,
  originalMap: Map<string, TimetableEntry>,
  unavail: ReturnType<typeof buildUnavailabilityMap>
): boolean {
  if (!KNOWN_TEACHERS.includes(teacher)) return false;
  if (isTeacherUnavailable(teacher, period, unavail)) return false;

  const orig = originalMap.get(entry.id);
  const isOriginalSlot = orig && orig.faculty === teacher && orig.time === period;
  const isListedFree = TEACHER_AVAILABILITY[teacher]?.includes(period) ?? false;

  return Boolean(isOriginalSlot || isListedFree);
}

function isRoomEligible(
  room: string,
  period: Period,
  entry: TimetableEntry,
  originalMap: Map<string, TimetableEntry>,
  unavail: ReturnType<typeof buildUnavailabilityMap>
): boolean {
  const info = ROOM_INFO[room];
  if (!info) return false;
  if (entry.isLab && !info.isLab) return false;
  if (isRoomUnavailable(room, period, unavail)) return false;

  const orig = originalMap.get(entry.id);
  const isOriginalSlot = orig && orig.room === room && orig.time === period;
  const isListedFree = info.freePeriods.includes(period);

  return Boolean(isOriginalSlot || isListedFree);
}

export function getTeacherWorkload(timetable: TimetableEntry[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const t of KNOWN_TEACHERS) counts[t] = 0;
  for (const entry of timetable) {
    counts[entry.faculty] = (counts[entry.faculty] ?? 0) + 1;
  }
  return counts;
}

export function getFreeResourcesByPeriod(
  timetable: TimetableEntry[],
  disruptions: Disruption[]
): Record<Period, { teachers: string[]; rooms: string[] }> {
  const unavail = buildUnavailabilityMap(disruptions);
  const result = {} as Record<Period, { teachers: string[]; rooms: string[] }>;

  for (const period of PERIODS) {
    const busyTeachers = new Set(
      timetable.filter((e) => e.time === period).map((e) => e.faculty)
    );
    const busyRooms = new Set(
      timetable.filter((e) => e.time === period).map((e) => e.room)
    );

    const freeTeachers = KNOWN_TEACHERS.filter(
      (t) =>
        !busyTeachers.has(t) &&
        !isTeacherUnavailable(t, period, unavail) &&
        (TEACHER_AVAILABILITY[t]?.includes(period) ?? false)
    );

    const freeRooms = KNOWN_ROOMS.filter(
      (r) =>
        !busyRooms.has(r) &&
        !isRoomUnavailable(r, period, unavail) &&
        (ROOM_INFO[r]?.freePeriods.includes(period) ?? false)
    );

    result[period] = { teachers: freeTeachers, rooms: freeRooms };
  }

  return result;
}

export function validateTimetable(
  timetable: TimetableEntry[],
  disruptions: Disruption[] = []
): Conflict[] {
  const conflicts: Conflict[] = [];
  const unavail = buildUnavailabilityMap(disruptions);

  for (const entry of timetable) {
    if (entry.isLab && !ROOM_INFO[entry.room]?.isLab) {
      conflicts.push({
        type: "lab-mismatch",
        message: `${entry.className} ${entry.subject} is a lab session and cannot be held in ${entry.room}.`,
        entryIds: [entry.id],
      });
    }
    if (isTeacherUnavailable(entry.faculty, entry.time, unavail)) {
      conflicts.push({
        type: "unavailable",
        message: `${entry.faculty} is unavailable at ${entry.time} (${entry.className} ${entry.subject}).`,
        entryIds: [entry.id],
      });
    }
    if (isRoomUnavailable(entry.room, entry.time, unavail)) {
      conflicts.push({
        type: "unavailable",
        message: `Room ${entry.room} is unavailable at ${entry.time} (${entry.className} ${entry.subject}).`,
        entryIds: [entry.id],
      });
    }
  }

  for (const period of PERIODS) {
    const inPeriod = timetable.filter((e) => e.time === period);

    const byTeacher = new Map<string, TimetableEntry[]>();
    const byRoom = new Map<string, TimetableEntry[]>();
    const byClass = new Map<string, TimetableEntry[]>();

    for (const e of inPeriod) {
      byTeacher.set(e.faculty, [...(byTeacher.get(e.faculty) ?? []), e]);
      byRoom.set(e.room, [...(byRoom.get(e.room) ?? []), e]);
      byClass.set(e.className, [...(byClass.get(e.className) ?? []), e]);
    }

    for (const [teacher, entries] of byTeacher) {
      if (entries.length > 1) {
        conflicts.push({
          type: "teacher",
          message: `Teacher ${teacher} is double-booked at ${period}: ${entries.map((e) => `${e.className} ${e.subject}`).join(", ")}.`,
          entryIds: entries.map((e) => e.id),
        });
      }
    }

    for (const [room, entries] of byRoom) {
      if (entries.length > 1) {
        conflicts.push({
          type: "room",
          message: `Room ${room} is double-booked at ${period}: ${entries.map((e) => `${e.className} ${e.subject}`).join(", ")}.`,
          entryIds: entries.map((e) => e.id),
        });
      }
    }

    for (const [cls, entries] of byClass) {
      if (entries.length > 1) {
        conflicts.push({
          type: "class",
          message: `Class ${cls} is double-booked at ${period}: ${entries.map((e) => e.subject).join(", ")}.`,
          entryIds: entries.map((e) => e.id),
        });
      }
    }
  }

  return conflicts;
}

function entryDiffersFromOriginal(
  entry: TimetableEntry,
  originalMap: Map<string, TimetableEntry>
): boolean {
  const orig = originalMap.get(entry.id);
  if (!orig) return false;
  return (
    entry.time !== orig.time ||
    entry.faculty !== orig.faculty ||
    entry.room !== orig.room
  );
}

function getChangedFields(
  before: { time: Period; faculty: string; room: string },
  after: { time: Period; faculty: string; room: string }
): Array<"time" | "faculty" | "room"> {
  const fields: Array<"time" | "faculty" | "room"> = [];
  if (before.time !== after.time) fields.push("time");
  if (before.faculty !== after.faculty) fields.push("faculty");
  if (before.room !== after.room) fields.push("room");
  return fields;
}

function countTeacherLoad(entries: TimetableEntry[], teacher: string): number {
  return entries.filter((e) => e.faculty === teacher).length;
}

/**
 * Explain clearly why rejected teachers and rooms could NOT be used for `entry` at `entry.time`.
 */
function buildRejectedReasons(
  entry: TimetableEntry,
  others: TimetableEntry[],
  originalMap: Map<string, TimetableEntry>,
  unavail: ReturnType<typeof buildUnavailabilityMap>,
  chosenTeacher: string | null,
  chosenRoom: string | null
): RejectedReason[] {
  const period = entry.time;
  const reasons: RejectedReason[] = [];
  const orig = originalMap.get(entry.id);

  for (const teacher of KNOWN_TEACHERS) {
    if (teacher === chosenTeacher) continue;

    if (isTeacherUnavailable(teacher, period, unavail)) {
      reasons.push({
        entity: teacher,
        entityType: "teacher",
        period,
        reason: `Marked unavailable at ${period}`,
      });
      continue;
    }

    const busyWith = others.find(
      (o) => o.time === period && o.faculty === teacher
    );
    if (busyWith) {
      reasons.push({
        entity: teacher,
        entityType: "teacher",
        period,
        reason: `Already teaching ${busyWith.className} ${busyWith.subject} at ${period}`,
      });
      continue;
    }

    const isOriginalSlot =
      orig && orig.faculty === teacher && orig.time === period;
    const isListedFree = TEACHER_AVAILABILITY[teacher]?.includes(period) ?? false;
    if (!isOriginalSlot && !isListedFree) {
      const freeList = TEACHER_AVAILABILITY[teacher] ?? [];
      reasons.push({
        entity: teacher,
        entityType: "teacher",
        period,
        reason:
          freeList.length > 0
            ? `Not listed free at ${period} (free only in ${freeList.join(", ")})`
            : `No free periods listed in availability`,
      });
    }
  }

  for (const room of KNOWN_ROOMS) {
    if (room === chosenRoom) continue;
    const info = ROOM_INFO[room];

    if (entry.isLab && !info.isLab) {
      reasons.push({
        entity: room,
        entityType: "room",
        period,
        reason: `Not a lab (${entry.subject} requires a lab)`,
      });
      continue;
    }

    if (isRoomUnavailable(room, period, unavail)) {
      reasons.push({
        entity: room,
        entityType: "room",
        period,
        reason: `Marked unavailable at ${period}`,
      });
      continue;
    }

    const bookedBy = others.find((o) => o.time === period && o.room === room);
    if (bookedBy) {
      reasons.push({
        entity: room,
        entityType: "room",
        period,
        reason: `Booked by ${bookedBy.className} ${bookedBy.subject} at ${period}`,
      });
      continue;
    }

    const isOriginalSlot = orig && orig.room === room && orig.time === period;
    const isListedFree = info.freePeriods.includes(period);
    if (!isOriginalSlot && !isListedFree) {
      reasons.push({
        entity: room,
        entityType: "room",
        period,
        reason:
          info.freePeriods.length > 0
            ? `Not listed free at ${period} (free only in ${info.freePeriods.join(", ")})`
            : `No free periods listed in availability`,
      });
    }
  }

  return reasons;
}

/**
 * Find up to 3 conflict-free options (preferring same-time fixes sorted by lowest teacher workload,
 * then approval-required period moves).
 */
function findOptions(
  entry: TimetableEntry,
  others: TimetableEntry[],
  originalMap: Map<string, TimetableEntry>,
  unavail: ReturnType<typeof buildUnavailabilityMap>,
  maxOptions = 3
): FixOption[] {
  const options: FixOption[] = [];
  const seen = new Set<string>();

  const addOption = (opt: Omit<FixOption, "id">) => {
    const key = `${opt.time}|${opt.faculty}|${opt.room}`;
    if (seen.has(key)) return;
    seen.add(key);
    options.push({ ...opt, id: `${entry.id}-${key}` });
  };

  // 1. Same-time fixes
  const period = entry.time;
  const classBusyNow = others.some(
    (o) => o.time === period && o.className === entry.className
  );
  if (!classBusyNow) {
    const busyTeachers = new Set(
      others.filter((o) => o.time === period).map((o) => o.faculty)
    );
    const busyRooms = new Set(
      others.filter((o) => o.time === period).map((o) => o.room)
    );

    const teacherCandidates = KNOWN_TEACHERS.filter(
      (t) =>
        !busyTeachers.has(t) &&
        isTeacherEligible(t, period, entry, originalMap, unavail)
    ).sort((a, b) => {
      if (a === entry.faculty) return -1;
      if (b === entry.faculty) return 1;
      const loadDiff =
        countTeacherLoad(others, a) - countTeacherLoad(others, b);
      if (loadDiff !== 0) return loadDiff;
      return a.localeCompare(b);
    });

    const roomCandidates = KNOWN_ROOMS.filter(
      (r) =>
        !busyRooms.has(r) &&
        isRoomEligible(r, period, entry, originalMap, unavail)
    ).sort((a, b) => {
      if (a === entry.room) return -1;
      if (b === entry.room) return 1;
      const aMatch = ROOM_INFO[a].isLab === entry.isLab ? 0 : 1;
      const bMatch = ROOM_INFO[b].isLab === entry.isLab ? 0 : 1;
      return aMatch - bMatch;
    });

    for (const chosenTeacher of teacherCandidates) {
      for (const chosenRoom of roomCandidates) {
        if (options.length >= maxOptions) break;
        const load = countTeacherLoad(others, chosenTeacher);
        const parts: string[] = [];
        if (chosenTeacher !== entry.faculty) {
          parts.push(
            `${chosenTeacher} is free at ${period} (${load} class${load === 1 ? "" : "es"} today)`
          );
        }
        if (chosenRoom !== entry.room) {
          parts.push(
            entry.isLab
              ? `${chosenRoom} is an available lab at ${period}`
              : `Room ${chosenRoom} is free at ${period}`
          );
        }
        parts.push("0 clashes");
        addOption({
          kind: "same-time",
          time: period,
          faculty: chosenTeacher,
          room: chosenRoom,
          requiresApproval: false,
          teacherLoad: load,
          reason: `Same-time fix: ${parts.join("; ")}.`,
        });
      }
      if (options.length >= maxOptions) break;
    }
  }

  // 2. Move fixes (if we still have room for more options or no same-time fix exists)
  if (options.length === 0) {
    const otherPeriods = PERIODS.filter((p) => p !== entry.time);
    for (const targetPeriod of otherPeriods) {
      const classBusy = others.some(
        (o) => o.time === targetPeriod && o.className === entry.className
      );
      if (classBusy) continue;

      const busyTeachers = new Set(
        others.filter((o) => o.time === targetPeriod).map((o) => o.faculty)
      );
      const busyRooms = new Set(
        others.filter((o) => o.time === targetPeriod).map((o) => o.room)
      );

      const teacherCandidates = KNOWN_TEACHERS.filter(
        (t) =>
          !busyTeachers.has(t) &&
          isTeacherEligible(t, targetPeriod, entry, originalMap, unavail)
      ).sort((a, b) => {
        if (a === entry.faculty) return -1;
        if (b === entry.faculty) return 1;
        const loadDiff =
          countTeacherLoad(others, a) - countTeacherLoad(others, b);
        if (loadDiff !== 0) return loadDiff;
        return a.localeCompare(b);
      });

      const roomCandidates = KNOWN_ROOMS.filter(
        (r) =>
          !busyRooms.has(r) &&
          isRoomEligible(r, targetPeriod, entry, originalMap, unavail)
      ).sort((a, b) => {
        if (a === entry.room) return -1;
        if (b === entry.room) return 1;
        const aMatch = ROOM_INFO[a].isLab === entry.isLab ? 0 : 1;
        const bMatch = ROOM_INFO[b].isLab === entry.isLab ? 0 : 1;
        return aMatch - bMatch;
      });

      for (const chosenTeacher of teacherCandidates) {
        for (const chosenRoom of roomCandidates) {
          if (options.length >= maxOptions) break;
          const load = countTeacherLoad(others, chosenTeacher);
          const teacherNote =
            chosenTeacher === entry.faculty
              ? `${chosenTeacher} is free`
              : `${chosenTeacher} can cover (${load} class${load === 1 ? "" : "es"} today)`;
          const roomNote = entry.isLab
            ? `lab ${chosenRoom} is free`
            : `Room ${chosenRoom} is free`;

          addOption({
            kind: "move",
            time: targetPeriod,
            faculty: chosenTeacher,
            room: chosenRoom,
            requiresApproval: true,
            teacherLoad: load,
            reason: `No same-time fix available. Move ${entry.className} ${entry.subject} from ${entry.time} to ${targetPeriod}: class ${entry.className}, ${teacherNote}, and ${roomNote}. Approval required.`,
          });
        }
        if (options.length >= maxOptions) break;
      }
      if (options.length >= maxOptions) break;
    }
  }

  return options;
}

export function buildWhatsAppNotice(
  changes: ProposedChange[],
  lang: NoticeLanguage = "en"
): string {
  const actionable = changes.filter((c) => c.after !== null);
  const impossible = changes.filter((c) => c.after === null);

  if (actionable.length === 0 && impossible.length === 0) {
    if (lang === "hi") {
      return "✅ *ClassRescue अपडेट*\nकोई भी कक्षा प्रभावित नहीं है। समय-सारणी सामान्य रूप से चलेगी।";
    }
    if (lang === "mr") {
      return "✅ *ClassRescue अपडेट*\nकोणत्याही वर्गावर परिणाम नाही. वेळापत्रक नेहमीप्रमाणे राहील.";
    }
    return "✅ *ClassRescue Update*\nNo classes are affected. Timetable remains as scheduled.";
  }

  const lines: string[] = [];
  if (lang === "hi") {
    lines.push("📢 *समय-सारणी अपडेट (ClassRescue)*", "");
  } else if (lang === "mr") {
    lines.push("📢 *वेळापत्रक अपडेट (ClassRescue)*", "");
  } else {
    lines.push("📢 *Timetable Update (ClassRescue)*", "");
  }

  for (const c of actionable) {
    const after = c.after!;
    if (lang === "hi") {
      if (c.kind === "move") {
        lines.push(
          `🔄 *${c.className} – ${c.subject}* का समय *${c.before.time}* से *${after.time}* किया गया | शिक्षक: ${after.faculty} | कक्ष: ${after.room}`
        );
      } else {
        const parts: string[] = [];
        if (after.faculty !== c.before.faculty)
          parts.push(`शिक्षक: ${after.faculty} (पहले ${c.before.faculty})`);
        if (after.room !== c.before.room)
          parts.push(`कक्ष: ${after.room} (पहले ${c.before.room})`);
        lines.push(
          `✏️ *${c.className} – ${c.subject}* (${after.time}): ${parts.join(", ")}`
        );
      }
    } else if (lang === "mr") {
      if (c.kind === "move") {
        lines.push(
          `🔄 *${c.className} – ${c.subject}* वेळ *${c.before.time}* ऐवजी *${after.time}* | शिक्षक: ${after.faculty} | खोली: ${after.room}`
        );
      } else {
        const parts: string[] = [];
        if (after.faculty !== c.before.faculty)
          parts.push(`शिक्षक: ${after.faculty} (आधी ${c.before.faculty})`);
        if (after.room !== c.before.room)
          parts.push(`खोली: ${after.room} (आधी ${c.before.room})`);
        lines.push(
          `✏️ *${c.className} – ${c.subject}* (${after.time}): ${parts.join(", ")}`
        );
      }
    } else {
      if (c.kind === "move") {
        lines.push(
          `🔄 *${c.className} – ${c.subject}* moved from *${c.before.time}* → *${after.time}* | Faculty: ${after.faculty} | Room: ${after.room}`
        );
      } else {
        const updates: string[] = [];
        if (after.faculty !== c.before.faculty) {
          updates.push(`Faculty: ${after.faculty} (was ${c.before.faculty})`);
        }
        if (after.room !== c.before.room) {
          updates.push(`Room: ${after.room} (was ${c.before.room})`);
        }
        lines.push(
          `✏️ *${c.className} – ${c.subject}* (${after.time}): ${updates.join(", ")}`
        );
      }
    }
  }

  for (const c of impossible) {
    if (lang === "hi") {
      lines.push(
        `⚠️ *${c.className} – ${c.subject}* (${c.before.time}): अभी कोई विकल्प उपलब्ध नहीं है। कृपया समन्वयक के अपडेट की प्रतीक्षा करें।`
      );
    } else if (lang === "mr") {
      lines.push(
        `⚠️ *${c.className} – ${c.subject}* (${c.before.time}): सध्या पर्याय उपलब्ध नाही. कृपया समन्वयकांच्या अपडेटची वाट पहा.`
      );
    } else {
      lines.push(
        `⚠️ *${c.className} – ${c.subject}* (${c.before.time}): No replacement available right now. Please await coordinator update.`
      );
    }
  }

  if (lang === "hi") {
    lines.push("", "कृपया समय पर पहुँचें और अपनी कक्षा के ग्रुप में शेयर करें। 🙏");
  } else if (lang === "mr") {
    lines.push("", "कृपया वेळेत या आणि आपल्या वर्गाच्या ग्रुपमध्ये शेअर करा. 🙏");
  } else {
    lines.push("", "Please be on time. Share with your class group. 🙏");
  }

  return lines.join("\n");
}

export function computeRescuePlan(
  currentTimetable: TimetableEntry[],
  previousDisruptions: Disruption[],
  newDisruption: Disruption,
  originalTimetable: TimetableEntry[] = INITIAL_TIMETABLE
): RescuePlan {
  const originalMap = getOriginalMap(originalTimetable);
  const allDisruptions = [...previousDisruptions, newDisruption];
  const unavail = buildUnavailabilityMap(allDisruptions);

  const brokenEntryIds = new Set<string>();
  const repairedEntryIds: string[] = [];

  const initialConflicts = validateTimetable(currentTimetable, allDisruptions);
  const conflictIds = new Set(initialConflicts.flatMap((c) => c.entryIds));

  for (const entry of currentTimetable) {
    const teacherBad = isTeacherUnavailable(entry.faculty, entry.time, unavail);
    const roomBad = isRoomUnavailable(entry.room, entry.time, unavail);
    const labBad = entry.isLab && !ROOM_INFO[entry.room]?.isLab;

    if (teacherBad || roomBad || labBad || conflictIds.has(entry.id)) {
      brokenEntryIds.add(entry.id);
      if (entryDiffersFromOriginal(entry, originalMap)) {
        repairedEntryIds.push(entry.id);
      }
    }
  }

  const workingTimetable: TimetableEntry[] = currentTimetable.map((e) => ({
    ...e,
  }));
  const proposedChanges: ProposedChange[] = [];
  const brokenEntries = workingTimetable.filter((e) =>
    brokenEntryIds.has(e.id)
  );
  const fixedEntries = workingTimetable.filter(
    (e) => !brokenEntryIds.has(e.id)
  );

  const placedEntries: TimetableEntry[] = [...fixedEntries];

  for (const entry of brokenEntries) {
    const isRepair = repairedEntryIds.includes(entry.id);
    const before = {
      time: entry.time,
      faculty: entry.faculty,
      room: entry.room,
    };

    const options = findOptions(entry, placedEntries, originalMap, unavail, 3);
    const best = options[0] ?? null;

    if (best) {
      const updated: TimetableEntry = {
        ...entry,
        time: best.time,
        faculty: best.faculty,
        room: best.room,
      };
      placedEntries.push(updated);
      const after = {
        time: updated.time,
        faculty: updated.faculty,
        room: updated.room,
      };
      const rejectedReasons = buildRejectedReasons(
        entry,
        placedEntries.filter((p) => p.id !== entry.id),
        originalMap,
        unavail,
        best.faculty,
        best.room
      );

      proposedChanges.push({
        entryId: entry.id,
        className: entry.className,
        subject: entry.subject,
        isLab: entry.isLab,
        kind: best.kind,
        requiresApproval: best.requiresApproval,
        isRepair,
        before,
        after,
        changedFields: getChangedFields(before, after),
        reason: isRepair ? `Repairing earlier fix: ${best.reason}` : best.reason,
        options,
        selectedOptionId: best.id,
        rejectedReasons,
      });
      continue;
    }

    // Impossible case
    placedEntries.push({ ...entry });
    const rejectedReasons = buildRejectedReasons(
      entry,
      placedEntries.filter((p) => p.id !== entry.id),
      originalMap,
      unavail,
      null,
      null
    );
    const missingNeed = entry.isLab
      ? "a free teacher and an available lab"
      : "a free teacher and an available room";

    proposedChanges.push({
      entryId: entry.id,
      className: entry.className,
      subject: entry.subject,
      isLab: entry.isLab,
      kind: "impossible",
      requiresApproval: false,
      isRepair,
      before,
      after: null,
      changedFields: [],
      reason: `Impossible to reschedule ${entry.className} (${entry.subject}): no period has the class, ${missingNeed} all free. No teacher or room was invented.`,
      options: [],
      selectedOptionId: null,
      rejectedReasons,
    });
  }

  const periodRank = (p: Period) => PERIODS.indexOf(p);
  const updatedTimetable = [...placedEntries].sort((a, b) => {
    const pDiff = periodRank(a.time) - periodRank(b.time);
    if (pDiff !== 0) return pDiff;
    return a.className.localeCompare(b.className);
  });

  const finalConflicts = validateTimetable(updatedTimetable, allDisruptions);

  return {
    disruption: newDisruption,
    allDisruptions,
    affectedEntryIds: [...brokenEntryIds],
    repairedEntryIds,
    proposedChanges,
    updatedTimetable,
    conflicts: finalConflicts,
    requiresMoveApproval: proposedChanges.some((c) => c.requiresApproval),
    hasImpossible: proposedChanges.some((c) => c.kind === "impossible"),
    whatsappNotice: buildWhatsAppNotice(proposedChanges, "en"),
  };
}
