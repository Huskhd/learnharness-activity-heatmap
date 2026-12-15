import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
process.env.TZ = "America/Mexico_City";

const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/", pretendToBeVisual: true });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage });
const { activate } = await import("../dist/main.js");
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const t = (local) => new Date(local).getTime();
const year = new Date().getFullYear();
const D = (md, hm) => t(year + "-" + md + "T" + hm);

const sample = () => ({
	sessions: [{ id: "a", title: "Teach A", kind: "teach", count: 4 }, { id: "b", title: "Teach B", kind: "teach", count: 2 }],
	events: [[D("01-14", "09:00"), 0, 0, 5, 0], [D("01-14", "09:10"), 0, 1, 3, 1], [D("01-14", "09:20"), 0, 0, 2, 0], [D("01-14", "10:00"), 0, 0, 1, 0],
		[D("01-14", "09:05"), 1, 0, 4, 0], [D("01-14", "09:15"), 1, 0, 4, 0], [D("01-13", "14:00"), 0, 0, 1, 0]],
	graph: null,
});

/** Mounts the view with a fake host. `call` answers ctx.call; events are fired with emit(). */
function mount(call) {
	let view; const listeners = [];
	const ctx = {
		registerView: (v) => { view = v; }, registerAction() {}, placeAction() {},
		call, onAppEvent: (fn) => { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
		onResync: () => () => {}, app: { openSession() {}, openView() {} },
	};
	activate(ctx);
	const container = document.createElement("div"); document.body.append(container);
	const controller = new AbortController();
	const cleanup = view.mount(container, controller.signal);
	return { container, cleanup, listeners, emit: (e) => listeners.forEach((fn) => fn(e)) };
}
const basicCall = (data) => async (name) => (name === "activity" ? data : name === "getPrefs" ? { color: "emerald", filter: "all" } : {});
const cell = (c, key) => c.querySelector(`.hm-grid .hm-cell[data-key="${key}"]`);
const tip = (c) => [...c.querySelector(".hm-tooltip").children].map((n) => n.textContent);

test("hovering a day shows its actions and active time", async () => {
	const { container, cleanup } = mount(basicCall(sample()));
	await tick(20);
	cell(container, year + "-01-14").dispatchEvent(new window.MouseEvent("mouseover", { bubbles: true }));
	assert.equal(tip(container)[1], "6 actions · ≈ 20 min active");
	cell(container, year + "-01-13").dispatchEvent(new window.MouseEvent("mouseover", { bubbles: true }));
	assert.equal(tip(container)[1], "1 action · under a minute active");
	cleanup();
});

test("keyboard: one tab stop, arrows move, Enter opens the day", async () => {
	const { container, cleanup } = mount(basicCall(sample()));
	await tick(20);
	const stops = container.querySelectorAll(".hm-grid .hm-cell[tabindex='0']");
	assert.equal(stops.length, 1);
	const start = cell(container, year + "-01-13");
	start.focus();
	start.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
	assert.equal(document.activeElement.dataset.key, year + "-01-14");
	assert.equal(tip(container)[1], "6 actions · ≈ 20 min active");
	document.activeElement.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
	assert.ok(container.querySelector(".hm-detail"));
	assert.equal(document.activeElement.dataset.key, year + "-01-14", "focus stays on the day after the redraw");
	assert.equal(document.activeElement.getAttribute("aria-pressed"), "true");
	cleanup();
});

test("a filter with no matches says so and offers to show all", async () => {
	localStorage.setItem("activity-heatmap:filter", "practice");
	const { container, cleanup } = mount(async (name) => (name === "activity" ? sample() : name === "getPrefs" ? { color: "emerald", filter: "practice" } : {}));
	await tick(20);
	const status = container.querySelector(".hm-status");
	assert.match(status.textContent, /No Practice activity yet/);
	status.querySelector("button").click();
	assert.ok(container.querySelector(".hm-status").hidden);
	localStorage.clear();
	cleanup();
});

test("legend shows the count range of each shade", async () => {
	const { container, cleanup } = mount(basicCall(sample()));
	await tick(20);
	assert.match(container.querySelector(".hm-legend").textContent, /01–56–1516–3031\+/);
	cleanup();
});

test("loads run one at a time and a change during a load triggers one more", async () => {
	let calls = 0, release;
	const first = sample(), second = { ...sample(), events: [...sample().events, [D("01-15", "08:00"), 0, 0, 1, 0]] };
	const { container, emit, cleanup } = mount(async (name) => {
		if (name !== "activity") return name === "getPrefs" ? { color: "emerald", filter: "all" } : {};
		calls++;
		if (calls === 1) { await new Promise((r) => { release = r; }); return first; }
		return second;
	});
	await tick(5);
	emit({ type: "chats-changed" });
	await tick(1700); // debounce passes while the first read is still out
	assert.equal(calls, 1, "no second read while the first is in flight");
	release(); await tick(20);
	assert.equal(calls, 2, "exactly one follow-up read");
	assert.ok(cell(container, year + "-01-15").className.includes("hm-l1"), "newer data wins");
	cleanup();
});

test("a slow first preference read does not undo a colour picked meanwhile", async () => {
	let releasePrefs; const saved = [];
	const { container, cleanup } = mount(async (name, input) => {
		if (name === "getPrefs") { await new Promise((r) => { releasePrefs = r; }); return { color: "rose", filter: "all" }; }
		if (name === "setPrefs") { saved.push(input); return {}; }
		return sample();
	});
	await tick(5);
	container.querySelector('.hm-swatch[aria-label="Blue colour"]').click();
	releasePrefs(); await tick(20);
	assert.equal(container.querySelector('.hm-swatch[aria-label="Blue colour"]').getAttribute("aria-pressed"), "true");
	assert.deepEqual(saved, [{ color: "blue" }], "only the changed field is sent");
	cleanup();
});

test("a failed save is shown with a retry", async () => {
	const { container, cleanup } = mount(async (name) => { if (name === "setPrefs") throw new Error("disk full"); return name === "activity" ? sample() : { color: "emerald", filter: "all" }; });
	await tick(20);
	container.querySelector('.hm-swatch[aria-label="Blue colour"]').click();
	await tick(5);
	assert.match(container.querySelector(".hm-note").textContent, /Couldn't save/);
	cleanup();
});

test("a failed refresh keeps the last data and offers a retry", async () => {
	let n = 0;
	const { container, emit, cleanup } = mount(async (name) => {
		if (name !== "activity") return { color: "emerald", filter: "all" };
		if (++n === 2) throw new Error("offline");
		return sample();
	});
	await tick(20);
	emit({ type: "record-changed", chatId: "a" });
	await tick(1600);
	assert.ok(cell(container, year + "-01-14").className.includes("hm-l2"));
	assert.match(container.querySelector(".hm-status").textContent, /Couldn't refresh/);
	container.querySelector(".hm-status button").click(); await tick(20);
	assert.ok(container.querySelector(".hm-status").hidden);
	cleanup();
});

test("after unmount, late answers change nothing and teardown can run twice", async () => {
	let release;
	const { container, listeners, cleanup } = mount(async (name) => { if (name === "activity") await new Promise((r) => { release = r; }); return name === "activity" ? sample() : { color: "emerald", filter: "all" }; });
	await tick(5);
	cleanup(); cleanup();
	release(sample()); await tick(10);
	assert.equal(container.children.length, 0);
	assert.equal(listeners.length, 0);
});
