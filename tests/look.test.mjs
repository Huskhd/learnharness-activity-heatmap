// Time format, the Polygons shape, gradients, time accuracy and the settings audit.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
process.env.TZ = "America/Mexico_City";

const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/", pretendToBeVisual: true });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage });
after(() => dom.window.close());
const m = await import("../dist/main.js");
const require = createRequire(import.meta.url);
const backend = require("../dist/backend.cjs");
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const year = new Date().getFullYear();
const D = (md, hm) => new Date(year + "-" + md + "T" + hm).getTime();
const MIN = 60000;

/** Rich sample: every About you fact has data. */
const rich = () => {
	const events = [];
	// Fourteen actions on Jan 14 in a teaching session, including answers with every outcome.
	const outcomes = [1, 1, 2, 3, 1, 0, 1, 2, 3, 0];
	outcomes.forEach((outcome, i) => events.push([D("01-14", "14:00") + i * 2 * MIN, 0, 1, i === 0 ? 30 : 4, outcome]));
	for (let i = 0; i < 4; i++) events.push([D("01-14", "15:00") + i * MIN, 0, 0, 5, 0]);
	events.push([D("01-15", "09:00"), 1, 2, 3, 0]);
	return { sessions: [{ id: "a", title: "A", kind: "teach", count: 14 }, { id: "b", title: "B", kind: "practice", count: 1 }],
		events, waits: [[D("01-14", "15:03"), D("01-14", "15:10"), 0]], graph: { propositions: 12, chains: 3 } };
};

function mount({ prefs = {}, data = rich } = {}) {
	localStorage.clear();
	let view, settingsMount = null; const saved = []; const rowsMounted = [];
	const ctx = {
		registerView: (v) => { view = v; }, registerAction() {}, placeAction() {},
		call: async (name, input) => {
			if (name === "setPrefs") { saved.push(input); return {}; }
			return name === "activity" ? data() : name === "getPrefs" ? backend.normalizePrefs(prefs) : {};
		},
		onAppEvent: () => () => {}, onResync: () => () => {},
		app: { openSession() {}, openView() {}, openSettings() {} },
		registerSettings: (s) => { settingsMount = s; return () => {}; },
		ui: { mountSettingsRows(container, props) { const h = { props, update(p) { h.props = p; }, dispose() {} }; rowsMounted.push(h); return h; } },
	};
	m.activate(ctx);
	const container = document.createElement("div"); document.body.append(container);
	const controller = new AbortController();
	view.mount(container, controller.signal);
	const cleanup = () => { controller.abort(); container.remove(); };
	return { container, saved, cleanup, rowsMounted, openSettingsPage: () => {
		const page = document.createElement("div"); document.body.append(page);
		const controller = new AbortController();
		settingsMount(page, controller.signal);
		return { page, close: () => controller.abort() };
	} };
}
const cell = (c, md) => c.querySelector(`.hm-grid .hm-cell[data-key="${year}-${md}"]`);
const hover = (c, md) => { cell(c, md).dispatchEvent(new window.MouseEvent("mouseover", { bubbles: true })); return [...c.querySelector(".hm-tooltip").children].map((n) => n.textContent); };
const rowOf = (rowsMounted, key) => rowsMounted.flatMap((h) => h.props.rows).find((r) => r.key === key);

// ---- Time of day ------------------------------------------------------------

test("times of day follow the 12-hour or 24-hour setting everywhere", async () => {
	assert.equal(m.clock(D("01-14", "00:05")), "00:05");
	assert.equal(m.clock(D("01-14", "00:05"), "12h"), "12:05 AM");
	assert.equal(m.clock(D("01-14", "12:30"), "12h"), "12:30 PM");
	assert.equal(m.clock(D("01-14", "21:07"), "12h"), "9:07 PM");
	assert.equal(m.hourText(14, "12h"), "2 PM");
	assert.equal(m.hourText(14), "14:00");
	assert.deepEqual([0, 6, 12, 18].map((h) => m.hourAxis(h, "12h")), ["12a", "6a", "12p", "6p"]);
	assert.equal(m.hourRange(0, "12h"), "12:00–12:59 AM");
	const { container, cleanup } = mount({ prefs: { clock: "12h", show: { "hover.span": true } } });
	await tick(20);
	assert.ok(hover(container, "01-14").includes("From 2:00 PM to 3:03 PM"));
	assert.match(container.querySelector('[data-fact="rhythm"]').textContent, /around 2 PM/);
	const hourChart = [...container.querySelectorAll(".hm-charts .hm-card")].at(-1);
	assert.deepEqual([...hourChart.querySelectorAll(".hm-bar-label")].map((n) => n.textContent).filter(Boolean), ["12a", "6a", "12p", "6p"]);
	assert.match(hourChart.querySelector(".hm-bar-col:nth-child(15)").getAttribute("aria-label"), /^2:00–2:59 PM: 10 actions/);
	cell(container, "01-14").click();
	await tick(5);
	assert.match(container.querySelector(".hm-detail").textContent, /first action 2:00 PM, last 3:03 PM/);
	cleanup();
	const day = mount({ prefs: { show: { "hover.span": true } } });
	await tick(20);
	assert.ok(hover(day.container, "01-14").includes("From 14:00 to 15:03"));
	day.cleanup();
});

// ---- Accuracy ---------------------------------------------------------------

test("questions asked in the side helper count, once each, and reply waits come from turn records", () => {
	const record = {
		messages: [{ id: "u1", role: "user", content: "hi there", timestamp: D("01-14", "10:00") },
			// The app copies side-helper exchanges into the transcript later; those copies don't count.
			{ id: "x1", role: "custom", customType: "side-question", content: "Learner: why?", details: {}, timestamp: D("01-14", "10:02") }],
		sideChats: [{ id: "t1", messages: [
			{ id: "q1", role: "user", text: "why does this happen", at: new Date(D("01-14", "10:01")).toISOString() },
			{ id: "a1", role: "assistant", text: "because", at: new Date(D("01-14", "10:01")).toISOString() },
			{ id: "q1", role: "user", text: "why does this happen", at: new Date(D("01-14", "10:01")).toISOString() },
			{ id: "q2", role: "user", text: "bad time", at: "not a date" }] }, null, { id: "t2" }],
		turns: [{ at: new Date(D("01-14", "10:00") + 30000).toISOString() }, { at: new Date(D("01-14", "10:05")).toISOString() },
			// A background job that finished long after the last action adds nothing.
			{ at: new Date(D("01-14", "11:00")).toISOString() }, { at: "nope" }],
	};
	const rows = backend.sessionEvents(record, 3);
	assert.deepEqual(rows, [[D("01-14", "10:00"), 3, 0, 2, 0], [D("01-14", "10:01"), 3, 0, 4, 0]]);
	// Each action waits for the last reply that finished before the next action.
	assert.deepEqual(backend.replyWaits(record, rows, 3), [[D("01-14", "10:00"), D("01-14", "10:00") + 30000, 3], [D("01-14", "10:01"), D("01-14", "10:05"), 3]]);
	assert.deepEqual(backend.replyWaits({ turns: [] }, rows, 3), []);
	assert.deepEqual(backend.sessionEvents({ messages: [], sideChats: "x" }, 0), []);
});

test("the activity read returns reply waits next to the events", () => {
	const handlers = {};
	const record = { messages: [{ id: "u1", role: "user", content: "a", timestamp: D("02-01", "08:00") }],
		turns: [{ at: new Date(D("02-01", "08:00") + 2 * MIN).toISOString() }] };
	backend.activate({ dataDirectory: join(mkdtempSync(join(tmpdir(), "hm-")), "data"), handle: (n, fn) => { handlers[n] = fn; },
		learning: { listSessions: () => [{ id: "s", title: "S", kind: "teach" }], getSession: () => record, graph: () => ({}) } });
	const result = handlers.activity();
	assert.deepEqual(result.waits, [[D("02-01", "08:00"), D("02-01", "08:02"), 0]]);
	assert.equal(result.events.length, 1);
});

test("active time adds the wait for a reply, without counting overlap twice", () => {
	const events = [[D("03-01", "10:00"), 0], [D("03-01", "10:05"), 0]];
	assert.deepEqual(m.activeSpans(events), [[D("03-01", "10:00"), D("03-01", "10:05")]]);
	// The wait after the last action extends the time; the one inside the gap changes nothing.
	const waits = [[D("03-01", "10:05"), D("03-01", "10:06"), 0], [D("03-01", "10:00"), D("03-01", "10:01"), 0]];
	assert.deepEqual(m.activeSpans(events, waits), [[D("03-01", "10:00"), D("03-01", "10:06")]]);
	// A one-action day now has time too.
	const data = { sessions: [{ kind: "teach" }, { kind: "practice" }], events: [[D("03-02", "10:00"), 1, 0, 1, 0]],
		waits: [[D("03-02", "10:00"), D("03-02", "10:02"), 1]] };
	assert.equal(m.aggregateDays(data, "all").days.get(year + "-03-02").activeMs, 2 * MIN);
	assert.equal(m.aggregateDays(data, "practice").days.get(year + "-03-02").activeMs, 2 * MIN);
	assert.equal(m.aggregateDays(data, "teach").days.get(year + "-03-02"), undefined);
	assert.equal(m.aggregateDays({ ...data, waits: undefined }, "all").days.get(year + "-03-02").activeMs, 0, "an older backend still works");
});

test("the golden LearnHarness sessions are read the way the app records them", async () => {
	// Real records from LearnHarness's own test data, if a checkout is next to this one.
	const { existsSync, readFileSync, readdirSync } = await import("node:fs");
	const dir = "/home/claude/amosblomqvist/learnharness/tests/fixtures/golden-data/chats";
	if (!existsSync(dir)) return;
	for (const name of readdirSync(dir)) {
		const record = JSON.parse(readFileSync(join(dir, name), "utf8"));
		const rows = backend.sessionEvents(record, 0);
		const waits = backend.replyWaits(record, rows, 0);
		for (const row of rows) assert.ok(Number.isFinite(row[0]) && row[0] > Date.UTC(2026, 0, 1));
		// Every wait starts at one of the learner's actions and ends at a turn's end.
		const turnEnds = new Set((record.turns || []).map((t) => Date.parse(t.at)));
		for (const [start, end] of waits) { assert.ok(rows.some((r) => r[0] === start)); assert.ok(turnEnds.has(end)); assert.ok(end - start <= 15 * MIN); }
	}
});

// ---- Polygons shape -----------------------------------------------------------

const clipOf = (c) => c.style.getPropertyValue("--hm-clip");
test("Polygons gives each day its own rough shape, the same on every visit", async () => {
	const first = mount({ prefs: { cellShape: "polygons" } });
	await tick(20);
	assert.ok(first.container.querySelector(".lh-heatmap").classList.contains("hm-shape-polygons"));
	const shapes = [...first.container.querySelectorAll(".hm-grid .hm-cell")].map(clipOf);
	assert.ok(shapes.every(Boolean), "every day has a shape");
	assert.equal(new Set(shapes).size, shapes.length, "no two days share a shape");
	for (const shape of shapes) {
		const points = shape.split(", ").map((p) => p.split(" ").map(parseFloat));
		assert.ok(points.length >= 5 && points.length <= 9, "5 to 9 corners");
		for (const [x, y] of points) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100);
	}
	assert.ok(clipOf(first.container.querySelector(".hm-legend .hm-cell")));
	first.cleanup();
	const again = mount({ prefs: { cellShape: "polygons" } });
	await tick(20);
	assert.deepEqual([...again.container.querySelectorAll(".hm-grid .hm-cell")].map(clipOf), shapes);
	again.cleanup();
	assert.equal(m.rockOf(12345), m.rockOf(12345));
	const plain = mount();
	await tick(20);
	assert.equal(clipOf(plain.container.querySelector(".hm-grid .hm-cell")), "");
	plain.cleanup();
});

test("a saved Random shape becomes Polygons", () => {
	assert.equal(backend.normalizePrefs({ cellShape: "random" }).cellShape, "polygons");
	assert.equal(m.normalizePrefs({ cellShape: "random" }).cellShape, "polygons");
});

// ---- Gradients --------------------------------------------------------------

test("gradient colours blend smoothly between the stops", () => {
	const blend = m.blender(["#ff0000", "#0000ff"]);
	assert.equal(blend(0), "#ff0000");
	assert.equal(blend(1), "#0000ff");
	assert.equal(blend(-3), "#ff0000");
	assert.match(blend(0.5), /^#[0-9a-f]{6}$/);
	assert.notEqual(blend(0.5), "#800080", "blended in OKLab, not plain RGB");
	assert.equal(m.blender(["#123456", "#123456", "#123456"])(0.4), "#123456");
	const at = (direction, p) => m.gradientPosition(direction, { dayOfYear: 0, yearDays: 365, row: 0, column: 0, columns: 53, ...p });
	assert.equal(at("months", { dayOfYear: 364 }), 1);
	assert.equal(at("weekdays", { row: 6, column: 30 }), 1);
	assert.equal(at("diagonal", { row: 6, column: 52 }), 1);
	assert.equal(at("centre", { row: 3, column: 26 }), 0);
	assert.ok(at("centre", { row: 0, column: 0 }) > 0.99);
});

test("a Chroma gradient runs from January to December and leaves the rest alone", async () => {
	const { container, cleanup } = mount({ prefs: { gradient: "chroma" } });
	await tick(20);
	const accentOf = (md) => cell(container, md).style.getPropertyValue("--hm-accent");
	assert.equal(accentOf("01-01"), "#ef4444");
	assert.equal(accentOf("12-31"), "#ec4899");
	assert.notEqual(accentOf("06-15"), accentOf("01-01"));
	assert.ok(cell(container, "01-14").classList.contains("hm-l2") || cell(container, "01-14").className.match(/hm-l[1-4]/), "squares still shade by activity");
	const legend = container.querySelector(".hm-legend-gradient");
	assert.match(legend.textContent, /Jan to Dec/);
	assert.match(legend.querySelector(".hm-gradient-strip").style.background, /linear-gradient/);
	cleanup();
	const off = mount();
	await tick(20);
	assert.equal(cell(off.container, "06-15").style.getPropertyValue("--hm-accent"), "");
	assert.equal(off.container.querySelector(".hm-legend-gradient"), null);
	off.cleanup();
});

test("your own gradient runs top to bottom with two to four colours", async () => {
	const { container, cleanup } = mount({ prefs: { gradient: "custom", gradientStops: ["#000000", "#ffffff", "#ff0000"], gradientDirection: "weekdays" } });
	await tick(20);
	const cells = [...container.querySelectorAll(".hm-grid .hm-cell")];
	const byRow = new Map();
	for (const c of cells) { const list = byRow.get(c.style.gridRow) || new Set(); list.add(c.style.getPropertyValue("--hm-accent")); byRow.set(c.style.gridRow, list); }
	for (const colours of byRow.values()) assert.equal(colours.size, 1, "one colour per weekday row");
	assert.equal([...byRow.get("2")][0], "#000000");
	assert.equal([...byRow.get("8")][0], "#ff0000");
	cleanup();
	assert.deepEqual(backend.normalizePrefs({ gradientStops: ["#000000"] }).gradientStops, ["#10b981", "#3b82f6"], "one colour is not a gradient");
	assert.deepEqual(backend.normalizePrefs({ gradientStops: ["#000000", "#111111", "#222222", "#333333", "#444444"] }).gradientStops, ["#10b981", "#3b82f6"]);
	assert.deepEqual(backend.normalizePrefs({ gradientStops: ["#ABCDEF", "#000000"] }).gradientStops, ["#abcdef", "#000000"]);
	assert.deepEqual(m.normalizePrefs({ gradientStops: ["#000000", "red"] }).gradientStops, ["#10b981", "#3b82f6"]);
});

test("the gradient section opens under the colour row and saves each choice", async () => {
	const { container, saved, cleanup, openSettingsPage } = mount();
	await tick(20);
	const { page, close } = openSettingsPage();
	const section = page.querySelector("details.hm-gradient");
	assert.ok(section, "an openable section");
	assert.equal(section.previousElementSibling.classList.contains("hm-colour-row"), true, "right under the colour row");
	assert.equal(section.open, false, "closed while gradients are off");
	assert.deepEqual([...section.querySelectorAll(".hm-gradient-preset")].map((b) => b.textContent), ["Off", "Chroma", "Sunset", "Ocean", "Aurora", "Ember", "Your own"]);
	assert.equal(section.querySelector("select").disabled, true);
	assert.equal(section.querySelector(".hm-gradient-stops").closest(".hm-gradient-row").hidden, true, "your colours only for Your own");
	[...section.querySelectorAll(".hm-gradient-preset")].find((b) => b.textContent === "Sunset").click();
	await tick(5);
	assert.deepEqual(saved.at(-1), { gradient: "sunset" });
	assert.ok(cell(container, "01-14").style.getPropertyValue("--hm-accent"));
	assert.match(page.querySelector(".hm-colour-row").textContent, /tiles and charts/);
	const select = section.querySelector("select");
	assert.equal(select.disabled, false);
	select.value = "diagonal"; select.dispatchEvent(new window.Event("change"));
	await tick(5);
	assert.deepEqual(saved.at(-1), { gradientDirection: "diagonal" });
	assert.match(section.textContent, /top left corner/);
	[...section.querySelectorAll(".hm-gradient-preset")].find((b) => b.textContent === "Your own").click();
	await tick(5);
	const stopsRow = section.querySelector(".hm-gradient-stops");
	assert.equal(stopsRow.closest(".hm-gradient-row").hidden, false);
	assert.equal(stopsRow.querySelectorAll('input[type="color"]').length, 2);
	assert.equal(stopsRow.querySelector(".hm-stop-remove"), null, "two is the least");
	stopsRow.querySelector(".hm-stop-add").click(); await tick(5);
	assert.deepEqual(saved.at(-1), { gradientStops: ["#10b981", "#3b82f6", "#3b82f6"] });
	section.querySelector(".hm-stop-add").click(); await tick(5);
	assert.equal(section.querySelector(".hm-stop-add"), null, "four is the most");
	const third = section.querySelectorAll('.hm-gradient-stops input[type="color"]')[2];
	third.value = "#FF00AA"; third.dispatchEvent(new window.Event("change")); await tick(5);
	assert.deepEqual(saved.at(-1), { gradientStops: ["#10b981", "#3b82f6", "#ff00aa", "#3b82f6"] });
	section.querySelectorAll(".hm-stop-remove")[0].click(); await tick(5);
	assert.deepEqual(saved.at(-1), { gradientStops: ["#3b82f6", "#ff00aa", "#3b82f6"] });
	[...section.querySelectorAll(".hm-gradient-preset")].find((b) => b.textContent === "Off").click(); await tick(5);
	assert.equal(cell(container, "01-14").style.getPropertyValue("--hm-accent"), "");
	close();
	cleanup();
});

// ---- Settings audit -----------------------------------------------------------

test("every show or hide setting changes the view", async () => {
	// Study today and yesterday too, so the streak facts have something to show.
	const now = new Date(); const at = (daysAgo, h) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, h).getTime();
	const data = () => { const d = rich(); d.events.push([at(1, 8), 0, 0, 3, 0], [at(0, 8), 0, 0, 3, 0]); return d; };
	const snapshot = async (show) => {
		const view = mount({ prefs: { goal: 10, show }, data });
		try {
			await tick(20);
			return view.container.querySelector(".lh-heatmap").innerHTML + "|" + hover(view.container, "01-14").join("|");
		} finally { view.cleanup(); }
	};
	const all = await snapshot(Object.fromEntries(m.ITEMS.map((i) => [i.id, true])));
	for (const item of m.ITEMS) {
		assert.notEqual(await snapshot(Object.fromEntries(m.ITEMS.map((i) => [i.id, i.id !== item.id]))), all, item.id + " has an effect");
	}
	// Facts that only show with the right data say so in their description.
	const hint = (id) => m.ITEMS.find((i) => i.id === id).hint;
	assert.match(hint("fact.gaps"), /Multiple-choice only/);
	assert.match(hint("fact.checks"), /multiple-choice/);
	assert.match(hint("fact.longest"), /20 words/);
	assert.match(hint("fact.rhythm"), /10 actions/);
	assert.match(hint("fact.record"), /streak/);
});

test("Honest gaps shows once an “I don't know” is recorded, and not before", async () => {
	const withGap = mount();
	await tick(20);
	assert.match(withGap.container.querySelector('[data-fact="gaps"]').textContent, /2× “I don’t know”/);
	withGap.cleanup();
	const none = mount({ data: () => { const d = rich(); d.events = d.events.map((e) => (e[4] === 3 ? [...e.slice(0, 4), 2] : e)); return d; } });
	await tick(20);
	assert.equal(none.container.querySelector('[data-fact="gaps"]'), null);
	none.cleanup();
	// The backend reads it from multiple-choice answers, as LearnHarness records them.
	assert.equal(backend.classify({ role: "toolResult", toolName: "quiz", details: { dontKnow: true, correct: false, answeredAt: "2026-01-01T00:00:00Z" } })[3], 3);
	assert.equal(backend.classify({ role: "toolResult", toolName: "probe", details: { dontKnow: true, correct: false, answeredAt: "2026-01-01T00:00:00Z" } })[3], 3);
});

test("the settings page has a time format row, the Polygons shape, and a line for ideas", async () => {
	const { cleanup, rowsMounted, openSettingsPage, saved } = mount();
	await tick(20);
	const { page, close } = openSettingsPage();
	const clockRow = rowOf(rowsMounted, "clock");
	assert.deepEqual(clockRow.options.map((o) => o.value), ["24h", "12h"]);
	assert.ok(clockRow.description);
	await clockRow.onChange("12h");
	assert.deepEqual(saved.at(-1), { clock: "12h" });
	assert.ok(rowOf(rowsMounted, "cellShape").options.some((o) => o.value === "polygons" && o.label === "Polygons"));
	assert.match(page.querySelector(".hm-settings-ideas").textContent, /Husk HD \(@huskhd123\)/);
	assert.ok(page.querySelector(".hm-settings-ideas").compareDocumentPosition(page.querySelector(".hm-settings-footer")) & window.Node.DOCUMENT_POSITION_PRECEDING, "at the bottom");
	close();
	cleanup();
});

test("settings from every earlier layout load with the new options at their defaults", () => {
	const data = join(mkdtempSync(join(tmpdir(), "hm-")), "data"); mkdirSync(data, { recursive: true });
	const handlers = {};
	const load = (file) => {
		writeFileSync(join(data, "prefs.json"), JSON.stringify(file));
		backend.activate({ dataDirectory: data, handle: (n, fn) => { handlers[n] = fn; }, learning: {} });
		return handlers.getPrefs();
	};
	const v12 = load({ color: "blue", filter: "teach", shade: "time", goal: 30 });
	assert.deepEqual([v12.color, v12.goal, v12.clock, v12.gradient, v12.cellShape], ["blue", 30, "24h", "off", "rounded"]);
	const v13 = load({ version: 2, color: "custom", customColor: "#e0607e", goal: 37, goalMark: "fill", cellShape: "circle" });
	assert.deepEqual([v13.customColor, v13.goal, v13.goalMark, v13.cellShape, v13.gradientDirection], ["#e0607e", 37, "fill", "circle", "months"]);
	handlers.setPrefs({ gradient: "chroma", clock: "12h", cellShape: "random" });
	const after = handlers.getPrefs();
	assert.deepEqual([after.customColor, after.goal, after.gradient, after.clock, after.cellShape], ["#e0607e", 37, "chroma", "12h", "polygons"]);
});

test("a reload after a turn reads only the session that changed", () => {
	const reads = []; const updated = { a: "2026-01-01T00:00:00Z", b: "2026-01-01T00:00:00Z" };
	const record = (at) => ({ messages: [{ id: "u", role: "user", content: "hello there", timestamp: at }] });
	let graphCalls = 0;
	const handlers = {};
	backend.activate({ dataDirectory: join(mkdtempSync(join(tmpdir(), "hm-")), "data"), handle: (n, fn) => { handlers[n] = fn; }, learning: {
		listSessions: () => Object.entries(updated).map(([id, updatedAt]) => ({ id, title: id, kind: "teach", updatedAt, messageCount: 1 })),
		getSession: (id) => { reads.push(id); return record(id === "a" ? D("04-01", "10:00") : D("04-02", "10:00")); },
		graph: () => { graphCalls++; return { propositions: [1, 2], chains: [] }; } } });
	const first = handlers.activity();
	assert.deepEqual(reads, ["a", "b"]);
	reads.length = 0;
	updated.b = "2026-01-02T00:00:00Z";
	const second = handlers.activity();
	assert.deepEqual(reads, ["b"]);
	assert.deepEqual(second, first, "same result");
	reads.length = 0;
	handlers.activity();
	assert.deepEqual(reads, []);
	assert.equal(graphCalls, 2, "the graph is counted again only after a change");
	// A deleted session drops out, and session numbers stay in order.
	delete updated.a;
	const third = handlers.activity();
	assert.deepEqual(third.sessions.map((s) => s.id), ["b"]);
	assert.deepEqual(third.events.map((e) => e[1]), [0]);
});

test("the gradient preview is a small copy of the real heatmap", async () => {
	const directions = ["months", "weekdays", "diagonal", "centre"];
	const looks = [];
	for (const gradientDirection of directions) {
		const prefs = { gradient: "custom", gradientStops: ["#ff0000", "#0000ff"], gradientDirection, cellShape: "polygons", weekStart: "sunday" };
		const { container, cleanup, openSettingsPage } = mount({ prefs });
		await tick(20);
		const { page, close } = openSettingsPage();
		const preview = page.querySelector(".hm-gradient-summary .hm-preview");
		assert.ok(preview, "shown in the Gradient header");
		const cells = [...preview.querySelectorAll(".hm-preview-cell")];
		const real = [...container.querySelectorAll(".hm-grid .hm-cell")];
		assert.equal(cells.length, real.length, "one square per day of this year");
		for (const c of cells) {
			const r = container.querySelector(`.hm-grid .hm-cell[data-key="${c.dataset.key}"]`);
			assert.equal(c.style.getPropertyValue("--hm-accent"), r.style.getPropertyValue("--hm-accent"), "same colour as the real square");
			assert.equal(c.style.getPropertyValue("--hm-clip"), r.style.getPropertyValue("--hm-clip"), "same shape as the real square");
			assert.equal(Number(c.style.gridRow) + 1, Number(r.style.gridRow), "same row");
			assert.equal(Number(c.style.gridColumn) + 1, Number(r.style.gridColumn), "same column");
		}
		assert.ok(preview.classList.contains("hm-shape-polygons"));
		const levels = new Set(cells.map((c) => c.className.match(/hm-l(\d)/)[1]));
		assert.deepEqual([...levels].sort(), ["0", "1", "2", "3", "4"], "light and dark squares like real study");
		assert.equal(page.querySelector(".hm-gradient-off").hidden, true);
		looks.push(cells.map((c) => c.style.getPropertyValue("--hm-accent")).join());
		close(); cleanup();
	}
	assert.equal(new Set(looks).size, 4, "each direction looks different");

	// Closed: only the small bar (or "Off"), and the grid isn't drawn.
	const { cleanup, openSettingsPage } = mount();
	await tick(20);
	const { page, close } = openSettingsPage();
	const section = page.querySelector("details.hm-gradient");
	assert.equal(section.open, false);
	assert.equal(section.querySelector(".hm-gradient-off").hidden, false);
	assert.equal(section.querySelector(".hm-gradient-bar").hidden, true);
	assert.equal(section.querySelector(".hm-preview-cell"), null, "no grid while closed");
	[...section.querySelectorAll(".hm-gradient-preset")].find((b) => b.textContent === "Sunset").click();
	await tick(5);
	assert.equal(section.querySelector(".hm-gradient-off").hidden, true);
	assert.equal(section.querySelector(".hm-gradient-bar").hidden, false);
	assert.match(section.querySelector(".hm-gradient-bar").style.background, /linear-gradient/, "the old bar while closed");
	assert.equal(section.querySelector(".hm-preview-cell"), null);
	// Opened: the grid, in the chosen gradient, following changes straight away.
	section.open = true; section.dispatchEvent(new window.Event("toggle"));
	await tick(5);
	const first = section.querySelector(".hm-preview-cell").style.getPropertyValue("--hm-accent");
	assert.ok(first, "the grid once opened");
	[...section.querySelectorAll(".hm-gradient-preset")].find((b) => b.textContent === "Ocean").click();
	await tick(5);
	assert.notEqual(section.querySelector(".hm-preview-cell").style.getPropertyValue("--hm-accent"), first, "updates live");
	close(); cleanup();
});

test("dragging a colour shows it live, once a frame, and saves only on letting go", async () => {
	const { container, saved, cleanup, openSettingsPage } = mount({ prefs: { gradient: "custom", gradientStops: ["#ff0000", "#0000ff"] } });
	await tick(20);
	const { page, close } = openSettingsPage();
	const section = page.querySelector("details.hm-gradient");
	assert.equal(section.open, true);
	const firstSquare = () => section.querySelector(".hm-preview-cell").style.getPropertyValue("--hm-accent");
	const realSquare = () => cell(container, "01-01").style.getPropertyValue("--hm-accent");
	const before = firstSquare();
	assert.equal(before, "#ff0000");
	const savesBefore = saved.length;
	const picker = section.querySelector('.hm-gradient-stops input[type="color"]');
	let draws = 0;
	const offCount = (() => { const observer = new window.MutationObserver((list) => { if (list.some((r) => r.type === "childList" && r.target.classList.contains("hm-preview"))) draws++; }); observer.observe(section.querySelector(".hm-preview"), { childList: true }); return () => observer.disconnect(); })();
	for (const value of ["#00ff00", "#00ee00", "#00dd00", "#00cc00"]) { picker.value = value; picker.dispatchEvent(new window.Event("input")); }
	await tick(60);
	assert.equal(firstSquare(), "#00cc00", "the preview follows the drag");
	assert.equal(realSquare(), "#00cc00", "so does the heatmap when it is on screen");
	assert.equal(saved.length, savesBefore, "nothing saved while dragging");
	assert.equal(draws, 0, "only colours change while dragging; the squares are not rebuilt");
	assert.match(section.querySelector(".hm-gradient-bar").style.background, /0, 204, 0|#00cc00/);
	picker.dispatchEvent(new window.Event("change"));
	await tick(5);
	assert.deepEqual(saved.at(-1), { gradientStops: ["#00cc00", "#0000ff"] }, "saved once on letting go");
	assert.equal(saved.length, savesBefore + 1);
	offCount();

	// The single colour, with gradients off.
	[...section.querySelectorAll(".hm-gradient-preset")].find((b) => b.textContent === "Off").click(); await tick(5);
	const n = saved.length;
	const single = page.querySelector('.hm-colour-row input[type="color"]');
	single.value = "#123456"; single.dispatchEvent(new window.Event("input"));
	await tick(40);
	assert.equal(container.querySelector(".lh-heatmap").style.getPropertyValue("--hm-accent"), "#123456");
	assert.equal(section.querySelector(".hm-preview").style.getPropertyValue("--hm-accent"), "#123456");
	assert.equal(saved.length, n);
	close(); cleanup();
});
