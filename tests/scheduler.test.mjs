import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INITIAL_TIMETABLE, KNOWN_ROOMS, KNOWN_TEACHERS, ROOM_INFO } from "../src/lib/data.ts";
import {
  buildWhatsAppNotice,
  computeRescuePlan,
  expandTimeRangeToPeriods,
  getFreeResourcesByPeriod,
  parseHourToken,
  resolveEntityName,
  validateTimetable,
} from "../src/lib/scheduler.ts";

function makeDisruption(id, type, name, fromTime, toTime, rawMessage = "") {
  return {
    id,
    type,
    name,
    periods: expandTimeRangeToPeriods(fromTime, toTime),
    fromTime,
    toTime,
    rawMessage: rawMessage || `${name} unavailable ${fromTime}-${toTime}`,
    timestamp: Date.now(),
  };
}

describe("time parsing and entity resolution", () => {
  it("parses college hours including bare 1 as 1 PM (13)", () => {
    assert.equal(parseHourToken("10"), 10);
    assert.equal(parseHourToken("10:00 AM"), 10);
    assert.equal(parseHourToken("12"), 12);
    assert.equal(parseHourToken("1"), 13);
    assert.equal(parseHourToken("1:00 pm"), 13);
    assert.equal(parseHourToken("13"), 13);
  });

  it("expands time ranges to overlapping periods", () => {
    assert.deepEqual(expandTimeRangeToPeriods("10", "12"), ["10-11", "11-12"]);
    assert.deepEqual(expandTimeRangeToPeriods("12", "1"), ["12-1"]);
    assert.deepEqual(expandTimeRangeToPeriods("10-1", "10-1"), [
      "10-11",
      "11-12",
      "12-1",
    ]);
    assert.deepEqual(expandTimeRangeToPeriods("11-12", null), ["11-12"]);
    assert.deepEqual(expandTimeRangeToPeriods("bad", "time"), []);
  });

  it("resolves known teachers and rooms without inventing unknown ones", () => {
    assert.equal(resolveEntityName("teacher", "Prof. Patil"), "Patil");
    assert.equal(resolveEntityName("teacher", "joshi"), "Joshi");
    assert.equal(resolveEntityName("teacher", "Sharma"), null);
    assert.equal(resolveEntityName("room", "Room 303"), "303");
    assert.equal(resolveEntityName("room", "lab2"), "Lab 2");
    assert.equal(resolveEntityName("room", "Lab 9"), null);
  });
});

describe("validateTimetable", () => {
  it("accepts the initial timetable with no conflicts", () => {
    assert.deepEqual(validateTimetable(INITIAL_TIMETABLE, []), []);
  });

  it("detects teacher, room, class double-bookings and lab mismatches", () => {
    const broken = [
      { ...INITIAL_TIMETABLE[0], time: "11-12", room: "302" }, // clashes with SY-B DSA (Patil & 302)
      { ...INITIAL_TIMETABLE[1], room: "303" }, // Lab session in non-lab
      INITIAL_TIMETABLE[2],
      INITIAL_TIMETABLE[3],
    ];
    const conflicts = validateTimetable(broken, []);
    const types = new Set(conflicts.map((c) => c.type));
    assert.ok(types.has("teacher"));
    assert.ok(types.has("room"));
    assert.ok(types.has("lab-mismatch"));
  });
});

describe("computeRescuePlan", () => {
  it("fixes a single teacher unavailability with a same-time substitute", () => {
    const d1 = makeDisruption("d1", "teacher", "Patil", "11", "12");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);

    assert.equal(plan.hasImpossible, false);
    assert.equal(plan.requiresMoveApproval, false);
    assert.equal(plan.proposedChanges.length, 1);

    const change = plan.proposedChanges[0];
    assert.equal(change.className, "SY-B");
    assert.equal(change.kind, "same-time");
    assert.equal(change.after.time, "11-12");
    assert.notEqual(change.after.faculty, "Patil");
    assert.ok(KNOWN_TEACHERS.includes(change.after.faculty));
    assert.deepEqual(plan.conflicts, []);
  });

  it("fixes a classroom unavailability using free Room 303 at same time", () => {
    const d1 = makeDisruption("d1", "room", "301", "10", "11");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);

    assert.equal(plan.proposedChanges.length, 1);
    const change = plan.proposedChanges[0];
    assert.equal(change.className, "SY-A");
    assert.equal(change.kind, "same-time");
    assert.equal(change.after.faculty, "Patil");
    assert.equal(change.after.room, "303");
    assert.deepEqual(plan.conflicts, []);
  });

  it("offers a move requiring approval when a lab loses Lab 2 at 11-12 (never puts lab in 303)", () => {
    const d1 = makeDisruption("d1", "room", "Lab 2", "11", "12");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);

    assert.equal(plan.hasImpossible, false);
    assert.equal(plan.requiresMoveApproval, true);
    assert.equal(plan.proposedChanges.length, 1);

    const change = plan.proposedChanges[0];
    assert.equal(change.className, "SY-A");
    assert.equal(change.subject, "DBMS Lab");
    assert.equal(change.kind, "move");
    assert.equal(change.requiresApproval, true);
    assert.equal(change.after.time, "12-1");
    assert.equal(change.after.faculty, "Kulkarni");
    assert.equal(change.after.room, "Lab 1");
    assert.equal(ROOM_INFO[change.after.room].isLab, true);
    assert.deepEqual(plan.conflicts, []);
  });

  it("handles a second disruption by starting from updated timetable, remembering earlier unavailability, and repairing broken fixes", () => {
    // Disruption 1: Patil out 11-12 -> SY-B DSA reassigned to Joshi or Deshmukh
    const d1 = makeDisruption("d1", "teacher", "Patil", "11", "12");
    const plan1 = computeRescuePlan(INITIAL_TIMETABLE, [], d1);
    const firstSub = plan1.proposedChanges[0].after.faculty;
    assert.ok(firstSub === "Joshi" || firstSub === "Deshmukh");

    // Disruption 2: That exact substitute is now out 11-12
    const d2 = makeDisruption("d2", "teacher", firstSub, "11", "12");
    const plan2 = computeRescuePlan(plan1.updatedTimetable, [d1], d2);

    assert.equal(plan2.hasImpossible, false);
    assert.equal(plan2.proposedChanges.length, 1);
    const repaired = plan2.proposedChanges[0];
    assert.equal(repaired.className, "SY-B");
    assert.equal(repaired.isRepair, true);
    assert.notEqual(repaired.after.faculty, "Patil"); // remembered d1!
    assert.notEqual(repaired.after.faculty, firstSub); // honors d2!
    assert.equal(repaired.after.faculty, firstSub === "Joshi" ? "Deshmukh" : "Joshi");
    assert.deepEqual(plan2.conflicts, []);
  });

  it("repairs a moved lab when its faculty becomes unavailable in the new slot", () => {
    // Disruption 1: Lab 2 out 11-12 -> SY-A DBMS Lab moves to 12-1 with Kulkarni in Lab 1
    const d1 = makeDisruption("d1", "room", "Lab 2", "11", "12");
    const plan1 = computeRescuePlan(INITIAL_TIMETABLE, [], d1);

    // Disruption 2: Kulkarni out 12-1
    const d2 = makeDisruption("d2", "teacher", "Kulkarni", "12", "1");
    const plan2 = computeRescuePlan(plan1.updatedTimetable, [d1], d2);

    assert.equal(plan2.hasImpossible, false);
    const repaired = plan2.proposedChanges[0];
    assert.equal(repaired.className, "SY-A");
    assert.equal(repaired.isRepair, true);
    assert.equal(repaired.after.time, "12-1");
    assert.equal(repaired.after.room, "Lab 1");
    assert.equal(repaired.after.faculty, "Deshmukh");
    assert.deepEqual(plan2.conflicts, []);
  });

  it("reports impossible and names the class without inventing teachers or rooms", () => {
    // Lab 2 unavailable 11-12 AND Lab 1 unavailable 12-1 -> DBMS Lab has NO lab left
    const d1 = makeDisruption("d1", "room", "Lab 2", "11", "12");
    const d2 = makeDisruption("d2", "room", "Lab 1", "12", "1");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [d1], d2);

    assert.equal(plan.hasImpossible, true);
    const change = plan.proposedChanges.find((c) => c.className === "SY-A");
    assert.ok(change);
    assert.equal(change.kind, "impossible");
    assert.equal(change.after, null);
    assert.match(change.reason, /SY-A/);
    assert.match(change.reason, /DBMS Lab/);
  });

  it("handles multi-period disruption (Patil out 10-12) with zero double-bookings", () => {
    const d1 = makeDisruption("d1", "teacher", "Patil", "10", "12");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);

    assert.equal(plan.hasImpossible, false);
    assert.equal(plan.proposedChanges.length, 2);
    assert.deepEqual(plan.conflicts, []);
    for (const entry of plan.updatedTimetable) {
      assert.ok(KNOWN_TEACHERS.includes(entry.faculty));
      assert.ok(KNOWN_ROOMS.includes(entry.room));
    }
  });

  it("builds a short WhatsApp-style notice", () => {
    const d1 = makeDisruption("d1", "room", "Lab 2", "11", "12");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);
    const notice = buildWhatsAppNotice(plan.proposedChanges);
    assert.match(notice, /SY-A/);
    assert.match(notice, /DBMS Lab/);
    assert.match(notice, /12-1/);
    assert.match(notice, /Lab 1/);
  });

  it("ranks multiple options by lowest teacher workload (Deshmukh 0 classes before Joshi 1 class)", () => {
    const d1 = makeDisruption("d1", "teacher", "Patil", "11", "12");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);
    const change = plan.proposedChanges[0];
    assert.ok(change.options.length >= 2);
    assert.equal(change.options[0].faculty, "Deshmukh");
    assert.equal(change.options[0].teacherLoad, 0);
    assert.ok(change.options.some((o) => o.faculty === "Joshi"));
  });

  it("provides Why-not rejection explanations including lab rule and unavailability", () => {
    const d1 = makeDisruption("d1", "room", "Lab 2", "11", "12");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);
    const change = plan.proposedChanges[0];
    assert.ok(change.rejectedReasons.some((r) => r.entity === "Lab 2" && /unavailable/i.test(r.reason)));
    assert.ok(change.rejectedReasons.some((r) => r.entity === "303" && /not a lab/i.test(r.reason)));
  });

  it("reports free resources per period and supports Hindi/Marathi notices", () => {
    const free = getFreeResourcesByPeriod(INITIAL_TIMETABLE, []);
    assert.ok(free["11-12"].teachers.includes("Deshmukh"));
    assert.ok(free["12-1"].rooms.includes("Lab 1"));

    const d1 = makeDisruption("d1", "teacher", "Patil", "11", "12");
    const plan = computeRescuePlan(INITIAL_TIMETABLE, [], d1);
    const hi = buildWhatsAppNotice(plan.proposedChanges, "hi");
    const mr = buildWhatsAppNotice(plan.proposedChanges, "mr");
    assert.match(hi, /शिक्षक/);
    assert.match(mr, /शिक्षक/);
  });
});
