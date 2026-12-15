import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
process.env.TZ = "America/Mexico_City";

const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/", pretendToBeVisual: true });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage });
const m = await import("../dist/main.js");
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const MIN = 60000;
const year = new Date().getFullYear();
const D = (md, hm) => new Date(year + "-" + md + "T" + hm).getTime();

test("shading by time uses fixed minute thresholds, and any activity is at least shade 1", () => {
	const level = (ms) => m.dayLevel({ total: 3, activeMs: ms }, "time");
	assert.deepEqual([0, 14 * MIN, 15 * MIN, 44 * MIN, 45 * MIN, 90 * MIN, 300 * MIN].map(level), [1, 1, 2, 2, 3, 4, 4]);
	assert.equal(m.dayLevel(undefined, "time"), 0);
	assert.equal(m.dayLevel({ total: 20, activeMs: 0 }, "actions"), 3);
});

test("goal is met at or above the goal, never when off", () => {
	assert.equal(m.goalMet({ activeMs: 30 * MIN }, 30), true);
	assert.equal(m.goalMet({ activeMs: 29 * MIN }, 30), false);
	assert.equal(m.goalMet({ activeMs: 999 * MIN }, 0), false);
	assert.equal(m.goalMet(undefined, 30), false);
});

test("the backend keeps only known shade and goal values", () => {
	const backend = createRequire(import.meta.url)("../dist/backend.cjs");
	const handlers = {};
	backend.activate({ dataDirectory: mkdtempSync(join(tmpdir(), "hm-")), handle: (name, fn) => { handlers[name] = fn; }, learning: {} });
	const pick = (p) => ({ color: p.color, filter: p.filter, shade: p.shade, goal: p.goal });
	assert.deepEqual(pick(handlers.getPrefs()), { color: "emerald", filter: "all", shade: "actions", goal: 0 });
	handlers.setPrefs({ shade: "time", goal: 45 });
	handlers.setPrefs({ shade: "loud", goal: 7 });
	assert.deepEqual(pick(handlers.getPrefs()), { color: "emerald", filter: "all", shade: "time", goal: 45 });
});

function mount(prefs) {
	let view; const saved = [];
	const data = {
		sessions: [{ id: "a", title: "A", kind: "teach", count: 4 }],
		// 40 active minutes on Jan 14, 10 on Jan 13.
		events: [[D("01-14", "09:00"), 0, 0, 1, 0], [D("01-14", "09:15"), 0, 0, 1, 0], [D("01-14", "09:30"), 0, 0, 1, 0], [D("01-14", "09:40"), 0, 0, 1, 0],
			[D("01-13", "09:00"), 0, 0, 1, 0], [D("01-13", "09:10"), 0, 0, 1, 0]],
		graph: null,
	};
	const ctx = { registerView: (v) => { view = v; }, registerAction() {}, placeAction() {},
		call: async (name, input) => { if (name === "setPrefs") saved.push(input); return name === "activity" ? data : name === "getPrefs" ? prefs : {}; },
		onAppEvent: () => () => {}, onResync: () => () => {}, app: { openSession() {}, openView() {} } };
	m.activate(ctx);
	const container = document.createElement("div"); document.body.append(container);
	return { container, saved, cleanup: view.mount(container, new AbortController().signal) };
}
const cell = (c, md) => c.querySelector(`.hm-grid .hm-cell[data-key="${year}-${md}"]`);

test("Shade by Time recolours days and changes the legend", async () => {
	const { container, saved, cleanup } = mount({ color: "emerald", filter: "all", shade: "actions", goal: 0 });
	await tick(20);
	assert.ok(cell(container, "01-14").classList.contains("hm-l1"), "4 actions is shade 1");
	[...container.querySelectorAll(".hm-segment")].find((b) => b.textContent === "Time").click();
	assert.ok(cell(container, "01-14").classList.contains("hm-l2"), "40 minutes is shade 2");
	assert.match(container.querySelector(".hm-legend").textContent, /Active time per day/);
	await tick(5);
	assert.deepEqual(saved, [{ shade: "time" }]);
	cleanup();
});

test("a daily goal marks days that met it and shows in the tooltip", async () => {
	const { container, saved, cleanup } = mount({ color: "emerald", filter: "all", shade: "actions", goal: 30 });
	await tick(20);
	assert.ok(cell(container, "01-14").classList.contains("hm-goal-met"));
	assert.ok(!cell(container, "01-13").classList.contains("hm-goal-met"));
	cell(container, "01-13").dispatchEvent(new window.MouseEvent("mouseover", { bubbles: true }));
	assert.equal(container.querySelector(".hm-tooltip").lastChild.textContent, "10 of 30 min goal");
	assert.match(container.querySelector(".hm-goal-tile").textContent, /Met on 1 day in/);
	const select = container.querySelector(".hm-select");
	select.value = "0"; select.dispatchEvent(new window.Event("change"));
	assert.equal(container.querySelectorAll(".hm-goal-met").length, 0);
	assert.equal(container.querySelector(".hm-goal-tile"), null);
	await tick(5);
	assert.deepEqual(saved, [{ goal: 0 }]);
	cleanup();
});
