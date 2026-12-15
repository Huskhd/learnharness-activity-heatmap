import { test } from "node:test";
import assert from "node:assert/strict";
process.env.TZ = "America/New_York";
const m = await import("../dist/main.js");
const t = (local) => new Date(local).getTime();
const MIN = 60000;

test("active time merges overlapping sessions and skips long breaks", () => {
	const events = [[t("2026-03-02T09:00"), 0], [t("2026-03-02T09:10"), 0], [t("2026-03-02T09:20"), 0], [t("2026-03-02T10:00"), 0],
		[t("2026-03-02T09:05"), 1], [t("2026-03-02T09:15"), 1]];
	const spans = m.activeSpans(events);
	assert.deepEqual(spans, [[t("2026-03-02T09:00"), t("2026-03-02T09:20")]]);
});

test("actions in different sessions are not joined into time", () => {
	assert.deepEqual(m.activeSpans([[t("2026-03-02T09:00"), 0], [t("2026-03-02T09:10"), 1]]), []);
});

test("a span across midnight is split between the two days", () => {
	const days = new Map([["2026-03-02", { activeMs: 0 }], ["2026-03-03", { activeMs: 0 }]]);
	m.addActiveTime([[t("2026-03-02T23:55"), t("2026-03-03T00:05")]], days);
	assert.equal(days.get("2026-03-02").activeMs, 5 * MIN);
	assert.equal(days.get("2026-03-03").activeMs, 5 * MIN);
});

test("the spring-forward night keeps real elapsed time", () => {
	// 01:50 to 03:05 local on 2026-03-08 is 15 real minutes in New York.
	const spans = m.activeSpans([[t("2026-03-08T01:50"), 0], [t("2026-03-08T03:05"), 0]]);
	assert.equal(spans[0][1] - spans[0][0], 15 * MIN);
	const days = new Map([["2026-03-08", { activeMs: 0 }]]);
	m.addActiveTime(spans, days);
	assert.equal(days.get("2026-03-08").activeMs, 15 * MIN);
});

test("shade levels use fixed thresholds", () => {
	assert.deepEqual([0, 1, 5, 6, 15, 16, 30, 31, 400].map((n) => m.levelOf(n, m.ACTION_LEVELS)), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
	assert.deepEqual(m.levelRanges(m.ACTION_LEVELS), ["1–5", "6–15", "16–30", "31+"]);
});

test("streaks count today or yesterday as current, across a leap day", () => {
	const days = new Map(["2028-02-27", "2028-02-28", "2028-02-29", "2028-03-01"].map((k) => [k, {}]));
	const today = m.dayNumber("2028-03-02");
	assert.deepEqual(m.streaksOf(days, today), { current: 4, longest: 4, doneToday: false });
	assert.deepEqual(m.streaksOf(days, m.dayNumber("2028-03-03")).current, 0);
});

test("days are bucketed by local date and by session type", () => {
	const data = { sessions: [{ kind: "teach" }, { kind: "practice" }], events: [
		[t("2026-12-31T23:30"), 0, 0, 1, 0], [t("2027-01-01T00:10"), 0, 1, 1, 0], [t("2027-01-01T00:12"), 1, 2, 1, 0]] };
	const all = m.aggregateDays(data, "all");
	assert.deepEqual([...all.days.keys()], ["2026-12-31", "2027-01-01"]);
	assert.equal(all.days.get("2027-01-01").total, 2);
	const practice = m.aggregateDays(data, "practice");
	assert.equal(practice.filtered.length, 1);
	assert.equal(practice.days.size, 1);
});
