import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { KNOWN_ROOMS, KNOWN_TEACHERS } from "@/lib/data";
import { parseMessageLocally } from "@/lib/fallbackParser";
import { expandTimeRangeToPeriods, resolveEntityName } from "@/lib/scheduler";
import type { ParsedDisruption } from "@/lib/types";

const PARSE_SCHEMA = {
  type: "object",
  properties: {
    type: {
      type: ["string", "null"],
      enum: ["teacher", "room", null],
      description: "Whether the disruption is about a teacher or a room. Null if unclear.",
    },
    name: {
      type: ["string", "null"],
      description:
        "Exact teacher or room name from the known list if clearly mentioned. Null if unclear or not mentioned.",
    },
    fromTime: {
      type: ["string", "null"],
      description:
        "Start hour of unavailability (e.g. '10', '11', '12'). Null if not clearly specified.",
    },
    toTime: {
      type: ["string", "null"],
      description:
        "End hour of unavailability (e.g. '11', '12', '1'). Null if not clearly specified.",
    },
    needsClarification: {
      type: "boolean",
      description:
        "True if the message is ambiguous, missing who/what is unavailable, missing the time range, or mentions an unknown teacher/room.",
    },
    question: {
      type: ["string", "null"],
      description:
        "A short, direct clarifying question to ask the coordinator when needsClarification is true. Otherwise null.",
    },
  },
  required: ["type", "name", "fromTime", "toTime", "needsClarification", "question"],
  additionalProperties: false,
} as const;

const SYSTEM_INSTRUCTION = `You are a strict JSON extractor for a college timetable coordinator app called ClassRescue.
Your ONLY job is to convert the coordinator's message about a teacher or room unavailability into JSON matching the schema.

Known teachers: ${KNOWN_TEACHERS.join(", ")}.
Known rooms: ${KNOWN_ROOMS.join(", ")}.
Valid timetable day range: 10-1 (periods are 10-11, 11-12, 12-1).

Rules:
- NEVER guess missing information.
- NEVER suggest fixes, replacements, or notices.
- If the message does not clearly specify whether it is a teacher or room, set type=null, needsClarification=true, and ask a short question.
- If the teacher or room name is missing or ambiguous, set name=null, needsClarification=true, and ask which teacher or room is unavailable.
- If the time range is missing or ambiguous (e.g., "Patil is absent" with no time, or "in the morning"), set fromTime=null, toTime=null, needsClarification=true, and ask for the exact period (10-11, 11-12, 12-1, or a range like 10-12).
- "all day" or "today full day" maps to fromTime="10", toTime="1".
- If a teacher or room name is NOT in the known lists, still copy the mentioned name verbatim and set needsClarification=true with a question noting it is not in the timetable.
- When everything is clear, set needsClarification=false and question=null.`;

function normalizeAndValidate(parsed: ParsedDisruption): ParsedDisruption {
  if (parsed.needsClarification) {
    return {
      ...parsed,
      question:
        parsed.question?.trim() ||
        "Could you clarify which teacher or room is unavailable and for which time period (10-11, 11-12, or 12-1)?",
    };
  }

  if (parsed.type !== "teacher" && parsed.type !== "room") {
    return {
      type: null,
      name: parsed.name,
      fromTime: parsed.fromTime,
      toTime: parsed.toTime,
      needsClarification: true,
      question: "Is this disruption for a teacher or a room?",
    };
  }

  const canonicalName = resolveEntityName(parsed.type, parsed.name);
  if (!canonicalName) {
    const allowedList =
      parsed.type === "teacher" ? KNOWN_TEACHERS.join(", ") : KNOWN_ROOMS.join(", ");
    return {
      type: parsed.type,
      name: parsed.name,
      fromTime: parsed.fromTime,
      toTime: parsed.toTime,
      needsClarification: true,
      question: parsed.name
        ? `"${parsed.name}" is not a recognized ${parsed.type} in today's timetable. Known ${parsed.type}s: ${allowedList}. Which one did you mean?`
        : `Which ${parsed.type} is unavailable? Known ${parsed.type}s: ${allowedList}.`,
    };
  }

  const periods = expandTimeRangeToPeriods(parsed.fromTime, parsed.toTime);
  if (periods.length === 0) {
    return {
      type: parsed.type,
      name: canonicalName,
      fromTime: parsed.fromTime,
      toTime: parsed.toTime,
      needsClarification: true,
      question: `For which period is ${canonicalName} unavailable? Please specify 10-11, 11-12, 12-1, or a range like 10-12.`,
    };
  }

  return {
    type: parsed.type,
    name: canonicalName,
    fromTime: parsed.fromTime,
    toTime: parsed.toTime,
    needsClarification: false,
    question: null,
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { message?: string };
    const message = body?.message?.trim();

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a disruption message." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      const localParsed = normalizeAndValidate(parseMessageLocally(message));
      return NextResponse.json({
        parsed: localParsed,
        model: "local-parser",
        source: "local-fallback",
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-helium";

    const interaction = await ai.interactions.create({
      model,
      system_instruction: SYSTEM_INSTRUCTION,
      input: message,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: PARSE_SCHEMA,
      },
      store: false,
    });

    if (!interaction.output_text) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    let rawParsed: ParsedDisruption;
    try {
      rawParsed = JSON.parse(interaction.output_text) as ParsedDisruption;
    } catch {
      return NextResponse.json(
        { error: "Gemini returned invalid JSON. Please rephrase your message." },
        { status: 502 }
      );
    }

    const validated = normalizeAndValidate(rawParsed);
    return NextResponse.json({ parsed: validated, model, source: "gemini" });
  } catch (err) {
    console.error("Parse route error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to parse disruption message.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
