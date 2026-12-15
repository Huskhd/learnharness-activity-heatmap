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
const COLORS = ["emerald", "blue", "violet", "amber", "rose"];
const FILTERS = ["all", "teach", "practice"];
const SHADES = ["actions", "time"];
// Daily goal in minutes of active time; 0 means no goal.
const GOALS = [0, 15, 30, 45, 60, 90, 120];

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

/** Activity rows for one saved session; each saved message counts once. */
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
	return events;
}
exports.classify = classify;
exports.sessionEvents = sessionEvents;

exports.activate = (ctx) => {
	// Display preferences live in this plugin's own data folder, so they
	// survive restarts (the app's local address changes on every launch).
	const prefsFile = path.join(ctx.dataDirectory, "prefs.json");
	const readPrefs = () => {
		let saved = {};
		try { saved = JSON.parse(fs.readFileSync(prefsFile, "utf8")); } catch { saved = {}; }
		if (!saved || typeof saved !== "object") saved = {};
		return {
			color: COLORS.includes(saved.color) ? saved.color : "emerald",
			filter: FILTERS.includes(saved.filter) ? saved.filter : "all",
			shade: SHADES.includes(saved.shade) ? saved.shade : "actions",
			goal: GOALS.includes(saved.goal) ? saved.goal : 0,
		};
	};
	ctx.handle("getPrefs", () => readPrefs());
	ctx.handle("setPrefs", (input) => {
		const next = readPrefs();
		if (input && typeof input === "object") {
			if (COLORS.includes(input.color)) next.color = input.color;
			if (FILTERS.includes(input.filter)) next.filter = input.filter;
			if (SHADES.includes(input.shade)) next.shade = input.shade;
			if (GOALS.includes(input.goal)) next.goal = input.goal;
		}
		fs.mkdirSync(ctx.dataDirectory, { recursive: true });
		const temp = prefsFile + ".tmp";
		fs.writeFileSync(temp, JSON.stringify(next));
		fs.renameSync(temp, prefsFile);
		return next;
	});
	ctx.handle("activity", () => {
		const sessions = [];
		const events = [];
		for (const summary of ctx.learning.listSessions()) {
			let record = null;
			try { record = ctx.learning.getSession(summary.id); } catch { record = null; }
			if (!record || !Array.isArray(record.messages)) continue;
			const index = sessions.length;
			const rows = sessionEvents(record, index);
			for (const row of rows) events.push(row);
			const count = rows.length;
			sessions.push({
				id: summary.id,
				title: summary.title || "Untitled session",
				kind: summary.kind === "practice" ? "practice" : "teach",
				count,
			});
		}
		let graph = null;
		try {
			const snapshot = ctx.learning.graph();
			graph = {
				propositions: Array.isArray(snapshot.propositions) ? snapshot.propositions.length : 0,
				chains: Array.isArray(snapshot.chains) ? snapshot.chains.length : 0,
			};
		} catch { graph = null; }
		return { sessions, events, graph };
	});
};
