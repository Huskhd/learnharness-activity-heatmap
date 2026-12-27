import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
process.env.TZ = "America/Mexico_City";

const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/", pretendToBeVisual: true });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage });
const m = await import("../dist/main.js");
const backend = createRequire(import.meta.url)("../dist/backend.cjs");
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const year = new Date().getFullYear();
const D = (md, hm) => new Date(year + "-" + md + "T" + hm).getTime();

// ---- Kept rows and the app's notices --------------------------------------

/** The backend with one saved session per record. updatedAt never moves, as when only a side chat is saved. */
function backendWith(records, { events = true } = {}) {
	const handlers = {}, listeners = [], reads = [];
	backend.activate({
		dataDirectory: join(mkdtempSync(join(tmpdir(), "hm-")), "data"),
		handle: (name, fn) => { handlers[name] = fn; },
		...(events ? { events: { on: (fn) => { listeners.push(fn); return () => {}; }, emit() {} } } : {}),
		learning: {
			listSessions: () => Object.keys(records).map((id) => ({ id, title: id, kind: records[id].kind, updatedAt: "2026-01-01T00:00:00Z", messageCount: 1 })),
			getSession: (id) => { reads.push(id); return records[id]; },
			graph: () => ({ propositions: [], chains: [] }),
		},
	});
	return { activity: () => handlers.activity(), reads, emit: (event) => listeners.forEach((fn) => fn(event)) };
}
const session = (kind) => ({ kind, messages: [{ id: "u", role: "user", content: "hello", timestamp: D("04-01", "10:00") }] });

test("a side helper question counts at once, though the session's updatedAt stays the same", () => {
	const records = { a: session("teach"), b: session("teach") };
	const { activity, reads, emit } = backendWith(records);
	assert.equal(activity().events.length, 2);
	reads.length = 0;
	records.a.sideChats = [{ id: "s", messages: [{ id: "q", role: "user", text: "but why", at: new Date(D("04-01", "10:05")).toISOString() }] }];
	emit({ type: "side-chats-changed", chatId: "a" });
	const events = activity().events;
	assert.equal(events.length, 3);
	assert.deepEqual(events.filter((e) => e[0] === D("04-01", "10:05")), [[D("04-01", "10:05"), 0, 0, 2, 0]]);
	assert.deepEqual(reads, ["a"], "only that session is read again");
});

test("a reply's end time saved after its messages is picked up when the turn settles", () => {
	const records = { a: session("teach") };
	const { activity, emit } = backendWith(records);
	assert.equal(activity().waits.length, 0);
	records.a.turns = [{ id: "t", at: new Date(D("04-01", "10:02")).toISOString() }];
	emit({ type: "turn-settled", chatId: "a" });
	assert.deepEqual(activity().waits, [[D("04-01", "10:00"), D("04-01", "10:02"), 0]]);
});

test("unrelated notices keep the rows, and an app without notices still works", () => {
	const { activity, reads, emit } = backendWith({ a: session("teach") });
	activity(); reads.length = 0;
	emit({ type: "activity-changed" }); emit(null);
	activity();
	assert.deepEqual(reads, []);
	assert.equal(backendWith({ a: session("teach") }, { events: false }).activity().events.length, 1);
});

// ---- Session types --------------------------------------------------------

test("sessions of a kind added by another plugin are Other, not Teaching", () => {
	const { activity } = backendWith({ a: session("teach"), b: session("practice"), c: session("chess:practice"), d: session("notes:free-chat"), e: session(undefined) });
	const data = activity();
	assert.deepEqual(data.sessions.map((s) => s.kind), ["teach", "practice", "other", "other", "teach"]);
	assert.equal(m.aggregateDays(data, "all").filtered.length, 5);
	assert.equal(m.aggregateDays(data, "teach").filtered.length, 2);
	assert.equal(m.aggregateDays(data, "other").filtered.length, 2);
});

// Unmounts even when a check fails; an open page keeps a timer that would hold the test run open.
const mounted = [];
afterEach(() => { for (const cleanup of mounted.splice(0)) cleanup(); });

/** Mounts the plugin with a fake host and records what it registers. */
async function mount(kinds, filter = "all") {
	localStorage.clear();
	let view, activityCalls = 0; const listeners = [], actions = [], opened = [];
	m.activate({
		registerView: (v) => { view = v; }, registerAction: (a) => actions.push(a), placeAction() {},
		call: async (name) => {
			if (name === "getPrefs") return backend.normalizePrefs({ filter });
			if (name !== "activity") return {};
			activityCalls++;
			return { sessions: kinds.map((kind, i) => ({ id: "s" + i, title: "S" + i, kind, count: 1 })),
				events: kinds.map((_, i) => [D("01-14", "09:0" + i), i, 0, 1, 0]), waits: [], graph: null };
		},
		onAppEvent: (fn) => { listeners.push(fn); return () => {}; }, onResync: () => () => {},
		app: { openSession() {}, openView: (id) => opened.push(id) },
	});
	const container = document.createElement("div"); document.body.append(container);
	mounted.push(view.mount(container, new AbortController().signal));
	await tick(20);
	const segment = (label) => [...container.querySelectorAll('[aria-label="Session type"] .hm-segment')].find((b) => b.textContent === label);
	return { container, actions, opened, segment, calls: () => activityCalls, emit: (e) => listeners.forEach((fn) => fn(e)) };
}

test("the Other filter shows only when there are such sessions, and the day list names each type", async () => {
	const plain = await mount(["teach", "practice"]);
	assert.equal(plain.segment("Other").hidden, true);

	const mixed = await mount(["teach", "practice", "other"]);
	assert.equal(mixed.segment("Other").hidden, false);
	mixed.container.querySelector(`.hm-grid .hm-cell[data-key="${year}-01-14"]`).click();
	assert.deepEqual([...mixed.container.querySelectorAll(".hm-session-kind")].map((n) => n.textContent).sort(), ["Other", "Practice", "Teaching"]);

	// A saved Other filter stays visible, so it can be seen and changed.
	const saved = await mount(["teach"], "other");
	assert.equal(saved.segment("Other").hidden, false);
	assert.equal(saved.segment("Other").getAttribute("aria-pressed"), "true");
});

test("the open page reloads after a side helper question", async () => {
	const view = await mount(["teach"]);
	assert.equal(view.calls(), 1);
	view.emit({ type: "side-chats-changed", chatId: "s0" });
	await tick(1700);
	assert.equal(view.calls(), 2);
});

// ---- Shortcut and icon ----------------------------------------------------

test("opening the heatmap can be given a key, and has none by default", async () => {
	const { actions, opened } = await mount(["teach"]);
	const open = actions.find((a) => a.id === "open");
	assert.deepEqual(open.shortcut, { scope: "app" });
	open.run({ placement: "keyboard", surface: "home" });
	assert.deepEqual(opened, ["heatmap"]);
});

test("the manifest names an icon in the form LearnHarness accepts", () => {
	const manifest = JSON.parse(readFileSync(new URL("../dist/manifest.json", import.meta.url), "utf8"));
	assert.match(manifest.icon, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
	assert.ok(manifest.icon.length <= 64);
});
