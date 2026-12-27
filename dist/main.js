const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="4" height="4" rx="1" opacity=".35"/><rect x="6" y="1" width="4" height="4" rx="1"/><rect x="11" y="1" width="4" height="4" rx="1" opacity=".6"/><rect x="1" y="6" width="4" height="4" rx="1"/><rect x="6" y="6" width="4" height="4" rx="1" opacity=".6"/><rect x="11" y="6" width="4" height="4" rx="1" opacity=".35"/><rect x="1" y="11" width="4" height="4" rx="1" opacity=".6"/><rect x="6" y="11" width="4" height="4" rx="1" opacity=".35"/><rect x="11" y="11" width="4" height="4" rx="1"/></svg>';

const COLORS = [
	{ key: "emerald", label: "Emerald", value: "#10b981" },
	{ key: "teal", label: "Teal", value: "#14b8a6" },
	{ key: "blue", label: "Blue", value: "#3b82f6" },
	{ key: "indigo", label: "Indigo", value: "#6366f1" },
	{ key: "violet", label: "Violet", value: "#8b5cf6" },
	{ key: "pink", label: "Pink", value: "#ec4899" },
	{ key: "rose", label: "Rose", value: "#f43f5e" },
	{ key: "orange", label: "Orange", value: "#f97316" },
	{ key: "amber", label: "Amber", value: "#f59e0b" },
];
const FILTERS = [
	{ key: "all", label: "All" },
	{ key: "teach", label: "Teaching" },
	{ key: "practice", label: "Practice" },
	// Sessions of a kind added by another plugin.
	{ key: "other", label: "Other" },
];
const SHADES = [
	{ key: "actions", label: "Actions" },
	{ key: "time", label: "Time" },
	{ key: "goal", label: "Goal" },
];
/** Daily goal: any whole number of minutes from 0 (off) to GOAL_MAX. */
const GOAL_MAX = 720;
const isGoal = (value) => Number.isInteger(value) && value >= 0 && value <= GOAL_MAX;
/** How a day that met the goal is marked on the grid. */
const GOAL_MARKS = [
	{ key: "outline", label: "Outline", hint: "A light ring inside the square." },
	{ key: "fill", label: "Full colour", hint: "The square gets the darkest shade." },
	{ key: "dot", label: "Small dot", hint: "A small dot in the middle of the square." },
	{ key: "none", label: "No mark", hint: "Days look the same whether or not you met it." },
];
const SCALES = [
	{ key: "light", label: "Gentle", hint: "Squares fill up with less activity" },
	{ key: "standard", label: "Standard", hint: "" },
	{ key: "heavy", label: "Demanding", hint: "Squares need more activity to fill up" },
];
const WEEK_STARTS = [{ key: "monday", label: "Monday" }, { key: "sunday", label: "Sunday" }];
const SHAPES = [{ key: "rounded", label: "Rounded" }, { key: "square", label: "Square" }, { key: "circle", label: "Circle" }, { key: "polygons", label: "Polygons" }];
/** A small fixed random number generator, so a day's shape never changes. */
const seeded = (seed) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rockCache = new Map();
/** A rough, rock-like polygon for one day: 5 to 9 corners at uneven angles and distances, as clip-path points. */
const rockOf = (n) => {
	let points = rockCache.get(n);
	if (points) return points;
	const random = seeded(Math.imul(n, 2654435761) ^ 0x5bd1e995);
	const corners = 5 + Math.floor(random() * 5);
	const step = (Math.PI * 2) / corners;
	const turn = random() * Math.PI * 2;
	const list = [];
	for (let i = 0; i < corners; i++) {
		const angle = turn + step * (i + (random() - 0.5) * 0.7);
		const reach = 0.36 + random() * 0.14;
		const x = Math.min(100, Math.max(0, 50 + Math.cos(angle) * reach * 100));
		const y = Math.min(100, Math.max(0, 50 + Math.sin(angle) * reach * 100));
		list.push(x.toFixed(1) + "% " + y.toFixed(1) + "%");
	}
	points = list.join(", ");
	rockCache.set(n, points);
	return points;
};
const CLOCKS = [{ key: "24h", label: "24-hour (14:30)" }, { key: "12h", label: "12-hour (2:30 PM)" }];
/** Gradients across the grid. Presets may have more stops than your own (two to four). */
const GRADIENTS = [
	{ key: "off", label: "Off", stops: null },
	{ key: "chroma", label: "Chroma", stops: ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899"] },
	{ key: "sunset", label: "Sunset", stops: ["#f59e0b", "#f43f5e", "#8b5cf6"] },
	{ key: "ocean", label: "Ocean", stops: ["#22d3ee", "#3b82f6", "#6366f1"] },
	{ key: "aurora", label: "Aurora", stops: ["#10b981", "#06b6d4", "#8b5cf6"] },
	{ key: "ember", label: "Ember", stops: ["#facc15", "#f97316", "#dc2626"] },
	{ key: "custom", label: "Your own", stops: null },
];
const DIRECTIONS = [
	{ key: "months", label: "Left to right", hint: "January to December.", legend: "Jan to Dec" },
	{ key: "weekdays", label: "Top to bottom", hint: "Changes with the day of the week.", legend: "top to bottom" },
	{ key: "diagonal", label: "Diagonal", hint: "From the top left corner to the bottom right.", legend: "corner to corner" },
	{ key: "centre", label: "From the centre", hint: "The middle of the year outwards.", legend: "centre out" },
];
const STOPS_MAX = 4;
const isStops = (value) => Array.isArray(value) && value.length >= 2 && value.length <= STOPS_MAX && value.every((c) => typeof c === "string" && HEX.test(c));
const SIZES = [{ key: "small", label: "Small" }, { key: "medium", label: "Medium" }, { key: "large", label: "Large" }];

/** Parts of the view the learner can show or hide, grouped as on the settings page. */
const ITEMS = [
	{ id: "section.controls", group: "Sections", label: "Toolbar buttons", hint: "The Shade by and colour buttons above the heatmap.", on: true },
	{ id: "section.tiles", group: "Sections", label: "Stat tiles", hint: "The row of numbers at the top.", on: true },
	{ id: "section.legend", group: "Sections", label: "Legend", hint: "What each shade means, under the heatmap.", on: true },
	{ id: "section.about", group: "Sections", label: "About you", hint: "Facts about how you study. Each one appears once you have the data for it.", on: true },
	{ id: "section.weekday", group: "Sections", label: "By weekday chart", hint: "Which days of the week you study most.", on: true },
	{ id: "section.hour", group: "Sections", label: "By hour chart", hint: "Which hours of the day you study most.", on: true },
	{ id: "section.footnote", group: "Sections", label: "Explanation", hint: "The short note at the bottom of the page.", on: true },
	{ id: "tile.current", group: "Stat tiles", label: "Current streak", hint: "Days in a row you've studied, up to today.", on: true },
	{ id: "tile.longest", group: "Stat tiles", label: "Longest streak", hint: "Your best run of days in a row.", on: true },
	{ id: "tile.activeDays", group: "Stat tiles", label: "Active days", hint: "Days you studied in the year shown.", on: true },
	{ id: "tile.actions", group: "Stat tiles", label: "Actions", hint: "Everything you did in the year shown.", on: true },
	{ id: "tile.activeTime", group: "Stat tiles", label: "Active time", hint: "Time spent studying in the year shown.", on: false },
	{ id: "tile.goal", group: "Stat tiles", label: "Today's goal", hint: "Today's progress. Shows when a goal is set.", on: true },
	{ id: "tile.best", group: "Stat tiles", label: "Best day", hint: "Your busiest day in the year shown.", on: true },
	{ id: "hover.actions", group: "Hover card", label: "Actions", hint: "How many things you did that day.", on: true },
	{ id: "hover.time", group: "Hover card", label: "Active time", hint: "How long you studied that day.", on: true },
	{ id: "hover.breakdown", group: "Hover card", label: "Breakdown", hint: "For example 4 messages · 2 answers.", on: false },
	{ id: "hover.span", group: "Hover card", label: "First and last action", hint: "The time of your first and last action that day.", on: false },
	{ id: "hover.sessions", group: "Hover card", label: "Sessions", hint: "How many sessions you used that day.", on: false },
	{ id: "hover.goal", group: "Hover card", label: "Goal progress", hint: "Minutes towards your goal. Shows when a goal is set.", on: true },
	{ id: "fact.activeTime", group: "About you", label: "Active time", hint: "Total time studied. Shows after your first minute.", on: true },
	{ id: "fact.week", group: "About you", label: "This week", hint: "This week compared with last week.", on: true },
	{ id: "fact.answers", group: "About you", label: "Questions answered", hint: "Questions from the teacher you answered, with your next milestone.", on: true },
	{ id: "fact.words", group: "About you", label: "Words written", hint: "Roughly how much you've written in messages, answers and practice.", on: true },
	{ id: "fact.longest", group: "About you", label: "Longest answer", hint: "Your longest written answer to a question. Shows once one is 20 words or more.", on: true },
	{ id: "fact.graph", group: "About you", label: "Knowledge graph", hint: "How many ideas are in your graph, across all sessions.", on: true },
	{ id: "fact.rhythm", group: "About you", label: "Your rhythm", hint: "When you tend to study. Shows after 10 actions.", on: true },
	{ id: "fact.recent", group: "About you", label: "Last 30 days", hint: "How many of the last 30 days you studied.", on: true },
	{ id: "fact.record", group: "About you", label: "Streak record", hint: "How close you are to your best streak. Shows while you're on a streak.", on: true },
	{ id: "fact.checks", group: "About you", label: "Multiple-choice checks", hint: "Your score on multiple-choice questions. Shows after 3 answers.", on: true },
	{ id: "fact.gaps", group: "About you", label: "Honest gaps", hint: "Multiple-choice only. How often you picked \u201cI don't know\u201d. Shows once you have.", on: true },
];
const DEFAULT_SHOW = Object.fromEntries(ITEMS.map((item) => [item.id, item.on]));
const HEX = /^#[0-9a-f]{6}$/i;
const DEFAULT_PREFS = { color: "emerald", customColor: "#10b981", filter: "all", shade: "actions", goal: 0, goalMark: "outline",
	scale: "standard", weekStart: "monday", cellShape: "rounded", cellSize: "medium", clock: "24h",
	gradient: "off", gradientStops: ["#10b981", "#3b82f6"], gradientDirection: "months", show: {} };
const keysOf = (list) => list.map((x) => x.key);
/** Option lists, in the same shape the backend exports, so a test can check they match. */
const PREF_OPTIONS = {
	COLORS: [...keysOf(COLORS), "custom"], FILTERS: keysOf(FILTERS), SHADES: keysOf(SHADES), GOAL_MAX, GOAL_MARKS: keysOf(GOAL_MARKS),
	SCALES: keysOf(SCALES), WEEK_STARTS: keysOf(WEEK_STARTS), SHAPES: keysOf(SHAPES), SIZES: keysOf(SIZES),
	CLOCKS: keysOf(CLOCKS), GRADIENTS: keysOf(GRADIENTS), DIRECTIONS: keysOf(DIRECTIONS), SHOW_IDS: ITEMS.map((item) => item.id),
};

/** Copies the valid fields of `input` over `base`, as the backend does. */
function mergePrefs(base, input) {
	const next = { ...base, show: { ...base.show } };
	if (Array.isArray(base.gradientStops)) next.gradientStops = [...base.gradientStops];
	if (!input || typeof input !== "object") return next;
	// The Polygons shape was first called "random".
	if (input.cellShape === "random") input = { ...input, cellShape: "polygons" };
	const pick = (field, list) => { if (list.includes(input[field])) next[field] = input[field]; };
	pick("color", PREF_OPTIONS.COLORS); pick("filter", PREF_OPTIONS.FILTERS); pick("shade", PREF_OPTIONS.SHADES);
	if (isGoal(input.goal)) next.goal = input.goal;
	pick("goalMark", PREF_OPTIONS.GOAL_MARKS); pick("scale", PREF_OPTIONS.SCALES); pick("weekStart", PREF_OPTIONS.WEEK_STARTS);
	pick("cellShape", PREF_OPTIONS.SHAPES); pick("cellSize", PREF_OPTIONS.SIZES); pick("clock", PREF_OPTIONS.CLOCKS);
	pick("gradient", PREF_OPTIONS.GRADIENTS); pick("gradientDirection", PREF_OPTIONS.DIRECTIONS);
	if (isStops(input.gradientStops)) next.gradientStops = input.gradientStops.map((c) => c.toLowerCase());
	if (typeof input.customColor === "string" && HEX.test(input.customColor)) next.customColor = input.customColor.toLowerCase();
	if (input.show && typeof input.show === "object" && !Array.isArray(input.show)) {
		for (const id of PREF_OPTIONS.SHOW_IDS) if (typeof input.show[id] === "boolean") next.show[id] = input.show[id];
	}
	return next;
}
const normalizePrefs = (saved) => mergePrefs(DEFAULT_PREFS, saved);
const UNSET = {};
/** Whether `value` is a valid choice for a top-level preference field. */
const accepts = (field, value) => field !== "show" && mergePrefs({ ...DEFAULT_PREFS, [field]: UNSET }, { [field]: value })[field] !== UNSET;
const isShown = (prefs, id) => (prefs.show && typeof prefs.show[id] === "boolean" ? prefs.show[id] : DEFAULT_SHOW[id] !== false);
const accentOf = (prefs) => (prefs.color === "custom" ? prefs.customColor : (COLORS.find((c) => c.key === prefs.color) || COLORS[0]).value);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TYPE_NAMES = [["message", "messages"], ["answer", "answers"], ["practice submission", "practice submissions"]];
const DAY_MS = 86400000;

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (date) => date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
const dateOfKey = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
const dayNumber = (key) => { const [y, m, d] = key.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY_MS); };
const mondayIndex = (date) => (date.getDay() + 6) % 7;
/** Position of a date in its week: 0 is the first day, Monday or Sunday. */
const weekIndex = (date, weekStart = "monday") => (weekStart === "sunday" ? date.getDay() : mondayIndex(date));
/** Weekday names in display order. */
const weekdayOrder = (weekStart = "monday") => (weekStart === "sunday" ? [WEEKDAYS[6], ...WEEKDAYS.slice(0, 6)] : WEEKDAYS);
const plural = (n, [one, many]) => n + " " + (n === 1 ? one : many);
const longDate = (date) => date.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

const MILESTONES = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const FOCUS_GAP_MS = 15 * 60 * 1000;
const RHYTHM_MIN_ACTIONS = 10;
/** Fixed action-count thresholds for shades 1 to 4, so colours mean the same in every year and filter. */
const ACTION_SCALES = { light: [1, 3, 6, 11], standard: [1, 6, 16, 31], heavy: [1, 11, 31, 61] };
const ACTION_LEVELS = ACTION_SCALES.standard;
const levelOf = (value, thresholds) => thresholds.reduce((level, min) => (value >= min ? level + 1 : level), 0);
/** Active-minute thresholds for shades 1 to 4 when shading by time. Any activity is at least shade 1. */
const TIME_SCALES = { light: [0, 10, 20, 40], standard: [0, 15, 45, 90], heavy: [0, 30, 90, 180] };
const TIME_LEVELS = TIME_SCALES.standard;
/** Legend text for time shades: "under 15 min", "15–44 min", "45–89 min", "90+ min". */
const timeRanges = (thresholds) => ["under " + thresholds[1] + " min", ...levelRanges(thresholds.slice(1), " min")];
/** Shading by goal: under a third of the goal, a third to two thirds, more than two thirds, goal met. */
const GOAL_STEPS = [1 / 3, 2 / 3, 1];
const goalLevel = (day, goal) => (!day || !day.total ? 0 : 1 + levelOf(day.activeMs / (goal * 60000), GOAL_STEPS));
/** Shade of one day: by action count, by estimated active minutes, or by progress
 * towards the daily goal (time when no goal is set). */
const dayLevel = (day, shade, scale = "standard", goal = 0) => (!day ? 0 : shade === "goal" && goal
	? goalLevel(day, goal)
	: shade === "time" || shade === "goal"
		? levelOf(day.activeMs / 60000, TIME_SCALES[scale] || TIME_LEVELS)
		: levelOf(day.total, ACTION_SCALES[scale] || ACTION_LEVELS));
const goalMet = (day, goal) => Boolean(goal && day && day.activeMs >= goal * 60000);
/** Shading by goal falls back to time while no goal is set. */
const GOAL_RANGES = ["under ⅓", "⅓ to ⅔", "over ⅔", "goal met"];
const effectiveShade = (prefs) => (prefs.shade === "goal" && !prefs.goal ? "time" : prefs.shade);
/** "45 min", "1 h", "1 h 30 min". */
const goalText = (goal) => (goal < 60 ? goal + " min" : Math.floor(goal / 60) + " h" + (goal % 60 ? " " + (goal % 60) + " min" : ""));
const minutes = (ms) => Math.floor(ms / 60000);
/** Legend text for each shade: "1–5", "6–15", "16–30", "31+". */
const levelRanges = (thresholds, unit = "") => thresholds.map((min, i) =>
	i + 1 < thresholds.length ? min + "–" + (thresholds[i + 1] - 1) + unit : min + "+" + unit);
const number = (n) => n.toLocaleString("en-US");
const duration = (ms) => {
	const minutes = Math.round(ms / 60000);
	if (minutes < 60) return minutes + " min";
	return Math.floor(minutes / 60) + "h " + pad(minutes % 60) + "m";
};
const shortDate = (date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
/** A time of day, "14:05" or "2:05 PM". */
const clock = (ms, format = "24h") => {
	const d = new Date(ms);
	if (format !== "12h") return pad(d.getHours()) + ":" + pad(d.getMinutes());
	return (d.getHours() % 12 || 12) + ":" + pad(d.getMinutes()) + (d.getHours() < 12 ? " AM" : " PM");
};
/** An hour on its own: "14:00" or "2 PM". */
const hourText = (hour, format = "24h") => (format === "12h" ? (hour % 12 || 12) + (hour < 12 ? " AM" : " PM") : pad(hour) + ":00");
/** One hour as a range: "14:00–14:59" or "2:00–2:59 PM". */
const hourRange = (hour, format = "24h") => (format === "12h"
	? (hour % 12 || 12) + ":00–" + (hour % 12 || 12) + ":59 " + (hour < 12 ? "AM" : "PM")
	: pad(hour) + ":00–" + pad(hour) + ":59");
/** Short labels under the hour chart, every six hours. */
const hourAxis = (hour, format = "24h") => (hour % 6 ? "" : format === "12h" ? (hour % 12 || 12) + (hour < 12 ? "a" : "p") : pad(hour));

// Colour maths for gradients: blends in OKLab so the middle of a blend stays bright.
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function hexToLab(hex) {
	const n = parseInt(hex.slice(1), 16);
	const r = toLinear((n >> 16 & 255) / 255), g = toLinear((n >> 8 & 255) / 255), b = toLinear((n & 255) / 255);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function labToHex([L, A, B]) {
	const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
	const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
	return "#" + rgb.map((c) => Math.round(Math.min(1, Math.max(0, fromLinear(c))) * 255).toString(16).padStart(2, "0")).join("");
}
/** The colour stops of the chosen gradient, or null when gradients are off. */
const gradientStopsOf = (prefs) => (prefs.gradient === "custom" ? prefs.gradientStops
	: ((GRADIENTS.find((g) => g.key === prefs.gradient) || GRADIENTS[0]).stops));
/** A function from 0..1 to a colour along the stops. */
function blender(stops) {
	const labs = stops.map(hexToLab);
	return (t) => {
		const x = Math.min(1, Math.max(0, t)) * (labs.length - 1);
		const i = Math.min(labs.length - 2, Math.floor(x)), f = x - i;
		return labToHex(labs[i].map((v, k) => v + (labs[i + 1][k] - v) * f));
	};
}
/** Where a square sits along the gradient (0 to 1) for each direction. */
function gradientPosition(direction, { dayOfYear, yearDays, row, column, columns }) {
	const across = columns > 1 ? column / (columns - 1) : 0, down = row / 6;
	if (direction === "weekdays") return down;
	if (direction === "diagonal") return (across + down) / 2;
	if (direction === "centre") return Math.min(1, Math.hypot(across * 2 - 1, down * 2 - 1) / Math.SQRT2);
	return yearDays > 1 ? dayOfYear / (yearDays - 1) : 0;
}
const activeText = (ms) => (ms >= 60000 ? "≈ " + duration(ms) + " active" : "under a minute active");

/**
 * Estimated active time. Within one session, the gap between two actions
 * counts when it is 15 minutes or less; longer gaps count as breaks. The wait
 * for the teacher's reply after an action counts too (`waits`). Spans
 * from sessions open at the same time are merged so they are not counted
 * twice. Returns sorted, non-overlapping [start, end] spans in ms.
 */
function activeSpans(events, waits = []) {
	const bySession = new Map();
	for (const event of events) {
		let times = bySession.get(event[1]);
		if (!times) { times = []; bySession.set(event[1], times); }
		times.push(event[0]);
	}
	const spans = [];
	for (const times of bySession.values()) {
		times.sort((a, b) => a - b);
		for (let i = 1; i < times.length; i++) {
			const gap = times[i] - times[i - 1];
			if (gap > 0 && gap <= FOCUS_GAP_MS) spans.push([times[i - 1], times[i]]);
		}
	}
	// Waiting for the teacher's reply after an action (worked out by the backend).
	for (const wait of waits) if (wait[1] > wait[0]) spans.push([wait[0], wait[1]]);
	spans.sort((a, b) => a[0] - b[0]);
	const merged = [];
	for (const [start, end] of spans) {
		const last = merged[merged.length - 1];
		if (last && start <= last[1]) last[1] = Math.max(last[1], end);
		else merged.push([start, end]);
	}
	return merged;
}

/** Adds each span to the local days it covers, splitting at midnight. */
function addActiveTime(spans, days) {
	for (const span of spans) {
		let start = span[0];
		while (start < span[1]) {
			const date = new Date(start);
			const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
			const stop = Math.min(span[1], midnight);
			const day = days.get(keyOf(date));
			if (day) day.activeMs += stop - start;
			start = stop;
		}
	}
}

/** Facts about the learner, recomputed from the event rows on every refresh. */
function computeFacts(events, days, streak, graph, weekStart = "monday", waits = [], format = "24h") {
	const facts = [];
	if (!events.length) return facts;
	const sorted = events.slice().sort((a, b) => a[0] - b[0]);
	const now = new Date();
	const weekFrom = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekIndex(now, weekStart)).getTime();
	const lastWeekFrom = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekIndex(now, weekStart) - 7).getTime();

	// Active time: the same estimate the heatmap shows per day.
	let focus = 0, focusWeek = 0;
	for (const [start, end] of activeSpans(sorted, waits)) {
		focus += end - start;
		if (end > weekFrom) focusWeek += end - Math.max(start, weekFrom);
	}
	if (focus >= 60000) facts.push({ id: "activeTime", label: "Active time", value: "≈ " + duration(focus),
		detail: focusWeek >= 60000 && focusWeek < focus ? duration(focusWeek) + " of it this week" : "Time between actions and waiting for replies, not counting breaks over 15 minutes" });

	// This week against last week.
	let thisWeek = 0, lastWeek = 0;
	for (const [at] of sorted) { if (at >= weekFrom) thisWeek++; else if (at >= lastWeekFrom) lastWeek++; }
	let weekDetail;
	if (lastWeek === 0) weekDetail = sorted[0][0] >= weekFrom ? "Your first tracked week: this is the baseline to beat" : "Nothing last week, so every action is a comeback";
	else if (thisWeek > lastWeek) weekDetail = "Up " + number(thisWeek - lastWeek) + " on last week's " + number(lastWeek);
	else if (thisWeek === lastWeek) weekDetail = "Level with last week. One more puts you ahead";
	else weekDetail = number(lastWeek - thisWeek + 1) + " more to beat last week's " + number(lastWeek);
	facts.push({ id: "week", label: "This week", value: plural(thisWeek, ["action", "actions"]), detail: weekDetail,
		progress: lastWeek ? Math.min(1, thisWeek / lastWeek) : undefined });

	// Answers and the next milestone.
	const answers = sorted.filter((e) => e[2] === 1).length;
	if (answers) {
		const next = MILESTONES.find((m) => m > answers);
		const previous = [...MILESTONES].reverse().find((m) => m <= answers) || 0;
		facts.push({ id: "answers", label: "Questions answered", value: number(answers),
			detail: next ? number(next - answers) + " more to reach " + number(next) : "Past every milestone on the list",
			progress: next ? (answers - previous) / (next - previous) : 1 });
	}

	// Words typed or dictated in messages, answers and practice (a rough count).
	const written = sorted.reduce((sum, e) => sum + (e[3] || 0), 0);
	if (written) {
		const pages = written / 300;
		facts.push({ id: "words", label: "Words written", value: "≈ " + number(written),
			detail: pages >= 1 ? "About " + (pages >= 10 ? Math.round(pages) : pages.toFixed(1)) + " pages across messages, answers and practice" : "Typed or dictated in messages, answers and practice" });
		// The first of equally long answers wins.
		const longest = sorted.reduce((top, e) => (e[2] === 1 && (e[3] || 0) > (top ? top[3] || 0 : 0) ? e : top), null);
		if (longest && (longest[3] || 0) >= 20) facts.push({ id: "longest", label: "Longest answer", value: number(longest[3]) + " words",
			detail: "Answered on " + shortDate(new Date(longest[0])) });
	}

	// Knowledge graph size.
	// Knowledge graph size: one graph for the whole app, so not filtered.
	if (graph && graph.propositions) facts.push({ id: "graph", label: "Knowledge graph · all sessions", value: plural(graph.propositions, ["idea", "ideas"]),
		detail: graph.chains ? plural(graph.chains, ["reasoning chain connects", "reasoning chains connect"]) + " them" : "Not affected by the session filter" });

	// Rhythm: when the learner tends to study.
	// Only shown once there is enough history for a pattern to mean something.
	if (sorted.length >= RHYTHM_MIN_ACTIONS) {
		const hours = new Array(24).fill(0), weekdays = new Array(7).fill(0);
		for (const [at] of sorted) { const d = new Date(at); hours[d.getHours()]++; weekdays[mondayIndex(d)]++; }
		const peakHour = hours.indexOf(Math.max(...hours));
		const peakDay = weekdays.indexOf(Math.max(...weekdays));
		const persona = peakHour >= 5 && peakHour < 9 ? "Early bird" : peakHour < 12 && peakHour >= 9 ? "Morning learner"
			: peakHour >= 12 && peakHour < 17 ? "Afternoon learner" : peakHour >= 17 && peakHour < 21 ? "Evening learner" : "Night owl";
		const fullDays = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];
		facts.push({ id: "rhythm", label: "Your rhythm", value: persona, detail: "Most active around " + hourText(peakHour, format) + ", and on " + fullDays[peakDay] });
	}

	// Consistency over the last 30 days.
	const today = dayNumber(keyOf(now));
	let recent = 0;
	for (const key of days.keys()) { const n = dayNumber(key); if (n > today - 30 && n <= today) recent++; }
	const first = new Date(sorted[0][0]);
	const since = today - dayNumber(keyOf(first));
	facts.push({ id: "recent", label: "Last 30 days", value: recent + " of 30 active",
		detail: since === 0 ? "You started today" : "Learning here for " + plural(since + 1, ["day", "days"]) + ", since " + shortDate(first),
		progress: recent / 30 });

	// Streak record.
	if (streak.current > 0) facts.push({ id: "record", label: "Streak record",
		value: streak.current >= streak.longest ? "Personal best" : plural(streak.longest - streak.current + 1, ["day", "days"]) + " to go",
		detail: streak.current >= streak.longest ? "This " + streak.current + "-day streak is your longest so far" : "Keep going to beat your record of " + plural(streak.longest, ["day", "days"]) });

	// Honest signals.
	const graded = sorted.filter((e) => e[4] === 1 || e[4] === 2).length;
	const correct = sorted.filter((e) => e[4] === 1).length;
	if (graded >= 3) facts.push({ id: "checks", label: "Multiple-choice checks", value: Math.round((correct / graded) * 100) + "% correct",
		detail: "Across " + plural(graded, ["check", "checks"]), progress: correct / graded });
	const unknown = sorted.filter((e) => e[4] === 3).length;
	if (unknown) facts.push({ id: "gaps", label: "Honest gaps", value: unknown + "× “I don’t know”",
		detail: "Each one shows the teacher exactly where to start" });
	return facts;
}

// Preferences: prefs.json in the plugin's data folder is the saved copy, and
// it survives plugin updates. localStorage only gives the first paint, since
// the app's local address (and so its storage) can change between launches.
const CACHE_KEY = "activity-heatmap:prefs";
function cachedPrefs() {
	let saved = null;
	try { saved = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch { saved = null; }
	if (saved && typeof saved === "object") return normalizePrefs(saved);
	// Version 1.2 and earlier cached each choice under its own key.
	const legacy = {};
	try {
		for (const field of ["color", "filter", "shade", "goal"]) {
			const value = localStorage.getItem("activity-heatmap:" + field);
			if (value !== null) legacy[field] = field === "goal" ? Number(value) : value;
		}
	} catch { /* no storage */ }
	return normalizePrefs(legacy);
}

/** Field names a patch touches: "color", or "show.tile.best" for one show toggle. */
const fieldsOf = (patch) => Object.keys(patch).flatMap((key) => (key === "show" ? Object.keys(patch.show || {}).map((id) => "show." + id) : [key]));

/**
 * One preference store per activation, shared by every open heatmap and the
 * settings page, so a change in one shows in the others at once. Saves go to
 * the backend one at a time and send only what changed.
 */
function createPrefStore(ctx) {
	let prefs = cachedPrefs();
	let failed = null; // fields of saves that failed and have not been retried
	const listeners = new Set();
	// A colour while it is being dragged: shown at most once a frame, never saved.
	const drafters = new Set();
	let draftPatch = null, draftFrame = 0;
	const nextFrame = (fn) => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : setTimeout(fn, 16));
	const touched = new Set(); // fields changed here; a late first read must not undo them
	const notify = () => { for (const listener of [...listeners]) listener(prefs, failed); };
	const cache = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(prefs)); } catch { /* first paint only */ } };
	let queue = Promise.resolve();
	const send = (input, fields) => {
		const job = queue.then(() => ctx.call("setPrefs", input));
		const result = job.then(() => {
			if (failed) { for (const field of fields) failed.delete(field); if (!failed.size) failed = null; notify(); }
			return true;
		}, () => {
			if (!failed) failed = new Set();
			for (const field of fields) failed.add(field);
			notify();
			return false;
		});
		queue = result;
		return result;
	};
	let ready = null;
	const store = {
		get: () => prefs,
		subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
		/** Listens for choices that are shown but not saved yet. */
		onDraft(listener) { drafters.add(listener); return () => drafters.delete(listener); },
		/** Shows a choice while it is being made, at most once a frame, without saving it. */
		draft(patch) {
			draftPatch = patch;
			if (draftFrame) return;
			draftFrame = nextFrame(() => {
				draftFrame = 0;
				if (!draftPatch) return;
				const shown = mergePrefs(prefs, draftPatch);
				for (const listener of [...drafters]) listener(shown);
			});
		},
		/** Applies a patch now and saves it. Resolves true once saved, false if the save failed. */
		set(patch) {
			draftPatch = null;
			const next = mergePrefs(prefs, patch);
			const fields = fieldsOf(patch).filter((field) => (field.startsWith("show.")
				? DEFAULT_SHOW[field.slice(5)] !== undefined && typeof patch.show[field.slice(5)] === "boolean"
				: field in DEFAULT_PREFS && accepts(field, patch[field])));
			if (!fields.length) return Promise.resolve(false);
			const input = {};
			for (const field of fields) {
				if (field.startsWith("show.")) { input.show = input.show || {}; input.show[field.slice(5)] = next.show[field.slice(5)]; }
				else input[field] = next[field];
			}
			for (const field of fields) touched.add(field);
			prefs = next; cache(); notify();
			return send(input, fields);
		},
		/** Saves again the current value of every field whose save failed. */
		retry() {
			if (!failed) return Promise.resolve(true);
			const patch = {};
			for (const field of failed) {
				if (field.startsWith("show.")) { patch.show = patch.show || {}; patch.show[field.slice(5)] = isShown(prefs, field.slice(5)); }
				else patch[field] = prefs[field];
			}
			return store.set(patch);
		},
		/** Back to the defaults, here and in the saved file. */
		reset() {
			prefs = normalizePrefs({});
			for (const field of [...Object.keys(DEFAULT_PREFS).filter((k) => k !== "show"), ...ITEMS.map((item) => "show." + item.id)]) touched.add(field);
			failed = null; cache(); notify();
			return send({ reset: true }, []);
		},
		/** Reads the saved copy once. Never rejects. */
		load() {
			if (ready) return ready;
			ready = Promise.resolve().then(() => ctx.call("getPrefs", {})).then((saved) => {
				if (!saved || typeof saved !== "object") return;
				const next = normalizePrefs(saved);
				for (const field of touched) {
					if (field.startsWith("show.")) {
						const id = field.slice(5);
						if (typeof prefs.show[id] === "boolean") next.show[id] = prefs.show[id]; else delete next.show[id];
					} else next[field] = prefs[field];
				}
				prefs = next; cache(); notify();
			}).catch(() => { /* keep what we have */ });
			return ready;
		},
	};
	return store;
}

function el(tag, className, text, parent) {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text !== undefined && text !== null) node.textContent = text;
	if (parent) parent.append(node);
	return node;
}

/** Bucket the events of the chosen session type by local day. */
function aggregateDays(data, filter) {
	const days = new Map();
	const filtered = [];
	for (const event of data.events) {
		const [at, sessionIndex, type] = event;
		const session = data.sessions[sessionIndex];
		if (!session || (filter !== "all" && session.kind !== filter)) continue;
		filtered.push(event);
		const date = new Date(at);
		const key = keyOf(date);
		let day = days.get(key);
		if (!day) { day = { total: 0, types: [0, 0, 0], sessions: new Map(), hours: new Array(24).fill(0), activeMs: 0, first: at, last: at }; days.set(key, day); }
		day.total++; day.types[type]++; day.hours[date.getHours()]++;
		day.sessions.set(sessionIndex, (day.sessions.get(sessionIndex) || 0) + 1);
		if (at < day.first) day.first = at;
		if (at > day.last) day.last = at;
	}
	const waits = (data.waits || []).filter((wait) => {
		const session = data.sessions[wait[2]];
		return session && (filter === "all" || session.kind === filter);
	});
	addActiveTime(activeSpans(filtered, waits), days);
	return { days, filtered, waits };
}

/** Current and longest runs of consecutive active days. Today not done yet keeps yesterday's run alive. */
function streaksOf(days, today) {
	const numbers = [...days.keys()].map(dayNumber).sort((a, b) => a - b);
	const active = new Set(numbers);
	let longest = 0, run = 0, previous = null;
	for (const n of numbers) {
		run = previous !== null && n === previous + 1 ? run + 1 : 1;
		if (run > longest) longest = run;
		previous = n;
	}
	const doneToday = active.has(today);
	let cursor = doneToday ? today : today - 1, current = 0;
	while (active.has(cursor)) { current++; cursor--; }
	return { current, longest, doneToday };
}

const addDays = (key, n) => { const d = dateOfKey(key); return keyOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };

function mountHeatmap(ctx, container, signal, store, openCustomize) {
	let alive = !signal.aborted;
	let data = null;
	let loadError = null;
	let year = new Date().getFullYear();
	let prefs = store.get();
	let selected = null;
	let focusKey = null;
	let renderedDay = keyOf(new Date());

	const root = el("div", "lh-heatmap", undefined, container);
	const applyLook = () => {
		root.style.setProperty("--hm-accent", accentOf(prefs));
		for (const shape of SHAPES) root.classList.toggle("hm-shape-" + shape.key, prefs.cellShape === shape.key);
		root.classList.toggle("hm-gradient-on", Boolean(gradientStopsOf(prefs)));
		for (const size of SIZES) root.classList.toggle("hm-size-" + size.key, prefs.cellSize === size.key);
		// Shading by goal already gives met days the darkest shade, so no extra mark.
		const mark = effectiveShade(prefs) === "goal" ? "none" : prefs.goalMark;
		for (const option of GOAL_MARKS) root.classList.toggle("hm-mark-" + option.key, mark === option.key);
	};
	applyLook();

	const toolbar = el("div", "hm-toolbar", undefined, root);
	const nav = el("div", "hm-nav", undefined, toolbar);
	const prev = el("button", "hm-btn hm-icon-btn", "‹", nav); prev.type = "button"; prev.setAttribute("aria-label", "Previous year");
	const yearLabel = el("div", "hm-year", String(year), nav);
	const next = el("button", "hm-btn hm-icon-btn", "›", nav); next.type = "button"; next.setAttribute("aria-label", "Next year");
	const todayBtn = el("button", "hm-btn", "Today", nav); todayBtn.type = "button";

	const segments = el("div", "hm-segments", undefined, toolbar);
	segments.setAttribute("role", "group"); segments.setAttribute("aria-label", "Session type");
	const segmentButtons = FILTERS.map((f) => {
		const b = el("button", "hm-segment", f.label, segments); b.type = "button";
		b.addEventListener("click", () => setFilter(f.key));
		return [f.key, b];
	});

	// Quick controls; the same choices, and the daily goal, are on the settings page.
	const quick = el("div", "hm-quick", undefined, toolbar);
	const shadeGroup = el("div", "hm-segments", undefined, quick);
	shadeGroup.setAttribute("role", "group"); shadeGroup.setAttribute("aria-label", "Shade days by");
	el("span", "hm-segment-label", "Shade by", shadeGroup);
	const shadeButtons = SHADES.map((x) => {
		const b = el("button", "hm-segment", x.label, shadeGroup); b.type = "button";
		b.addEventListener("click", () => change({ shade: x.key }));
		return [x.key, b];
	});

	const swatches = el("div", "hm-swatches", undefined, quick);
	swatches.setAttribute("role", "group"); swatches.setAttribute("aria-label", "Heatmap colour");
	const swatchButtons = COLORS.map((c) => {
		const b = el("button", "hm-swatch", undefined, swatches); b.type = "button";
		b.style.background = c.value; b.title = c.label; b.setAttribute("aria-label", c.label + " colour");
		b.addEventListener("click", () => change({ color: c.key }));
		return [c.key, b];
	});
	// Shown only while a custom colour is chosen, so the choice is visible here too.
	const customSwatch = el("button", "hm-swatch", undefined, swatches); customSwatch.type = "button";
	customSwatch.setAttribute("aria-label", "Custom colour"); customSwatch.title = "Custom colour";
	customSwatch.addEventListener("click", () => change({ color: "custom" }));

	const customizeBtn = el("button", "hm-btn hm-customize", "Customize", toolbar); customizeBtn.type = "button";
	customizeBtn.setAttribute("aria-haspopup", "true");

	const prefNote = el("p", "hm-note", undefined, root); prefNote.hidden = true;
	prefNote.setAttribute("role", "status");
	const panel = el("section", "hm-card hm-panel", undefined, root); panel.hidden = true;
	panel.setAttribute("aria-label", "Customize the heatmap");
	let panelController = null;
	const status = el("div", "hm-status", undefined, root);
	status.setAttribute("role", "status");
	const body = el("div", "hm-body", undefined, root);
	const tooltip = el("div", "hm-tooltip", undefined, root); tooltip.hidden = true;
	tooltip.setAttribute("aria-hidden", "true");

	prev.addEventListener("click", () => { year--; selected = null; render(); });
	next.addEventListener("click", () => { year++; selected = null; render(); });
	todayBtn.addEventListener("click", () => { year = new Date().getFullYear(); selected = keyOf(new Date()); focusKey = selected; render(); });
	customizeBtn.addEventListener("click", () => {
		// The app's own settings page when it has one; otherwise a panel here.
		if (openCustomize && openCustomize()) return;
		if (panelController) { closePanel(); return; }
		panel.hidden = false; customizeBtn.setAttribute("aria-expanded", "true");
		panelController = new AbortController();
		const head = el("div", "hm-panel-head", undefined, panel);
		el("h3", "hm-card-title", "Customize", head);
		const close = el("button", "hm-link", "Done", head); close.type = "button";
		close.addEventListener("click", closePanel);
		mountSettingsPage(ctx, store, el("div", undefined, undefined, panel), panelController.signal);
	});
	function closePanel() {
		if (panelController) panelController.abort();
		panelController = null; panel.replaceChildren(); panel.hidden = true;
		customizeBtn.setAttribute("aria-expanded", "false");
	}

	const change = (patch) => { store.set(patch); };
	function setFilter(key) { selected = null; change({ filter: key }); }

	function syncControls() {
		yearLabel.textContent = String(year);
		next.disabled = year >= new Date().getFullYear();
		quick.hidden = !isShown(prefs, "section.controls");
		for (const [key, b] of segmentButtons) {
			b.setAttribute("aria-pressed", String(key === prefs.filter));
			// Most learners have no sessions from other plugins, so Other appears only when it is useful.
			if (key === "other") b.hidden = prefs.filter !== "other" && !(data && data.sessions.some((session) => session.kind === "other"));
		}
		for (const [key, b] of swatchButtons) b.setAttribute("aria-pressed", String(key === prefs.color));
		customSwatch.hidden = prefs.color !== "custom";
		customSwatch.style.background = prefs.customColor;
		customSwatch.setAttribute("aria-pressed", String(prefs.color === "custom"));
		const shade = effectiveShade(prefs);
		for (const [key, b] of shadeButtons) {
			b.setAttribute("aria-pressed", String(key === shade));
			// Shading by goal needs a goal, which is set on the settings page.
			if (key === "goal") b.hidden = !prefs.goal;
		}
	}

	/** One line of status text, with an optional button. */
	function showStatus(text, actionLabel, action) {
		status.replaceChildren();
		status.hidden = !text;
		if (!text) return;
		el("span", undefined, text, status);
		if (actionLabel) {
			const b = el("button", "hm-link", actionLabel, status); b.type = "button";
			b.addEventListener("click", action);
		}
	}

	function tile(parent, label, value, hint) {
		const box = el("div", "hm-tile", undefined, parent);
		el("div", "hm-tile-label", label, box);
		el("div", "hm-tile-value", value, box);
		if (hint) el("div", "hm-tile-hint", hint, box);
		return box;
	}

	function bars(parent, title, labels, values, describe) {
		const card = el("div", "hm-card", undefined, parent);
		el("h3", "hm-card-title", title, card);
		const chart = el("div", "hm-bars", undefined, card);
		const max = Math.max(1, ...values);
		values.forEach((value, i) => {
			const column = el("div", "hm-bar-col", undefined, chart);
			column.title = describe(i, value);
			column.setAttribute("role", "img");
			column.setAttribute("aria-label", describe(i, value));
			const track = el("div", "hm-bar-track", undefined, column);
			const bar = el("div", "hm-bar", undefined, track);
			bar.style.height = (value ? Math.max(4, (value / max) * 100) : 0) + "%";
			el("div", "hm-bar-label", labels[i], column);
		});
	}

	function placeTooltip(cell, lines) {
		tooltip.replaceChildren();
		el("div", "hm-tooltip-date", lines[0], tooltip);
		for (const line of lines.slice(1)) el("div", undefined, line, tooltip);
		tooltip.hidden = false;
		const rootBox = root.getBoundingClientRect(), box = cell.getBoundingClientRect();
		const left = Math.min(Math.max(box.left + box.width / 2 - rootBox.left, 90), rootBox.width - 90);
		tooltip.style.left = left + "px";
		tooltip.style.top = (box.top - rootBox.top - 8) + "px";
	}

	function render() {
		syncControls();
		if (!data) return;
		const { filter, goal, goalMark, scale, weekStart, clock: timeFormat } = prefs;
		const shade = effectiveShade(prefs);
		const rocks = prefs.cellShape === "polygons";
		const stops = gradientStopsOf(prefs);
		const blend = stops ? blender(stops) : null;
		const shown = (id) => isShown(prefs, id);
		renderedDay = keyOf(new Date());
		const hadGridFocus = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest(".hm-grid"));
		tooltip.hidden = true;
		body.replaceChildren();
		painted = [];
		const { days, filtered, waits } = aggregateDays(data, filter);
		const todayKey = renderedDay;
		const yearDays = [...days.entries()].filter(([key]) => key.startsWith(year + "-"));
		const yearTotal = yearDays.reduce((sum, [, day]) => sum + day.total, 0);
		const best = yearDays.reduce((top, entry) => (!top || entry[1].total > top[1].total ? entry : top), null);
		const streak = streaksOf(days, dayNumber(todayKey));
		const filterLabel = (FILTERS.find((f) => f.key === filter) || FILTERS[0]).label;

		if (loadError) showStatus("Couldn't refresh your activity, so this may be out of date. " + loadError, "Try again", () => load());
		else if (!data.events.length) showStatus("No activity yet. Answer a question in a session and it will show up here.");
		else if (!filtered.length) showStatus("No " + filterLabel + " activity yet.", "Show all sessions", () => setFilter("all"));
		else showStatus("");

		// Stat tiles
		if (shown("section.tiles")) {
			const tiles = el("div", "hm-tiles", undefined, body);
			if (shown("tile.current")) tile(tiles, "Current streak", plural(streak.current, ["day", "days"]),
				streak.current === 0 ? "Study today to start one" : streak.doneToday ? "Today is done" : "Study today to keep it").classList.add("hm-tile-accent");
			if (shown("tile.longest")) tile(tiles, "Longest streak", plural(streak.longest, ["day", "days"]),
				streak.longest && streak.current === streak.longest ? "You're on it now" : "Your best run");
			if (shown("tile.activeDays")) tile(tiles, "Active days", String(yearDays.length), "In " + year);
			if (shown("tile.actions")) tile(tiles, "Actions", number(yearTotal),
				"In " + year + (yearDays.length ? " · ≈ " + Math.round(yearTotal / yearDays.length) + " a day" : ""));
			if (shown("tile.activeTime")) {
				const active = yearDays.reduce((sum, [, day]) => sum + day.activeMs, 0);
				tile(tiles, "Active time", active >= 60000 ? "≈ " + duration(active) : "–",
					"In " + year + (yearDays.length && active >= 60000 ? " · ≈ " + duration(active / yearDays.length) + " a day" : ""));
			}
			if (goal && shown("tile.goal")) {
				const today = days.get(todayKey);
				const done = today ? minutes(today.activeMs) : 0;
				const metDays = yearDays.filter(([, day]) => goalMet(day, goal)).length;
				const box = tile(tiles, "Today's goal", done + " min",
					"of " + goalText(goal) + " · " + plural(metDays, ["day", "days"]) + " met in " + year);
				box.classList.add("hm-goal-tile");
				box.classList.toggle("hm-goal-done", goalMet(today, goal));
				const track = el("div", "hm-progress", undefined, box);
				track.setAttribute("role", "progressbar");
				track.setAttribute("aria-label", "Today's goal");
				track.setAttribute("aria-valuemin", "0"); track.setAttribute("aria-valuemax", String(goal));
				track.setAttribute("aria-valuenow", String(Math.min(done, goal)));
				el("div", "hm-progress-fill", undefined, track).style.width = Math.round(Math.min(1, done / goal) * 100) + "%";
			}
			if (shown("tile.best")) tile(tiles, "Best day", best ? number(best[1].total) : "–",
				best ? (best[1].total === 1 ? "Action" : "Actions") + " on " + dateOfKey(best[0]).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "In " + year);
			// Even rows: up to five tiles sit in one row, six make two rows of three.
			const count = tiles.children.length;
			tiles.style.setProperty("--hm-cols", String(count === 6 ? 3 : Math.min(count, 5)));
			if (!count) tiles.remove();
		}

		// Heatmap grid. One day is in the tab order; arrow keys move between days.
		const card = el("div", "hm-card", undefined, body);
		const scroller = el("div", "hm-scroller", undefined, card);
		const grid = el("div", "hm-grid", undefined, scroller);
		grid.setAttribute("role", "group");
		grid.setAttribute("aria-label", "Activity in " + year + ". Use the arrow keys to move between days and Enter to open one.");
		const dayNames = weekdayOrder(weekStart);
		dayNames.forEach((name, row) => {
			if (!["Mon", "Wed", "Fri"].includes(name)) return;
			const label = el("div", "hm-weekday", name, grid);
			label.style.gridRow = String(row + 2); label.style.gridColumn = "1";
			label.setAttribute("aria-hidden", "true");
		});
		const first = new Date(year, 0, 1);
		const offset = weekIndex(first, weekStart);
		const yearLength = Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS);
		const columns = Math.floor((yearLength - 1 + offset) / 7) + 1;
		const firstKey = keyOf(first), lastKey = keyOf(new Date(year, 11, 31));
		const inYear = (key) => key && key >= firstKey && key <= lastKey;
		const tabKey = inYear(focusKey) ? focusKey : inYear(selected) ? selected : inYear(todayKey) ? todayKey : firstKey;
		let lastMonthColumn = -10;
		for (let cursor = new Date(first); cursor.getFullYear() === year; cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)) {
			const dayOfYear = Math.round((Date.UTC(year, cursor.getMonth(), cursor.getDate()) - Date.UTC(year, 0, 1)) / DAY_MS);
			const column = Math.floor((dayOfYear + offset) / 7) + 2;
			const row = weekIndex(cursor, weekStart) + 2;
			const key = keyOf(cursor);
			if (cursor.getDate() === 1 && column - lastMonthColumn >= 3) {
				const month = el("div", "hm-month", MONTHS[cursor.getMonth()], grid);
				month.style.gridRow = "1"; month.style.gridColumn = column + " / span 3";
				month.setAttribute("aria-hidden", "true");
				lastMonthColumn = column;
			}
			const day = days.get(key);
			const total = day ? day.total : 0;
			const met = goalMet(day, goal);
			const level = met && goalMark === "fill" ? 4 : dayLevel(day, shade, scale, goal);
			const cell = el("div", "hm-cell hm-l" + level, undefined, grid);
			if (met) cell.classList.add("hm-goal-met");
			if (rocks) cell.style.setProperty("--hm-clip", rockOf(dayNumber(key)));
			const along = gradientPosition(prefs.gradientDirection, { dayOfYear, yearDays: yearLength, row: row - 2, column: column - 2, columns });
			painted.push([cell, along]);
			if (blend) cell.style.setProperty("--hm-accent", blend(along));
			cell.style.gridRow = String(row); cell.style.gridColumn = String(column);
			cell.dataset.key = key;
			cell.tabIndex = key === tabKey ? 0 : -1;
			cell.setAttribute("role", "button");
			cell.setAttribute("aria-pressed", String(key === selected));
			cell.setAttribute("aria-label", longDate(cursor) + ": " + plural(total, ["action", "actions"]) + (day ? ", " + activeText(day.activeMs) : "")
				+ (goalMet(day, goal) ? ", goal met" : "") + (key === todayKey ? ", today" : ""));
			if (key === todayKey) cell.classList.add("hm-today");
			if (key > todayKey) cell.classList.add("hm-future");
			if (key === selected) cell.classList.add("hm-selected");
		}
		const focusCell = grid.querySelector('[data-key="' + tabKey + '"]');
		if (focusCell && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = focusCell.offsetLeft - scroller.clientWidth / 2;
		if (hadGridFocus && focusCell) focusCell.focus({ preventScroll: true });

		if (shown("section.legend")) {
			const legend = el("div", "hm-legend", undefined, card);
			el("span", undefined, shade === "goal" ? "Progress to your goal" : shade === "time" ? "Active time per day" : "Actions per day", legend);
			const ranges = ["0", ...(shade === "goal" ? GOAL_RANGES : shade === "time" ? timeRanges(TIME_SCALES[scale] || TIME_LEVELS) : levelRanges(ACTION_SCALES[scale] || ACTION_LEVELS))];
			const legendCell = (item, className, n) => {
				const swatch = el("span", "hm-cell " + className, undefined, item);
				swatch.setAttribute("aria-hidden", "true");
				if (rocks) swatch.style.setProperty("--hm-clip", rockOf(1000 + n));
				if (blend) swatch.style.setProperty("--hm-accent", blend(0.5));
			};
			for (let level = 0; level <= 4; level++) {
				const item = el("span", "hm-legend-item", undefined, legend);
				legendCell(item, "hm-l" + level, level);
				el("span", undefined, ranges[level], item);
			}
			if (goal && goalMark !== "none" && shade !== "goal") {
				const item = el("span", "hm-legend-item hm-legend-goal", undefined, legend);
				legendCell(item, "hm-goal-met " + (goalMark === "fill" ? "hm-l4" : "hm-l2"), 5);
				el("span", undefined, "goal met", item);
			}
			if (stops) {
				const item = el("span", "hm-legend-item hm-legend-gradient", undefined, legend);
				el("span", "hm-gradient-strip", undefined, item).style.background = "linear-gradient(90deg, " + stops.join(", ") + ")";
				el("span", undefined, (DIRECTIONS.find((d) => d.key === prefs.gradientDirection) || DIRECTIONS[0]).legend, item);
			}
		}

		const describeDay = (key) => describeDayLines(days.get(key), key, todayKey, prefs);
		const cellOf = (target) => (target && target.closest ? target.closest(".hm-grid .hm-cell") : null);
		const toggleDay = (key) => { selected = selected === key ? null : key; focusKey = key; render(); };
		grid.addEventListener("mouseover", (event) => {
			const cell = cellOf(event.target);
			if (!cell || !cell.dataset.key) { tooltip.hidden = true; return; }
			placeTooltip(cell, describeDay(cell.dataset.key));
		});
		grid.addEventListener("mouseleave", () => { tooltip.hidden = true; });
		grid.addEventListener("focusin", (event) => {
			const cell = cellOf(event.target);
			if (cell && cell.dataset.key) placeTooltip(cell, describeDay(cell.dataset.key));
		});
		grid.addEventListener("focusout", () => { tooltip.hidden = true; });
		grid.addEventListener("click", (event) => {
			const cell = cellOf(event.target);
			if (cell && cell.dataset.key) toggleDay(cell.dataset.key);
		});
		grid.addEventListener("keydown", (event) => {
			const cell = cellOf(event.target);
			if (!cell || !cell.dataset.key) return;
			const key = cell.dataset.key;
			const moves = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
			if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleDay(key); return; }
			let target = null;
			if (event.key in moves) target = addDays(key, moves[event.key]);
			else if (event.key === "Home") target = firstKey;
			else if (event.key === "End") target = lastKey;
			if (!target) return;
			event.preventDefault();
			if (!inYear(target)) return;
			const nextCell = grid.querySelector('[data-key="' + target + '"]');
			if (!nextCell) return;
			cell.tabIndex = -1; nextCell.tabIndex = 0; focusKey = target;
			nextCell.focus();
		});

		// Selected day detail
		if (selected) {
			const detail = el("div", "hm-card hm-detail", undefined, body);
			el("h3", "hm-card-title", longDate(dateOfKey(selected)), detail);
			const day = days.get(selected);
			if (!day) {
				el("p", "hm-muted", selected > todayKey ? "This day hasn't happened yet." : "No activity on this day.", detail);
			} else {
				const parts = day.types.map((n, i) => (n ? plural(n, TYPE_NAMES[i]) : null)).filter(Boolean);
				el("p", "hm-muted", parts.join(" · "), detail);
				el("p", "hm-muted", activeText(day.activeMs).replace(/^./, (c) => c.toUpperCase())
					+ (day.last > day.first ? " · first action " + clock(day.first, timeFormat) + ", last " + clock(day.last, timeFormat) : " · at " + clock(day.first, timeFormat))
					+ (goal ? (goalMet(day, goal) ? " · daily goal met" : " · " + minutes(day.activeMs) + " of " + goalText(goal) + " goal") : ""), detail);
				const list = el("div", "hm-sessions", undefined, detail);
				for (const [sessionIndex, count] of [...day.sessions.entries()].sort((a, b) => b[1] - a[1])) {
					const session = data.sessions[sessionIndex];
					const row = el("button", "hm-session", undefined, list); row.type = "button";
					el("span", "hm-session-kind", (FILTERS.find((f) => f.key === session.kind) || FILTERS[1]).label, row);
					el("span", "hm-session-title", session.title, row);
					el("span", "hm-session-count", plural(count, ["action", "actions"]), row);
					row.addEventListener("click", () => ctx.app.openSession(session.id));
				}
			}
		}

		// Facts about the learner (all time, for the chosen session type)
		const facts = shown("section.about") ? computeFacts(filtered, days, streak, data.graph, weekStart, waits, timeFormat).filter((fact) => shown("fact." + fact.id)) : [];
		if (facts.length) {
			const about = el("section", "hm-about", undefined, body);
			const heading = el("div", "hm-about-head", undefined, about);
			el("h3", "hm-card-title", "About you", heading);
			el("span", "hm-muted", "All time" + (filter === "all" ? "" : " · " + filterLabel + " sessions") + " · updates as you study", heading);
			const factGrid = el("div", "hm-facts", undefined, about);
			for (const fact of facts) {
				const box = el("div", "hm-fact", undefined, factGrid);
				box.dataset.fact = fact.id;
				el("div", "hm-tile-label", fact.label, box);
				el("div", "hm-fact-value", fact.value, box);
				el("div", "hm-tile-hint", fact.detail, box);
				if (typeof fact.progress === "number") {
					const track = el("div", "hm-progress", undefined, box);
					el("div", "hm-progress-fill", undefined, track).style.width = Math.round(Math.max(0, Math.min(1, fact.progress)) * 100) + "%";
				}
			}
		}

		// Rhythm charts for the selected year
		if (shown("section.weekday") || shown("section.hour")) {
			const weekdayTotals = new Array(7).fill(0), hourTotals = new Array(24).fill(0);
			for (const [key, day] of yearDays) {
				weekdayTotals[weekIndex(dateOfKey(key), weekStart)] += day.total;
				day.hours.forEach((n, hour) => { hourTotals[hour] += n; });
			}
			const charts = el("div", "hm-charts", undefined, body);
			if (!(shown("section.weekday") && shown("section.hour"))) charts.classList.add("hm-charts-single");
			if (shown("section.weekday")) bars(charts, "By weekday · " + year, dayNames, weekdayTotals, (i, n) => dayNames[i] + ": " + plural(n, ["action", "actions"]));
			if (shown("section.hour")) bars(charts, "By hour of day · " + year, hourTotals.map((_, hour) => hourAxis(hour, timeFormat)), hourTotals,
				(hour, n) => hourRange(hour, timeFormat) + ": " + plural(n, ["action", "actions"]));
		}

		if (shown("section.footnote")) el("p", "hm-footnote", "An action is a message you sent, a question you answered, or a practice submission. Shades use fixed counts (or fixed minutes when shading by time), so they mean the same in every year. The daily goal counts active time in the sessions shown. Active time is estimated: within a session, gaps of up to 15 minutes between actions count, and so does waiting for the teacher's reply. Longer gaps count as breaks. Customize changes what shows here.", body);
	}

	function showSaveState(failed) {
		if (!failed) { prefNote.hidden = true; return; }
		prefNote.replaceChildren();
		prefNote.hidden = false;
		el("span", undefined, "Couldn't save that choice, so it only lasts until you close this page. ", prefNote);
		const retry = el("button", "hm-link", "Try again", prefNote); retry.type = "button";
		retry.addEventListener("click", () => store.retry());
	}
	// While a colour is being dragged in Customize: recolour the squares only.
	let painted = [];
	const offDraft = store.onDraft((shown) => {
		if (!alive) return;
		root.style.setProperty("--hm-accent", accentOf(shown));
		const stops = gradientStopsOf(shown);
		if (!stops || !gradientStopsOf(prefs)) return;
		const blend = blender(stops);
		for (const [cell, along] of painted) cell.style.setProperty("--hm-accent", blend(along));
	});
	const offPrefs = store.subscribe((next, failed) => {
		if (!alive) return;
		const filterChanged = next.filter !== prefs.filter;
		prefs = next;
		if (filterChanged) selected = null;
		applyLook(); showSaveState(failed); render();
	});

	// Loading: one read at a time. A change notice that arrives during a read
	// queues exactly one more read, so an older answer never replaces a newer one.
	let inFlight = false, dirty = false;
	async function load() {
		if (!alive) return;
		if (inFlight) { dirty = true; return; }
		inFlight = true; dirty = false;
		if (!data) showStatus("Loading your activity…");
		try {
			const result = await ctx.call("activity", {});
			if (!alive) return;
			data = result; loadError = null;
			render();
		} catch (error) {
			if (!alive) return;
			loadError = error instanceof Error ? error.message : String(error);
			if (data) render();
			else showStatus("Couldn't load activity. " + loadError, "Try again", () => load());
		} finally {
			inFlight = false;
			if (alive && dirty) load();
		}
	}
	// Bursts of notices are merged, but a read still happens within 5 seconds of the first.
	let reloadTimer = null, firstNotice = 0;
	const scheduleReload = () => {
		if (!alive) return;
		const now = Date.now();
		if (!reloadTimer) firstNotice = now;
		clearTimeout(reloadTimer);
		reloadTimer = setTimeout(() => { reloadTimer = null; load(); }, Math.max(0, Math.min(1500, firstNotice + 5000 - now)));
	};
	const RELOAD_ON = ["turn-settled", "chats-changed", "record-changed", "side-chats-changed", "activity-changed"];
	const offEvent = ctx.onAppEvent((event) => { if (event && RELOAD_ON.includes(event.type)) scheduleReload(); });
	const offResync = ctx.onResync(scheduleReload);

	// Today, streaks and "this week" move on at local midnight even when nothing new is saved.
	let midnightTimer = null;
	const scheduleMidnight = () => {
		const now = new Date();
		const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
		midnightTimer = setTimeout(() => { if (alive) { render(); scheduleMidnight(); } }, midnight - now.getTime() + 1000);
	};
	scheduleMidnight();
	const onVisible = () => { if (alive && !document.hidden && keyOf(new Date()) !== renderedDay) render(); };
	document.addEventListener("visibilitychange", onVisible);

	syncControls();
	showStatus("Loading your activity…");
	store.load().then(load);

	let torn = false;
	const teardown = () => {
		if (torn) return;
		torn = true; alive = false;
		clearTimeout(reloadTimer); clearTimeout(midnightTimer);
		document.removeEventListener("visibilitychange", onVisible);
		offEvent(); offResync(); offPrefs(); offDraft();
		if (panelController) panelController.abort();
		root.remove();
	};
	signal.addEventListener("abort", teardown, { once: true });
	return teardown;
}

/** Hover card lines for one day: the date, then the lines the learner chose. */
function describeDayLines(day, key, todayKey, prefs) {
	const shown = (id) => isShown(prefs, id);
	const date = longDate(dateOfKey(key));
	if (!day) return [date, key > todayKey ? "Hasn't happened yet" : "No activity"];
	const lines = [date];
	const head = [shown("hover.actions") ? plural(day.total, ["action", "actions"]) : null, shown("hover.time") ? activeText(day.activeMs) : null].filter(Boolean);
	if (head.length) lines.push(head.join(" · "));
	if (shown("hover.breakdown")) lines.push(day.types.map((n, i) => (n ? plural(n, TYPE_NAMES[i]) : null)).filter(Boolean).join(" · "));
	const time = (ms) => clock(ms, prefs.clock);
	if (shown("hover.span")) lines.push(day.last > day.first ? "From " + time(day.first) + " to " + time(day.last) : "At " + time(day.first));
	if (shown("hover.sessions")) lines.push("In " + plural(day.sessions.size, ["session", "sessions"]));
	if (prefs.goal && shown("hover.goal")) lines.push(goalMet(day, prefs.goal) ? "Daily goal met" : minutes(day.activeMs) + " of " + goalText(prefs.goal) + " goal");
	return lines;
}

/** Settings rows, grouped as they appear on the settings page. The colour
 * picker is drawn separately (colourRow) because the app has no colour row. */
function settingsGroups(prefs, store) {
	const save = async (patch) => { if (!(await store.set(patch))) throw new Error("Couldn't save this setting. Try again."); };
	const options = (list) => list.map((x) => ({ value: x.key, label: x.label }));
	const noGoal = !prefs.goal;
	const groups = [
		{ title: "Look", colour: true, rows: [
			{ key: "cellShape", type: "dropdown", label: "Square shape", value: prefs.cellShape, options: options(SHAPES),
				description: prefs.cellShape === "polygons" ? "Each day is a rough polygon, like a small rock. A day keeps its shape every visit."
					: "Rounded, sharp or round squares, or Polygons for a rough rock-like shape on each day.", onChange: (value) => save({ cellShape: value }) },
			{ key: "cellSize", type: "dropdown", label: "Square size", value: prefs.cellSize, options: options(SIZES),
				description: "Bigger squares are easier to see. The year may need scrolling.", onChange: (value) => save({ cellSize: value }) },
			{ key: "weekStart", type: "dropdown", label: "Weeks start on", value: prefs.weekStart, options: options(WEEK_STARTS),
				description: "The top row of the heatmap.", onChange: (value) => save({ weekStart: value }) },
			{ key: "clock", type: "dropdown", label: "Time format", value: prefs.clock, options: options(CLOCKS),
				description: "How times of day are written everywhere in the heatmap.", onChange: (value) => save({ clock: value }) },
		] },
		{ title: "Shading", rows: [
			{ key: "shade", type: "dropdown", label: "Shade squares by", value: prefs.shade,
				description: prefs.shade === "goal" && noGoal ? "Set a daily goal below to use this. Until then squares use active time."
					: "What makes a square darker.",
				options: [{ value: "actions", label: "Actions" }, { value: "time", label: "Active time" }, { value: "goal", label: "Progress to daily goal" }],
				onChange: (value) => save({ shade: value }) },
			{ key: "scale", type: "dropdown", label: "How quickly squares fill", value: prefs.scale, options: options(SCALES),
				description: "Gentle needs less study for a dark square, Demanding needs more.", disabled: prefs.shade === "goal" && !noGoal,
				onChange: (value) => save({ scale: value }) },
			{ key: "filter", type: "dropdown", label: "Sessions counted", value: prefs.filter,
				options: options(FILTERS).map((o) => (o.value === "all" ? { ...o, label: "All sessions" } : o)),
				description: "Count everything, or one type. Other is sessions of a kind another plugin adds.", onChange: (value) => save({ filter: value }) },
		] },
		{ title: "Daily goal", rows: [
			{ key: "goal", type: "number", label: "Minutes a day", value: prefs.goal, min: 0, max: GOAL_MAX, step: 1,
				description: "How long you want to study each day. 0 turns the goal off.",
				validate: (value) => (isGoal(value) ? undefined : "Use a whole number of minutes from 0 to " + GOAL_MAX + "."),
				onChange: (value) => save({ goal: value }) },
			{ key: "goalMark", type: "dropdown", label: "Days that met it", value: prefs.goalMark, options: options(GOAL_MARKS),
				description: noGoal ? "Set a goal above to use this."
					: prefs.shade === "goal" ? "Not needed while squares are shaded by goal progress."
						: (GOAL_MARKS.find((m) => m.key === prefs.goalMark) || GOAL_MARKS[0]).hint,
				disabled: noGoal || prefs.shade === "goal", onChange: (value) => save({ goalMark: value }) },
		] },
	];
	for (const item of ITEMS) {
		let group = groups.find((g) => g.title === item.group);
		if (!group) { group = { title: item.group, rows: [] }; groups.push(group); }
		group.rows.push({ key: item.id, type: "toggle", label: item.label, description: item.hint, value: isShown(prefs, item.id),
			onChange: (value) => save({ show: { [item.id]: value === true } }) });
	}
	return groups;
}

// The app's own settings row classes, so the colour row lines up with its rows.
const ROW_CLASS = "flex items-center justify-between gap-4 py-1";
const ROW_LABEL_CLASS = "hm-colour-label block font-prose text-(length:--lh-prose-size)";
const ROW_HINT_CLASS = "hm-colour-hint block text-xs text-muted-foreground/70";

/** Colour choice: the preset circles plus a colour picker for any colour. */
function colourRow(container, store) {
	const row = el("div", ROW_CLASS + " hm-colour-row", undefined, container);
	row.dataset.pluginSetting = "color";
	const text = el("span", "hm-colour-text min-w-0", undefined, row);
	el("span", ROW_LABEL_CLASS, "Colour", text);
	const hint = el("span", ROW_HINT_CLASS, undefined, text);
	const error = el("span", "hm-colour-error block text-xs text-destructive", undefined, text); error.hidden = true; error.setAttribute("role", "alert");
	const picks = el("div", "hm-swatches hm-colour-picks", undefined, row);
	picks.setAttribute("role", "group"); picks.setAttribute("aria-label", "Heatmap colour");
	const save = async (patch) => {
		error.hidden = true;
		if (!(await store.set(patch))) { error.textContent = "Couldn't save this colour. Try again."; error.hidden = false; }
	};
	const buttons = COLORS.map((c) => {
		const b = el("button", "hm-swatch", undefined, picks); b.type = "button";
		b.style.background = c.value; b.title = c.label; b.setAttribute("aria-label", c.label);
		b.addEventListener("click", () => save({ color: c.key }));
		return [c.key, b];
	});
	const custom = el("label", "hm-swatch hm-swatch-custom", undefined, picks);
	custom.title = "Choose any colour";
	const input = el("input", "hm-colour-input", undefined, custom);
	input.type = "color"; input.setAttribute("aria-label", "Choose any colour");
	input.addEventListener("input", () => {
		custom.style.setProperty("--hm-pick", input.value);
		if (HEX.test(input.value)) store.draft({ customColor: input.value.toLowerCase(), color: "custom" });
	});
	input.addEventListener("change", () => { if (HEX.test(input.value)) save({ customColor: input.value.toLowerCase(), color: "custom" }); });
	const sync = (prefs) => {
		hint.textContent = gradientStopsOf(prefs) ? "Used for the tiles and charts. The squares use your gradient."
			: "Pick one, or choose any colour with the last circle.";
		for (const [key, b] of buttons) b.setAttribute("aria-pressed", String(key === prefs.color));
		const chosen = prefs.color === "custom";
		custom.classList.toggle("hm-swatch-chosen", chosen);
		custom.style.setProperty("--hm-pick", prefs.customColor);
		if (input.value !== prefs.customColor) input.value = prefs.customColor;
	};
	sync(store.get());
	return { sync, dispose() { row.remove(); } };
}

/** One colour circle with a colour picker inside. */
function pickerCircle(parent, value, label, onPick, onDraft) {
	const circle = el("label", "hm-swatch hm-swatch-custom hm-swatch-chosen", undefined, parent);
	circle.title = label;
	circle.style.setProperty("--hm-pick", value);
	const input = el("input", "hm-colour-input", undefined, circle);
	input.type = "color"; input.value = value; input.setAttribute("aria-label", label);
	input.addEventListener("input", () => {
		circle.style.setProperty("--hm-pick", input.value);
		if (onDraft && HEX.test(input.value)) onDraft(input.value.toLowerCase());
	});
	input.addEventListener("change", () => { if (HEX.test(input.value)) onPick(input.value.toLowerCase()); });
	return circle;
}

/**
 * A small copy of this year's grid for the Gradient settings: the same days,
 * week start, shape and colour maths as the heatmap, with a fixed sample of
 * how much was studied so the darker and lighter squares show too.
 */
const PREVIEW_LEVELS = [0, 1, 2, 3, 3, 4, 4, 4, 4, 4];
function gradientPreview(parent) {
	const grid = el("span", "hm-preview", undefined, parent);
	grid.setAttribute("role", "img");
	let layout = "", colours = "", placed = [];
	const draw = (prefs) => {
		const stops = gradientStopsOf(prefs);
		const year = new Date().getFullYear();
		const nextLayout = JSON.stringify([year, prefs.weekStart, prefs.cellShape, prefs.gradientDirection]);
		const nextColours = JSON.stringify([stops, accentOf(prefs)]);
		if (nextLayout === layout && nextColours === colours) return;
		if (nextLayout !== layout) {
			// Lay out this year's days the way the heatmap does.
			layout = nextLayout;
			const first = new Date(year, 0, 1);
			const offset = weekIndex(first, prefs.weekStart);
			const yearLength = Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS);
			const columns = Math.floor((yearLength - 1 + offset) / 7) + 1;
			const rocks = prefs.cellShape === "polygons";
			grid.className = "hm-preview hm-shape-" + prefs.cellShape;
			grid.style.setProperty("--hm-columns", String(columns));
			grid.replaceChildren();
			placed = [];
			for (let cursor = new Date(first); cursor.getFullYear() === year; cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)) {
				const dayOfYear = Math.round((Date.UTC(year, cursor.getMonth(), cursor.getDate()) - Date.UTC(year, 0, 1)) / DAY_MS);
				const column = Math.floor((dayOfYear + offset) / 7);
				const row = weekIndex(cursor, prefs.weekStart);
				const key = keyOf(cursor);
				const level = PREVIEW_LEVELS[Math.floor(seeded(dayNumber(key))() * PREVIEW_LEVELS.length)];
				const cell = el("span", "hm-preview-cell hm-l" + level, undefined, grid);
				cell.style.gridRow = String(row + 1); cell.style.gridColumn = String(column + 1);
				cell.dataset.key = key;
				if (rocks) cell.style.setProperty("--hm-clip", rockOf(dayNumber(key)));
				placed.push([cell, gradientPosition(prefs.gradientDirection, { dayOfYear, yearDays: yearLength, row, column, columns })]);
			}
		}
		// Colours only: cheap enough to run on every frame of a colour drag.
		colours = nextColours;
		grid.style.setProperty("--hm-accent", accentOf(prefs));
		const blend = stops ? blender(stops) : null;
		for (const [cell, along] of placed) {
			if (blend) cell.style.setProperty("--hm-accent", blend(along));
			else cell.style.removeProperty("--hm-accent");
		}
		const direction = (DIRECTIONS.find((d) => d.key === prefs.gradientDirection) || DIRECTIONS[0]).legend;
		grid.setAttribute("aria-label", stops ? "Preview of your heatmap with this gradient, " + direction : "Preview of your heatmap in your single colour");
	};
	return { grid, draw };
}

/**
 * Gradient options, in a section that opens under the colour row: presets,
 * your own two to four colours, and which way the colours run.
 */
function gradientSection(container, store) {
	const box = el("details", "hm-gradient", undefined, container);
	box.dataset.pluginSetting = "gradient";
	const summary = el("summary", "hm-gradient-summary", undefined, box);
	const text = el("span", "hm-colour-text min-w-0", undefined, summary);
	el("span", ROW_LABEL_CLASS, "Gradient", text);
	el("span", ROW_HINT_CLASS, "Blend colours across the heatmap. Squares still get darker the more you study.", text);
	const current = el("span", "hm-gradient-current", undefined, summary);
	const currentText = el("span", "hm-gradient-off", "Off", current);
	// Closed: the small bar. Open: a small copy of this year's grid, drawn only then.
	const bar = el("span", "hm-gradient-bar", undefined, current);
	const preview = gradientPreview(current);
	const drawPreview = () => { if (box.open) preview.draw(store.get()); };
	box.addEventListener("toggle", drawPreview);
	const inner = el("div", "hm-gradient-body", undefined, box);
	const error = el("span", "hm-colour-error block text-xs text-destructive", undefined, inner); error.hidden = true; error.setAttribute("role", "alert");
	const save = async (patch) => {
		error.hidden = true;
		if (!(await store.set(patch))) { error.textContent = "Couldn't save this gradient. Try again."; error.hidden = false; }
	};

	const line = (label, hintText) => {
		const row = el("div", ROW_CLASS + " hm-gradient-row", undefined, inner);
		const words = el("span", "hm-colour-text min-w-0", undefined, row);
		el("span", ROW_LABEL_CLASS, label, words);
		const hint = el("span", ROW_HINT_CLASS, hintText, words);
		return { row, hint };
	};
	const styleRow = line("Style", "Off uses your single colour.");
	const presets = el("div", "hm-gradient-presets", undefined, styleRow.row);
	presets.setAttribute("role", "group"); presets.setAttribute("aria-label", "Gradient style");
	const presetButtons = GRADIENTS.map((g) => {
		const b = el("button", "hm-gradient-preset", undefined, presets); b.type = "button";
		const strip = el("span", "hm-gradient-strip", undefined, b);
		if (g.stops) strip.style.background = "linear-gradient(90deg, " + g.stops.join(", ") + ")";
		el("span", undefined, g.label, b);
		b.addEventListener("click", () => save({ gradient: g.key }));
		return [g, b, strip];
	});

	const coloursRow = line("Your colours", "Two to four colours, blended in order.");
	const stopsBox = el("div", "hm-gradient-stops", undefined, coloursRow.row);

	const directionRow = line("Direction", "");
	const direction = el("select", "hm-select", undefined, directionRow.row);
	direction.setAttribute("aria-label", "Gradient direction");
	for (const d of DIRECTIONS) el("option", undefined, d.label, direction).value = d.key;
	direction.addEventListener("change", () => save({ gradientDirection: direction.value }));

	let openedOnce = false;
	/** The parts that only show colours: redrawn for saved choices and while a colour is dragged. */
	const paint = (prefs) => {
		const stops = gradientStopsOf(prefs);
		currentText.hidden = Boolean(stops);
		bar.hidden = !stops;
		bar.style.background = stops ? "linear-gradient(90deg, " + stops.join(", ") + ")" : "";
		if (box.open) preview.draw(prefs);
		for (const [g, , strip] of presetButtons) {
			if (g.key === "off") strip.style.background = accentOf(prefs);
			if (g.key === "custom") strip.style.background = "linear-gradient(90deg, " + prefs.gradientStops.join(", ") + ")";
		}
	};
	const offDraft = store.onDraft(paint);
	const sync = (prefs) => {
		const stops = gradientStopsOf(prefs);
		if (!openedOnce) { box.open = Boolean(stops); openedOnce = true; }
		paint(prefs);
		for (const [g, b] of presetButtons) b.setAttribute("aria-pressed", String(g.key === prefs.gradient));
		coloursRow.row.hidden = prefs.gradient !== "custom";
		stopsBox.replaceChildren();
		prefs.gradientStops.forEach((colour, i) => {
			const wrap = el("span", "hm-gradient-stop", undefined, stopsBox);
			const withStop = (value) => { const next = [...store.get().gradientStops]; next[i] = value; return next; };
			pickerCircle(wrap, colour, "Colour " + (i + 1) + " of your gradient",
				(value) => save({ gradientStops: withStop(value) }), (value) => store.draft({ gradientStops: withStop(value) }));
			if (prefs.gradientStops.length > 2) {
				const remove = el("button", "hm-stop-remove", "×", wrap); remove.type = "button";
				remove.setAttribute("aria-label", "Remove colour " + (i + 1));
				remove.addEventListener("click", () => save({ gradientStops: store.get().gradientStops.filter((_, k) => k !== i) }));
			}
		});
		if (prefs.gradientStops.length < STOPS_MAX) {
			const add = el("button", "hm-stop-add", "+", stopsBox); add.type = "button";
			add.setAttribute("aria-label", "Add a colour"); add.title = "Add a colour";
			add.addEventListener("click", () => {
				const list = store.get().gradientStops;
				save({ gradientStops: [...list, list[list.length - 1]] });
			});
		}
		direction.value = prefs.gradientDirection;
		direction.disabled = !stops;
		directionRow.row.classList.toggle("hm-row-off", !stops);
		directionRow.hint.textContent = stops ? (DIRECTIONS.find((d) => d.key === prefs.gradientDirection) || DIRECTIONS[0]).hint : "Turn on a gradient to choose this.";
	};
	sync(store.get());
	return { sync, dispose() { offDraft(); box.remove(); } };
}

/**
 * The settings page: one titled group of rows per part of the view. Uses the
 * app's own settings rows when it has them, plain controls otherwise.
 */
function mountSettingsPage(ctx, store, container, signal) {
	const root = el("div", "hm-settings", undefined, container);
	el("p", "hm-settings-intro text-xs text-muted-foreground", "Choose what the Activity heatmap shows and how it looks. Changes apply straight away and stay when the plugin updates.", root);
	// Reading ctx.ui throws when the app has no UI host, so check carefully.
	let native = false;
	try { native = !!ctx.ui && typeof ctx.ui.mountSettingsRows === "function"; } catch { native = false; }
	let colour = null, gradient = null;
	const handles = settingsGroups(store.get(), store).map((group) => {
		const section = el("section", "hm-settings-group", undefined, root);
		el("h3", "hm-settings-title", group.title, section);
		const rows = el("div", "hm-settings-rows", undefined, section);
		if (group.colour) { colour = colourRow(rows, store); gradient = gradientSection(rows, store); }
		const slot = el("div", undefined, undefined, rows);
		if (native) {
			try { return ctx.ui.mountSettingsRows(slot, { rows: group.rows }, { signal }); } catch { /* fall back below */ }
		}
		return mountPlainRows(slot, group.rows);
	});
	const footer = el("div", "hm-settings-footer", undefined, root);
	const reset = el("button", "hm-btn", "Reset to defaults", footer); reset.type = "button";
	el("span", "hm-settings-hint text-xs text-muted-foreground", "Puts every option above back to how it started.", footer);
	reset.addEventListener("click", () => { store.reset(); });
	const ideas = el("p", "hm-settings-ideas", undefined, root);
	el("strong", undefined, "Have an idea for this plugin? ", ideas);
	el("span", undefined, "Ping Husk HD (@huskhd123) in the official LearnHarness Discord and it might show up in a future update.", ideas);
	const off = store.subscribe((prefs) => {
		if (signal.aborted) return;
		if (colour) colour.sync(prefs);
		if (gradient) gradient.sync(prefs);
		settingsGroups(prefs, store).forEach((group, i) => handles[i] && handles[i].update({ rows: group.rows }));
	});
	const teardown = () => {
		off();
		for (const handle of handles) { try { handle.dispose(); } catch { /* already gone */ } }
		if (colour) colour.dispose();
		if (gradient) gradient.dispose();
		root.remove();
	};
	if (signal.aborted) teardown(); else signal.addEventListener("abort", teardown, { once: true });
	return teardown;
}

/** Plain HTML settings rows, for apps without ctx.ui. Same row shape and update handle. */
function mountPlainRows(container, rows) {
	const list = el("div", "hm-rows", undefined, container);
	let current = rows;
	const draw = () => {
		const focused = document.activeElement && list.contains(document.activeElement) ? document.activeElement.dataset.key : null;
		list.replaceChildren();
		for (const row of current) {
			const line = el("div", "hm-row", undefined, list);
			const id = "hm-row-" + row.key.replace(/[^a-z0-9]+/gi, "-");
			const text = el("div", "hm-row-text", undefined, line);
			const label = el("label", "hm-row-label", row.label, text); label.htmlFor = id;
			if (row.description) el("div", "hm-row-hint", row.description, text);
			const error = el("div", "hm-row-error", undefined, text); error.hidden = true; error.setAttribute("role", "alert");
			const commit = async (value) => {
				const message = row.validate && row.validate(value);
				if (message) { error.textContent = message; error.hidden = false; return; }
				error.hidden = true;
				try { await row.onChange(value); } catch (e) { error.textContent = e instanceof Error ? e.message : String(e); error.hidden = false; }
			};
			let control;
			if (row.type === "toggle") {
				control = el("input", "hm-row-check", undefined, line); control.type = "checkbox"; control.checked = row.value;
				control.addEventListener("change", () => commit(control.checked));
			} else if (row.type === "dropdown") {
				control = el("select", "hm-select", undefined, line);
				for (const option of row.options) el("option", undefined, option.label, control).value = option.value;
				control.value = row.value;
				control.addEventListener("change", () => commit(control.value));
			} else if (row.type === "number") {
				control = el("input", "hm-row-input hm-row-number", undefined, line); control.type = "number"; control.value = String(row.value);
				if (row.min !== undefined) control.min = String(row.min);
				if (row.max !== undefined) control.max = String(row.max);
				if (row.step !== undefined) control.step = String(row.step);
				control.addEventListener("change", () => commit(control.value.trim() ? Number(control.value) : NaN));
			} else {
				control = el("input", "hm-row-input", undefined, line); control.type = "text"; control.value = String(row.value);
				control.addEventListener("change", () => commit(control.value));
			}
			control.id = id; control.dataset.key = row.key;
			if (row.disabled) control.disabled = true;
			if (row.key === focused) control.focus();
		}
	};
	draw();
	return { update(props) { current = props.rows; draw(); }, dispose() { list.remove(); } };
}

export function activate(ctx) {
	const store = createPrefStore(ctx);
	store.load();
	// The app's settings page (LearnHarness 0.9 and later). Older apps get the
	// same controls in a panel inside the view.
	// LearnHarness takes the mount function itself. Its docs also show a
	// { mount } object, which the app rejects, so that form is only a fallback.
	let hasSettingsPage = false;
	if (typeof ctx.registerSettings === "function") {
		const mount = (container, signal) => mountSettingsPage(ctx, store, container, signal);
		for (const registration of [mount, { mount }]) {
			try { ctx.registerSettings(registration); hasSettingsPage = true; break; } catch { /* try the other form */ }
		}
	}
	const openCustomize = () => {
		if (!hasSettingsPage || !ctx.app || typeof ctx.app.openSettings !== "function") return false;
		try { ctx.app.openSettings(); return true; } catch { return false; }
	};
	ctx.registerView({
		id: "heatmap",
		name: "Activity",
		mount: (container, signal) => mountHeatmap(ctx, container, signal, store, openCustomize),
	});
	// Listed in the app's Keyboard settings with no key set, so it can't clash with another shortcut.
	ctx.registerAction({ id: "open", name: "Activity heatmap", icon: ICON, shortcut: { scope: "app" }, run: () => ctx.app.openView("heatmap") });
	ctx.placeAction({ id: "sidebar-open", actionId: "open", location: "sidebar" });
	ctx.placeAction({ id: "graph-open", actionId: "open", location: "graph" });
}

// Pure helpers, exported for the tests in tests/. The app only calls activate.
export {
	dayLevel, goalMet, goalLevel, goalText, effectiveShade, GOAL_MAX, GOAL_MARKS, TIME_LEVELS, activeSpans, addActiveTime, aggregateDays, computeFacts, streaksOf, levelOf, levelRanges, ACTION_LEVELS, keyOf, dayNumber,
	ACTION_SCALES, TIME_SCALES, timeRanges, weekIndex, weekdayOrder, mergePrefs, normalizePrefs, isShown, accentOf, PREF_OPTIONS, ITEMS, DEFAULT_SHOW,
	createPrefStore, describeDayLines, settingsGroups, mountSettingsPage,
	clock, hourText, hourRange, hourAxis, blender, gradientPosition, gradientStopsOf, gradientPreview, rockOf, GRADIENTS, DIRECTIONS, CLOCKS,
};
