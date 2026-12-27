export type Period = "10-11" | "11-12" | "12-1";

export const PERIODS: Period[] = ["10-11", "11-12", "12-1"];

export type DisruptionType = "teacher" | "room";

export type NoticeLanguage = "en" | "hi" | "mr";

export interface ParsedDisruption {
  type: DisruptionType | null;
  name: string | null;
  fromTime: string | null;
  toTime: string | null;
  needsClarification: boolean;
  question: string | null;
}

export interface Disruption {
  id: string;
  type: DisruptionType;
  name: string;
  periods: Period[];
  fromTime: string;
  toTime: string;
  rawMessage: string;
  timestamp: number;
}

export interface TimetableEntry {
  id: string;
  time: Period;
  className: string;
  subject: string;
  faculty: string;
  room: string;
  isLab: boolean;
}

export interface RoomInfo {
  name: string;
  isLab: boolean;
  freePeriods: Period[];
}

export type FixKind = "same-time" | "move" | "impossible";

export interface FixOption {
  id: string;
  kind: "same-time" | "move";
  time: Period;
  faculty: string;
  room: string;
  reason: string;
  requiresApproval: boolean;
  teacherLoad: number;
}

export interface RejectedReason {
  entity: string;
  entityType: "teacher" | "room";
  period: Period;
  reason: string;
}

export interface ProposedChange {
  entryId: string;
  className: string;
  subject: string;
  isLab: boolean;
  kind: FixKind;
  requiresApproval: boolean;
  isRepair: boolean;
  before: {
    time: Period;
    faculty: string;
    room: string;
  };
  after: {
    time: Period;
    faculty: string;
    room: string;
  } | null;
  reason: string;
  changedFields: Array<"time" | "faculty" | "room">;
  options: FixOption[];
  selectedOptionId: string | null;
  rejectedReasons: RejectedReason[];
}

export interface Conflict {
  type: "teacher" | "room" | "class" | "lab-mismatch" | "unavailable";
  message: string;
  entryIds: string[];
}

export interface RescuePlan {
  disruption: Disruption;
  allDisruptions: Disruption[];
  affectedEntryIds: string[];
  repairedEntryIds: string[];
  proposedChanges: ProposedChange[];
  updatedTimetable: TimetableEntry[];
  conflicts: Conflict[];
  requiresMoveApproval: boolean;
  hasImpossible: boolean;
  whatsappNotice: string;
}
