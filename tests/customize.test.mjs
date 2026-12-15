import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, cpSync, rmSync, readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
process.env.TZ = "America/Mexico_City";

const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/", pretendToBeVisual: true });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage });
const m = await import("../dist/main.js");
const require = createRequire(import.meta.url);
const backend = require("../dist/backend.cjs");
const here = dirname(fileURLToPath(import.meta.url));
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const year = new Date().getFullYear();
const D = (md, hm) => new Date(year + "-" + md + "T" + hm).getTime();

function backendIn(dataDirectory) {
	const handlers = {};
	backend.activate({ dataDirectory, handle: (name, fn) => { handlers[name] = fn; }, learning: {} });
	return handlers;
}
const tempData = () => join(mkdtempSync(join(tmpdir(), "hm-")), "data");

// ---- Saved settings -------------------------------------------------------

test("the frontend and backend agree on every option", () => {
	assert.deepEqual(m.PREF_OPTIONS, backend.PREF_OPTIONS);
	assert.deepEqual(m.normalizePrefs({}), backend.normalizePrefs({}));
	const odd = { color: "custom", customColor: "#ABCDEF", scale: "heavy", weekStart: "sunday", cellShape: "circle", cellSize: "large",
		show: { "tile.best": false, "hover.span": true, "nope": true, "fact.gaps": "yes" }, extra: 1 };
	assert.deepEqual(m.normalizePrefs(odd), backend.normalizePrefs(odd));
});

test("settings saved by 1.2 carry over and are rewritten in the new layout", () => {
	const data = tempData(); mkdirSync(data, { recursive: true });
	writeFileSync(join(data, "prefs.json"), JSON.stringify({ color: "blue", filter: "teach", shade: "time", goal: 30 }));
	const h = backendIn(data);
	const before = h.getPrefs();
	assert.deepEqual([before.color, before.filter, before.shade, before.goal], ["blue", "teach", "time", 30]);
	h.setPrefs({ show: { "tile.best": false } });
	const file = JSON.parse(readFileSync(join(data, "prefs.json"), "utf8"));
	assert.equal(file.version, backend.PREFS_VERSION);
	assert.deepEqual([file.color, file.filter, file.shade, file.goal, file.show], ["blue", "teach", "time", 30, { "tile.best": false }]);
});

test("unknown show ids, wrong types and bad colours are dropped; reset goes back to defaults", () => {
	const h = backendIn(tempData());
	h.setPrefs({ show: { "tile.best": false, "nope": false, "hover.span": "yes" }, customColor: "red", scale: "huge" });
	let p = h.getPrefs();
	assert.deepEqual(p.show, { "tile.best": false });
	assert.equal(p.customColor, "#10b981");
	assert.equal(p.scale, "standard");
	h.setPrefs({ customColor: "#ABCDEF", color: "custom" });
	p = h.getPrefs();
	assert.equal(p.customColor, "#abcdef");
	h.setPrefs({ reset: true });
	assert.deepEqual(h.getPrefs(), backend.normalizePrefs({}));
});

test("a settings file from a newer version is never overwritten", () => {
	const data = tempData(); mkdirSync(data, { recursive: true });
	const newer = JSON.stringify({ version: backend.PREFS_VERSION + 1, color: "rose", futureThing: [1, 2] });
	writeFileSync(join(data, "prefs.json"), newer);
	const h = backendIn(data);
	assert.equal(h.getPrefs().color, "rose");
	assert.throws(() => h.setPrefs({ color: "blue" }), /newer version/);
	assert.equal(readFileSync(join(data, "prefs.json"), "utf8"), newer);
});

test("an unreadable settings file is kept aside instead of being overwritten", () => {
	const data = tempData(); mkdirSync(data, { recursive: true });
	writeFileSync(join(data, "prefs.json"), "{ not json");
	const h = backendIn(data);
	assert.equal(h.getPrefs().color, "emerald");
	h.setPrefs({ color: "teal" });
	const kept = readdirSync(data).filter((name) => name.startsWith("prefs.unreadable-"));
	assert.equal(kept.length, 1);
	assert.equal(readFileSync(join(data, kept[0]), "utf8"), "{ not json");
	assert.equal(h.getPrefs().color, "teal");
});

test("an update that replaces dist/ keeps the saved settings in data/", () => {
	// Same layout LearnHarness uses: <plugins>/activity-heatmap/{dist,data}.
	const plugin = join(mkdtempSync(join(tmpdir(), "hm-plugins-")), "activity-heatmap");
	cpSync(join(here, "..", "dist"), join(plugin, "dist"), { recursive: true });
	const data = join(plugin, "data");
	backendIn(data).setPrefs({ color: "violet", goal: 45, show: { "section.hour": false } });
	assert.deepEqual(readdirSync(join(plugin, "dist")).sort(), readdirSync(join(here, "..", "dist")).sort(), "nothing is written into dist/");
	rmSync(join(plugin, "dist"), { recursive: true });
	cpSync(join(here, "..", "dist"), join(plugin, "dist"), { recursive: true });
	const after = backendIn(data).getPrefs();
	assert.deepEqual([after.color, after.goal, after.show], ["violet", 45, { "section.hour": false }]);
	assert.ok(existsSync(join(data, "prefs.json")));
});

// ---- The view -------------------------------------------------------------

const sample = () => ({
	sessions: [{ id: "a", title: "A", kind: "teach", count: 6 }, { id: "b", title: "B", kind: "practice", count: 1 }],
	events: [[D("01-14", "09:00"), 0, 0, 1, 0], [D("01-14", "09:10"), 0, 1, 1, 1], [D("01-14", "09:20"), 0, 0, 1, 0], [D("01-14", "10:30"), 0, 0, 1, 0],
		[D("01-14", "09:05"), 1, 2, 1, 0]],
	graph: null,
});

/** Mounts the plugin with a fake host. `opts.settings` turns on the app's settings page. */
function mount({ prefs = {}, settings = true, failSave = false } = {}) {
	localStorage.clear();
	let view, settingsMount = null; const saved = []; const rowsMounted = [];
	const ctx = {
		registerView: (v) => { view = v; }, registerAction() {}, placeAction() {},
		call: async (name, input) => {
			if (name === "setPrefs") { saved.push(input); if (failSave) throw new Error("disk full"); return {}; }
			return name === "activity" ? sample() : name === "getPrefs" ? backend.normalizePrefs(prefs) : {};
		},
		onAppEvent: () => () => {}, onResync: () => () => {},
		app: { openSession() {}, openView() {}, openSettings() { ctx.app.opened = true; } },
	};
	// An app with a settings page also has ctx.ui; an older one has neither.
	if (settings) {
		ctx.registerSettings = (s) => { settingsMount = s.mount; return () => {}; };
		ctx.ui = { mountSettingsRows(container, props) { const h = { props, update(p) { h.props = p; }, dispose() {} }; rowsMounted.push(h); return h; } };
	}
	m.activate(ctx);
	const container = document.createElement("div"); document.body.append(container);
	const cleanup = view.mount(container, new AbortController().signal);
	return { ctx, container, saved, cleanup, rowsMounted, openSettingsPage: () => {
		const page = document.createElement("div"); document.body.append(page);
		const controller = new AbortController();
		settingsMount(page, controller.signal);
		return { page, close: () => controller.abort() };
	} };
}
const cell = (c, md) => c.querySelector(`.hm-grid .hm-cell[data-key="${year}-${md}"]`);
const hover = (c, md) => { cell(c, md).dispatchEvent(new window.MouseEvent("mouseover", { bubbles: true })); return [...c.querySelector(".hm-tooltip").children].map((n) => n.textContent); };
const tileLabels = (c) => [...c.querySelectorAll(".hm-tile-label")].filter((n) => n.closest(".hm-tiles")).map((n) => n.textContent);

test("hidden tiles, facts and sections stay out of the view", async () => {
	const { container, cleanup } = mount({ prefs: { show: { "tile.longest": false, "tile.best": false, "tile.activeTime": true, "fact.week": false, "section.hour": false, "section.footnote": false } } });
	await tick(20);
	const labels = tileLabels(container);
	assert.ok(!labels.includes("Longest streak") && !labels.some((l) => l.startsWith("Best day")));
	assert.ok(labels.includes("Active time in " + year));
	assert.equal(container.querySelector('[data-fact="week"]'), null);
	assert.ok(container.querySelector('[data-fact="recent"]'));
	assert.deepEqual([...container.querySelectorAll(".hm-charts .hm-card-title")].map((n) => n.textContent), ["By weekday · " + year]);
	assert.equal(container.querySelector(".hm-footnote"), null);
	cleanup();
});

test("the hover card shows the lines chosen", async () => {
	const { container, cleanup } = mount({ prefs: { show: { "hover.time": false, "hover.breakdown": true, "hover.span": true, "hover.sessions": true } } });
	await tick(20);
	assert.deepEqual(hover(container, "01-14").slice(1), ["5 actions", "3 messages · 1 answer · 1 practice submission", "From 09:00 to 10:30", "In 2 sessions"]);
	cleanup();
	const off = mount({ prefs: { show: { "hover.actions": false, "hover.time": false } } });
	await tick(20);
	assert.equal(hover(off.container, "01-14").length, 1, "only the date");
	off.cleanup();
});

test("weeks can start on Sunday", async () => {
	const { container, cleanup } = mount({ prefs: { weekStart: "sunday" } });
	await tick(20);
	const jan14 = new Date(year, 0, 14);
	assert.equal(cell(container, "01-14").style.gridRow, String(jan14.getDay() + 2));
	assert.deepEqual([...container.querySelectorAll(".hm-weekday")].map((n) => n.textContent), ["Mon", "Wed", "Fri"]);
	assert.equal(container.querySelector(".hm-bar-label").textContent, "Sun");
	cleanup();
});

test("the gentle scale fills squares with less activity", async () => {
	assert.equal(m.dayLevel({ total: 4, activeMs: 0 }, "actions"), 1);
	assert.equal(m.dayLevel({ total: 4, activeMs: 0 }, "actions", "light"), 2);
	assert.equal(m.dayLevel({ total: 40, activeMs: 0 }, "actions", "heavy"), 3);
	assert.equal(m.dayLevel({ total: 1, activeMs: 25 * 60000 }, "time", "light"), 3);
	assert.deepEqual(m.timeRanges(m.TIME_SCALES.standard), ["under 15 min", "15–44 min", "45–89 min", "90+ min"]);
	const { container, cleanup } = mount({ prefs: { scale: "light" } });
	await tick(20);
	assert.ok(cell(container, "01-14").classList.contains("hm-l2"));
	assert.match(container.querySelector(".hm-legend").textContent, /1–23–56–1011\+/);
	cleanup();
});

test("a custom colour, square shape and size apply to the view", async () => {
	const { container, cleanup } = mount({ prefs: { color: "custom", customColor: "#123456", cellShape: "circle", cellSize: "large" } });
	await tick(20);
	const root = container.querySelector(".lh-heatmap");
	assert.equal(root.style.getPropertyValue("--hm-accent"), "#123456");
	assert.ok(root.classList.contains("hm-shape-circle") && root.classList.contains("hm-size-large"));
	const custom = container.querySelector('.hm-swatch[aria-label="Custom colour"]');
	assert.equal(custom.hidden, false);
	assert.equal(custom.getAttribute("aria-pressed"), "true");
	cleanup();
});

test("the settings page uses the app's rows, groups them, and changes the open view at once", async () => {
	const { ctx, container, saved, cleanup, rowsMounted, openSettingsPage } = mount();
	await tick(20);
	const { page, close } = openSettingsPage();
	assert.deepEqual([...page.querySelectorAll(".hm-settings-title")].map((n) => n.textContent), ["Look", "Sections", "Stat tiles", "Hover card", "About you"]);
	const tiles = rowsMounted.find((h) => h.props.rows.some((r) => r.key === "tile.longest"));
	await tiles.props.rows.find((r) => r.key === "tile.longest").onChange(false);
	assert.ok(!tileLabels(container).includes("Longest streak"), "view updated");
	assert.equal(tiles.props.rows.find((r) => r.key === "tile.longest").value, false, "row shows the saved value");
	assert.deepEqual(saved.at(-1), { show: { "tile.longest": false } });
	const look = rowsMounted.find((h) => h.props.rows.some((r) => r.key === "color"));
	assert.equal(look.props.rows.find((r) => r.key === "customColor").validate("blue"), "Use a six-digit hex colour like #10b981.");
	await look.props.rows.find((r) => r.key === "customColor").onChange("#FF0000");
	assert.equal(container.querySelector(".lh-heatmap").style.getPropertyValue("--hm-accent"), "#ff0000");
	container.querySelector(".hm-customize").click();
	assert.equal(ctx.app.opened, true, "Customize opens the app's settings page");
	page.querySelector(".hm-settings-footer button").click();
	await tick(5);
	assert.ok(tileLabels(container).includes("Longest streak"), "reset shows it again");
	assert.deepEqual(saved.at(-1), { reset: true });
	close();
	assert.equal(page.children.length, 0);
	cleanup();
});

test("a failed save is shown on the settings row", async () => {
	const { cleanup, rowsMounted, openSettingsPage } = mount({ failSave: true });
	await tick(20);
	openSettingsPage();
	const row = rowsMounted.flatMap((h) => h.props.rows).find((r) => r.key === "tile.best");
	await assert.rejects(() => row.onChange(false), /Couldn't save/);
	cleanup();
});

test("without the app's settings page, Customize opens a panel in the view", async () => {
	const { container, cleanup } = mount({ settings: false });
	await tick(20);
	container.querySelector(".hm-customize").click();
	const panel = container.querySelector(".hm-panel");
	assert.equal(panel.hidden, false);
	const box = panel.querySelector('input[data-key="tile.current"]');
	box.checked = false; box.dispatchEvent(new window.Event("change"));
	await tick(5);
	assert.ok(!tileLabels(container).includes("Current streak"));
	[...panel.querySelectorAll("button")].find((b) => b.textContent === "Done").click();
	assert.equal(panel.hidden, true);
	cleanup();
});

test("a slow first read does not undo a toggle changed meanwhile", async () => {
	let release; const saved = [];
	const ctx = { registerView: (v) => { ctx.view = v; }, registerAction() {}, placeAction() {}, onAppEvent: () => () => {}, onResync: () => () => {}, app: {},
		call: async (name, input) => {
			if (name === "getPrefs") { await new Promise((r) => { release = r; }); return backend.normalizePrefs({ color: "rose", show: { "tile.best": true } }); }
			if (name === "setPrefs") saved.push(input);
			return {};
		} };
	const store = m.createPrefStore(ctx);
	const loading = store.load();
	await tick(1);
	store.set({ show: { "tile.best": false } });
	release(); await loading;
	assert.equal(m.isShown(store.get(), "tile.best"), false);
	assert.equal(store.get().color, "rose", "fields not touched come from the saved copy");
	assert.deepEqual(saved, [{ show: { "tile.best": false } }]);
	assert.equal(await store.set({ color: "nope" }), false, "invalid choices are not sent");
	assert.equal(saved.length, 1);
});

test("settings cached by 1.2 give the first paint", () => {
	localStorage.clear();
	localStorage.setItem("activity-heatmap:color", "amber");
	localStorage.setItem("activity-heatmap:goal", "45");
	const store = m.createPrefStore({ call: async () => null });
	assert.equal(store.get().color, "amber");
	assert.equal(store.get().goal, 45);
	localStorage.clear();
});
