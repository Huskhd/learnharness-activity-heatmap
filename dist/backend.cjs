/**
 * Activity heatmap backend: a read-only projection of learner activity.
 * It returns one row per thing the learner did (a message, an answered
 * question, a practice submission). The frontend buckets them by local day.
 * Nothing here writes to LearnHarness's learning data.
 *
 * Event row: [timestampMs, sessionIndex, type, wordsWritten, outcome]
 *   outcome: 0 none, 1 quiz correct, 2 quiz incorrect, 3 "I don't know"
 */
const fs = require("node:fs");
const path = require("node:path");

const MESSAGE = 0, ANSWER = 1, PRACTICE = 2;
const HEX = /^#[0-9a-f]{6}$/i;
// Display preferences. These lists must match the ones in main.js (a test checks).
const COLORS = ["emerald", "teal", "blue", "indigo", "violet", "pink", "rose", "orange", "amber", "custom"];
const FILTERS = ["all", "teach", "practice", "other"];
// "goal" shades each day by how close it came to the daily goal.
const SHADES = ["actions", "time", "goal"];
// Daily goal in whole minutes of active time; 0 means no goal.
const GOAL_MAX = 720;
const isGoal = (value) => Number.isInteger(value) && value >= 0 && value <= GOAL_MAX;
// How days that met the goal are marked on the grid.
const GOAL_MARKS = ["outline", "fill", "dot", "none"];
const SCALES = ["light", "standard", "heavy"];
const WEEK_STARTS = ["monday", "sunday"];
// "polygons" gives each day its own rough, rock-like shape. Its first name was "random".
const SHAPES = ["rounded", "square", "circle", "polygons"];
const SIZES = ["small", "medium", "large"];
// How times of day are written.
const CLOCKS = ["24h", "12h"];
// Gradient colours across the grid. "off" uses the single colour.
const GRADIENTS = ["off", "chroma", "sunset", "ocean", "aurora", "ember", "custom"];
const DIRECTIONS = ["months", "weekdays", "diagonal", "centre"];
// Your own gradient: two to four colours.
const isStops = (value) => Array.isArray(value) && value.length >= 2 && value.length <= 4 && value.every((c) => typeof c === "string" && HEX.test(c));
// Parts of the view the learner can show or hide. Saved as overrides only.
const SHOW_IDS = [
	"section.controls", "section.tiles", "section.legend", "section.about", "section.weekday", "section.hour", "section.footnote",
	"tile.current", "tile.longest", "tile.activeDays", "tile.actions", "tile.activeTime", "tile.goal", "tile.best",
	"hover.actions", "hover.time", "hover.breakdown", "hover.span", "hover.sessions", "hover.goal",
	"fact.activeTime", "fact.week", "fact.answers", "fact.words", "fact.longest", "fact.graph", "fact.rhythm",
	"fact.recent", "fact.record", "fact.checks", "fact.gaps",
];
// Version of the prefs.json layout. Raise it when a field changes meaning, and
// read older versions here so saved choices carry over.
const PREFS_VERSION = 2;
const DEFAULT_PREFS = { color: "emerald", customColor: "#10b981", filter: "all", shade: "actions", goal: 0, goalMark: "outline",
	scale: "standard", weekStart: "monday", cellShape: "rounded", cellSize: "medium", clock: "24h",
	gradient: "off", gradientStops: ["#10b981", "#3b82f6"], gradientDirection: "months", show: {} };

/** Copies the valid fields of `input` over `base`. Unknown fields and values are dropped. */
function mergePrefs(base, input) {
	const next = { ...base, gradientStops: [...base.gradientStops], show: { ...base.show } };
	if (!input || typeof input !== "object") return next;
	if (COLORS.includes(input.color)) next.color = input.color;
	if (typeof input.customColor === "string" && HEX.test(input.customColor)) next.customColor = input.customColor.toLowerCase();
	if (FILTERS.includes(input.filter)) next.filter = input.filter;
	if (SHADES.includes(input.shade)) next.shade = input.shade;
	if (isGoal(input.goal)) next.goal = input.goal;
	if (GOAL_MARKS.includes(input.goalMark)) next.goalMark = input.goalMark;
	if (SCALES.includes(input.scale)) next.scale = input.scale;
	if (WEEK_STARTS.includes(input.weekStart)) next.weekStart = input.weekStart;
	const shape = input.cellShape === "random" ? "polygons" : input.cellShape;
	if (SHAPES.includes(shape)) next.cellShape = shape;
	if (SIZES.includes(input.cellSize)) next.cellSize = input.cellSize;
	if (CLOCKS.includes(input.clock)) next.clock = input.clock;
	if (GRADIENTS.includes(input.gradient)) next.gradient = input.gradient;
	if (isStops(input.gradientStops)) next.gradientStops = input.gradientStops.map((c) => c.toLowerCase());
	if (DIRECTIONS.includes(input.gradientDirection)) next.gradientDirection = input.gradientDirection;
	if (input.show && typeof input.show === "object" && !Array.isArray(input.show)) {
		for (const id of SHOW_IDS) if (typeof input.show[id] === "boolean") next.show[id] = input.show[id];
	}
	return next;
}
const normalizePrefs = (saved) => mergePrefs(DEFAULT_PREFS, saved);

const words = (text) => {
	if (typeof text !== "string") return 0;
	const trimmed = text.trim();
	return trimmed ? trimmed.split(/\s+/).length : 0;
};
const contentWords = (content) => {
	if (typeof content === "string") return words(content);
	if (!Array.isArray(content)) return 0;
	return content.reduce((sum, block) => sum + (block && block.type === "text" ? words(block.text) : 0), 0);
};

// Question tools whose saved results are learner answers (LearnHarness core).
const QUESTION_TOOLS = ["quiz", "probe", "ask_user_question", "explain", "recall"];
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const instant = (iso) => (typeof iso === "string" ? Date.parse(iso) : NaN);
// Only a plain-text answer counts as prose; structured plugin answers are
// counted as an action but their words are not guessed.
const plainWords = (value) => (typeof value === "string" ? words(value) : 0);

/**
 * One saved message to an activity row, or null when it is not a learner
 * action. Recognized: learner messages, native question answers, plugin
 * question answers, native practice thinking and plugin problem submissions.
 * Dismissals, error results, other tools' results and background output are
 * ignored. Returns [timestampMs, type, wordsWritten, outcome].
 */
function classify(message) {
	if (!isObject(message)) return null;
	let at = typeof message.timestamp === "number" ? message.timestamp : NaN;
	let type = -1, written = 0, outcome = 0;
	if (message.role === "user") {
		type = MESSAGE;
		written = contentWords(message.content);
	} else if (message.role === "toolResult") {
		const details = message.details;
		if (message.isError || !isObject(details) || details.dismissed) return null;
		if (details.kind === "plugin-question") {
			if (typeof details.questionId !== "string" || !Number.isFinite(instant(details.answeredAt))) return null;
			type = ANSWER;
			at = instant(details.answeredAt);
			written = plainWords(details.answer) + words(details.thinking) + words(details.readingThinking);
		} else if (QUESTION_TOOLS.includes(message.toolName) && Number.isFinite(instant(details.answeredAt))) {
			type = ANSWER;
			at = instant(details.answeredAt);
			written = words(details.text) + words(details.other) + words(details.thinking ?? details.note) + words(details.readingThinking);
			if (details.dontKnow) outcome = 3;
			else if (details.correct === true) outcome = 1;
			else if (details.correct === false) outcome = 2;
		} else return null;
	} else if (message.role === "custom" && message.customType === "practice-thinking") {
		type = PRACTICE;
		written = words(message.details && message.details.text);
	} else if (message.role === "custom" && message.customType === "plugin-problem-submission") {
		const details = message.details;
		if (!isObject(details) || details.kind !== "plugin-problem-submission") return null;
		type = PRACTICE;
		if (Number.isFinite(instant(details.submittedAt))) at = instant(details.submittedAt);
		written = plainWords(details.submission) + words(details.thinking);
	} else return null;
	// 8.64e15 ms is the largest instant a JavaScript Date can hold.
	if (!Number.isFinite(at) || Math.abs(at) > 8.64e15) return null;
	return [at, type, written, outcome];
}

/** Activity rows for one saved session; each saved message counts once.
 * Questions the learner asked the side helper (record.sideChats) count as
 * messages too; the copies the app later adds to the main transcript don't. */
function sessionEvents(record, index) {
	const events = [];
	if (!record || !Array.isArray(record.messages)) return events;
	const seen = new Set();
	for (const message of record.messages) {
		if (isObject(message) && typeof message.id === "string") {
			if (seen.has(message.id)) continue;
			seen.add(message.id);
		}
		const row = classify(message);
		if (row) events.push([row[0], index, row[1], row[2], row[3]]);
	}
	if (Array.isArray(record.sideChats)) {
		const asked = new Set();
		for (const thread of record.sideChats) {
			if (!isObject(thread) || !Array.isArray(thread.messages)) continue;
			for (const message of thread.messages) {
				if (!isObject(message) || message.role !== "user" || typeof message.text !== "string") continue;
				if (typeof message.id === "string") { if (asked.has(message.id)) continue; asked.add(message.id); }
				const at = instant(message.at);
				if (!Number.isFinite(at) || Math.abs(at) > 8.64e15) continue;
				events.push([at, index, MESSAGE, words(message.text), 0]);
			}
		}
	}
	return events;
}

/**
 * Time spent waiting for the teacher's reply after an action, as
 * [start, end, sessionIndex] spans. A reply counts when it ends within 15
 * minutes of the learner's action and before their next one, so a
 * background job that finishes after they left adds nothing.
 */
const WAIT_MAX_MS = 15 * 60 * 1000;
function replyWaits(record, events, index) {
	if (!record || !Array.isArray(record.turns) || !events.length) return [];
	const ends = [];
	for (const turn of record.turns) {
		const at = isObject(turn) ? instant(turn.at) : NaN;
		if (Number.isFinite(at)) ends.push(at);
	}
	if (!ends.length) return [];
	ends.sort((a, b) => a - b);
	const times = events.map((e) => e[0]).sort((a, b) => a - b);
	const waits = [];
	let j = 0;
	for (let i = 0; i < times.length; i++) {
		const start = times[i], nextAction = i + 1 < times.length ? times[i + 1] : Infinity;
		while (j < ends.length && ends[j] <= start) j++;
		// The last reply before the next action, within the limit.
		let end = NaN;
		for (let k = j; k < ends.length && ends[k] < nextAction && ends[k] - start <= WAIT_MAX_MS; k++) end = ends[k];
		if (Number.isFinite(end)) waits.push([start, end, index]);
	}
	return waits;
}
/**
 * The session type shown to the learner. Sessions of a kind added by another
 * plugin ("<pluginId>:<kind>") are "other": the app doesn't say whether such a
 * kind teaches or practises. A session saved without a kind is a teaching one.
 */
const sessionType = (kind) => (kind === undefined || kind === null || kind === "teach" ? "teach" : kind === "practice" ? "practice" : "other");
exports.sessionType = sessionType;
exports.classify = classify;
exports.sessionEvents = sessionEvents;
exports.replyWaits = replyWaits;
exports.normalizePrefs = normalizePrefs;
exports.PREFS_VERSION = PREFS_VERSION;
exports.PREF_OPTIONS = { COLORS, FILTERS, SHADES, GOAL_MAX, GOAL_MARKS, SCALES, WEEK_STARTS, SHAPES, SIZES, CLOCKS, GRADIENTS, DIRECTIONS, SHOW_IDS };

exports.activate = (ctx) => {
	// Display preferences live in this plugin's own data folder
	// (<plugins>/activity-heatmap/data/). LearnHarness replaces only dist/ when
	// the plugin updates and keeps data/, so the file survives updates; it also
	// survives disabling and uninstalling.
	const prefsFile = path.join(ctx.dataDirectory, "prefs.json");
	const readPrefs = () => {
		let text;
		try { text = fs.readFileSync(prefsFile, "utf8"); } catch { return { prefs: normalizePrefs({}), newer: false, broken: false }; }
		let saved;
		try { saved = JSON.parse(text); } catch { saved = undefined; }
		if (!saved || typeof saved !== "object" || Array.isArray(saved)) return { prefs: normalizePrefs({}), newer: false, broken: true };
		// Files from 1.2 and earlier have no version; their fields are read as they are.
		const newer = Number.isInteger(saved.version) && saved.version > PREFS_VERSION;
		return { prefs: normalizePrefs(saved), newer, broken: false };
	};
	ctx.handle("getPrefs", () => readPrefs().prefs);
	// Saves only the fields sent. { reset: true } goes back to the defaults.
	ctx.handle("setPrefs", (input) => {
		const current = readPrefs();
		// A file written by a newer version of this plugin may hold choices this
		// version doesn't know; overwriting it would lose them.
		if (current.newer) throw new Error("Your settings were saved by a newer version of Activity heatmap, so this version won't change them. Update the plugin to change settings.");
		const next = input && input.reset === true ? normalizePrefs({}) : mergePrefs(current.prefs, input);
		fs.mkdirSync(ctx.dataDirectory, { recursive: true });
		// Keep an unreadable file instead of overwriting it, so it can be recovered by hand.
		if (current.broken) {
			try { fs.renameSync(prefsFile, path.join(ctx.dataDirectory, "prefs.unreadable-" + Date.now() + ".json")); } catch { /* best effort */ }
		}
		const temp = prefsFile + ".tmp";
		fs.writeFileSync(temp, JSON.stringify({ version: PREFS_VERSION, ...next }));
		fs.renameSync(temp, prefsFile);
		return next;
	});
	// Each session's rows are kept until that session changes, so a reload after a turn
	// re-reads only the session that changed instead of every saved session.
	const cache = new Map();
	// Side helper questions and some later writes leave the session's updatedAt and
	// message count as they were, so the app's own notices also drop its kept rows.
	const CHANGED = ["side-chats-changed", "turn-settled", "record-changed"];
	if (ctx.events && typeof ctx.events.on === "function") {
		ctx.events.on((event) => { if (event && CHANGED.includes(event.type)) cache.delete(event.chatId); });
	}
	let graphCache = null, graphStamp = "", graphAt = 0;
	ctx.handle("activity", () => {
		const sessions = [];
		const events = [];
		const waits = [];
		const seen = new Set();
		let stamp = "";
		for (const summary of ctx.learning.listSessions()) {
			if (!summary || typeof summary.id !== "string") continue;
			const version = String(summary.updatedAt || "") + "|" + String(summary.messageCount ?? "");
			stamp += summary.id + "@" + version + ";";
			seen.add(summary.id);
			let entry = cache.get(summary.id);
			if (!entry || entry.version !== version || !summary.updatedAt) {
				let record = null;
				try { record = ctx.learning.getSession(summary.id); } catch { record = null; }
				if (!record || !Array.isArray(record.messages)) { cache.delete(summary.id); continue; }
				const rows = sessionEvents(record, 0);
				entry = { version, rows, waits: replyWaits(record, rows, 0) };
				cache.set(summary.id, entry);
			}
			const index = sessions.length;
			for (const row of entry.rows) events.push([row[0], index, row[2], row[3], row[4]]);
			for (const wait of entry.waits) waits.push([wait[0], wait[1], index]);
			sessions.push({
				id: summary.id,
				title: summary.title || "Untitled session",
				kind: sessionType(summary.kind),
				count: entry.rows.length,
			});
		}
		for (const id of cache.keys()) if (!seen.has(id)) cache.delete(id);
		// The graph grows from sessions, so it is counted again when a session changed, or after a minute.
		if (graphCache === null || stamp !== graphStamp || Date.now() - graphAt > 60000) {
			let graph = null;
			try {
				const snapshot = ctx.learning.graph();
				graph = {
					propositions: Array.isArray(snapshot.propositions) ? snapshot.propositions.length : 0,
					chains: Array.isArray(snapshot.chains) ? snapshot.chains.length : 0,
				};
			} catch { graph = null; }
			graphCache = { graph }; graphStamp = stamp; graphAt = Date.now();
		}
		return { sessions, events, waits, graph: graphCache.graph };
	});
};
