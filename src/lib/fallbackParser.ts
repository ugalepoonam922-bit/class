import { KNOWN_ROOMS, KNOWN_TEACHERS } from "./data";
import { expandTimeRangeToPeriods } from "./scheduler";
import type { DisruptionType, ParsedDisruption } from "./types";

/**
 * Deterministic fallback parser used ONLY when GEMINI_API_KEY is not configured.
 * Strictly follows the same JSON contract and never guesses missing info.
 */
export function parseMessageLocally(rawMessage: string): ParsedDisruption {
  const msg = rawMessage.trim();
  const lower = msg.toLowerCase();

  // Detect mentioned known teacher
  const matchedTeacher = KNOWN_TEACHERS.find((t) =>
    new RegExp(`\\b${t.toLowerCase()}\\b`, "i").test(msg)
  );

  // Detect mentioned known room (handles "Lab 2", "lab2", "Room 301", "301")
  const matchedRoom = KNOWN_ROOMS.find((r) => {
    const escaped = r.replace(/\s+/g, "\\s*");
    return new RegExp(`\\b${escaped}\\b`, "i").test(msg);
  });

  let type: DisruptionType | null = null;
  let name: string | null = null;

  if (matchedTeacher && !matchedRoom) {
    type = "teacher";
    name = matchedTeacher;
  } else if (matchedRoom && !matchedTeacher) {
    type = "room";
    name = matchedRoom;
  } else if (matchedTeacher && matchedRoom) {
    return {
      type: null,
      name: null,
      fromTime: null,
      toTime: null,
      needsClarification: true,
      question: `Did you mean teacher ${matchedTeacher} or room ${matchedRoom} is unavailable? Please report one at a time.`,
    };
  } else {
    // Check if user mentioned an unknown teacher/room explicitly
    const roomHint = msg.match(/\b(?:room|lab)\s*([a-z0-9-]+)\b/i);
    if (roomHint) {
      return {
        type: "room",
        name: roomHint[0],
        fromTime: null,
        toTime: null,
        needsClarification: true,
        question: `"${roomHint[0]}" is not a recognized room in today's timetable. Known rooms: ${KNOWN_ROOMS.join(", ")}.`,
      };
    }
    return {
      type: null,
      name: null,
      fromTime: null,
      toTime: null,
      needsClarification: true,
      question: `Which teacher (${KNOWN_TEACHERS.join(", ")}) or room (${KNOWN_ROOMS.join(", ")}) is unavailable, and for which period?`,
    };
  }

  // Extract time range strictly — never guess if absent
  let fromTime: string | null = null;
  let toTime: string | null = null;

  if (/\b(all day|full day|whole day)\b/i.test(lower)) {
    fromTime = "10";
    toTime = "1";
  } else {
    const fromToMatch = lower.match(
      /\bfrom\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s+(?:to|till|until|-|–)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i
    );
    const dashMatch = lower.match(
      /\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:-|–|to)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/i
    );
    const atMatch = lower.match(/\bat\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/i);

    if (fromToMatch) {
      fromTime = fromToMatch[1].trim();
      toTime = fromToMatch[2].trim();
    } else if (dashMatch) {
      fromTime = dashMatch[1].trim();
      toTime = dashMatch[2].trim();
    } else if (atMatch) {
      fromTime = atMatch[1].trim();
      toTime = null;
    }
  }

  const periods = expandTimeRangeToPeriods(fromTime, toTime);
  if (periods.length === 0) {
    return {
      type,
      name,
      fromTime: null,
      toTime: null,
      needsClarification: true,
      question: `For which period is ${name} unavailable? Please specify 10-11, 11-12, 12-1, or a range like 10-12.`,
    };
  }

  return {
    type,
    name,
    fromTime,
    toTime: toTime ?? String(Number(fromTime) + 1),
    needsClarification: false,
    question: null,
  };
}
