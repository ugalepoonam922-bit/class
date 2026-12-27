import type { Period, RoomInfo, TimetableEntry } from "./types";

export const INITIAL_TIMETABLE: TimetableEntry[] = [
  {
    id: "sya-dsa",
    time: "10-11",
    className: "SY-A",
    subject: "DSA",
    faculty: "Patil",
    room: "301",
    isLab: false,
  },
  {
    id: "sya-dbms-lab",
    time: "11-12",
    className: "SY-A",
    subject: "DBMS Lab",
    faculty: "Kulkarni",
    room: "Lab 2",
    isLab: true,
  },
  {
    id: "syb-dsa",
    time: "11-12",
    className: "SY-B",
    subject: "DSA",
    faculty: "Patil",
    room: "302",
    isLab: false,
  },
  {
    id: "syb-maths",
    time: "12-1",
    className: "SY-B",
    subject: "Maths",
    faculty: "Joshi",
    room: "302",
    isLab: false,
  },
];

// Teachers are free ONLY in these listed periods (beyond their own original slot if undisrupted)
export const TEACHER_AVAILABILITY: Record<string, Period[]> = {
  Patil: [],
  Joshi: ["10-11", "11-12"],
  Deshmukh: ["11-12", "12-1"],
  Kulkarni: ["12-1"],
};

export const KNOWN_TEACHERS = Object.keys(TEACHER_AVAILABILITY);

// Rooms are free ONLY in these listed periods (beyond their own original slot if undisrupted)
export const ROOM_INFO: Record<string, RoomInfo> = {
  "301": { name: "301", isLab: false, freePeriods: [] },
  "302": { name: "302", isLab: false, freePeriods: [] },
  "303": { name: "303", isLab: false, freePeriods: ["10-11", "11-12", "12-1"] },
  "Lab 1": { name: "Lab 1", isLab: true, freePeriods: ["12-1"] },
  "Lab 2": { name: "Lab 2", isLab: true, freePeriods: [] },
};

export const KNOWN_ROOMS = Object.keys(ROOM_INFO);

export const KNOWN_CLASSES = ["SY-A", "SY-B"];
