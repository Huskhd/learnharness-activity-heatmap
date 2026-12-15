const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="4" height="4" rx="1" opacity=".35"/><rect x="6" y="1" width="4" height="4" rx="1"/><rect x="11" y="1" width="4" height="4" rx="1" opacity=".6"/><rect x="1" y="6" width="4" height="4" rx="1"/><rect x="6" y="6" width="4" height="4" rx="1" opacity=".6"/><rect x="11" y="6" width="4" height="4" rx="1" opacity=".35"/><rect x="1" y="11" width="4" height="4" rx="1" opacity=".6"/><rect x="6" y="11" width="4" height="4" rx="1" opacity=".35"/><rect x="11" y="11" width="4" height="4" rx="1"/></svg>';

const COLORS = [
	{ key: "emerald", label: "Emerald", value: "#10b981" },
	{ key: "blue", label: "Blue", value: "#3b82f6" },
	{ key: "violet", label: "Violet", value: "#8b5cf6" },
	{ key: "amber", label: "Amber", value: "#f59e0b" },
	{ key: "rose", label: "Rose", value: "#f43f5e" },
];
const FILTERS = [
	{ key: "all", label: "All" },
	{ key: "teach", label: "Teaching" },
	{ key: "practice", label: "Practice" },
];
const SHADES = [
	{ key: "actions", label: "Actions" },
	{ key: "time", label: "Time" },
];
const GOALS = [0, 15, 30, 45, 60, 90, 120];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TYPE_NAMES = [["message", "messages"], ["answer", "answers"], ["practice submission", "practice submissions"]];
const DAY_MS = 86400000;

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (date) => date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
const dateOfKey = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
const dayNumber = (key) => { const [y, m, d] = key.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY_MS); };
const mondayIndex = (date) => (date.getDay() + 6) % 7;
const plural = (n, [one, many]) => n + " " + (n === 1 ? one : many);
const longDate = (date) => date.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

const MILESTONES = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const FOCUS_GAP_MS = 15 * 60 * 1000;
const RHYTHM_MIN_ACTIONS = 10;
/** Fixed action-count thresholds for shades 1 to 4, so colours mean the same in every year and filter. */
const ACTION_LEVELS = [1, 6, 16, 31];
const levelOf = (value, thresholds) => thresholds.reduce((level, min) => (value >= min ? level + 1 : level), 0);
/** Active-minute thresholds for shades 1 to 4 when shading by time. Any activity is at least shade 1. */
const TIME_LEVELS = [0, 15, 45, 90];
const TIME_RANGES = ["under 15 min", "15–44 min", "45–89 min", "90+ min"];
/** Shade of one day: by action count, or by estimated active minutes. */
const dayLevel = (day, shade) => (!day ? 0 : shade === "time" ? levelOf(day.activeMs / 60000, TIME_LEVELS) : levelOf(day.total, ACTION_LEVELS));
const goalMet = (day, goal) => Boolean(goal && day && day.activeMs >= goal * 60000);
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
const clock = (ms) => { const d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
const activeText = (ms) => (ms >= 60000 ? "≈ " + duration(ms) + " active" : "under a minute active");

/**
 * Estimated active time. Within one session, the gap between two actions
 * counts when it is 15 minutes or less; longer gaps count as breaks. Spans
 * from sessions open at the same time are merged so they are not counted
 * twice. Returns sorted, non-overlapping [start, end] spans in ms.
 */
function activeSpans(events) {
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
function computeFacts(events, days, streak, graph) {
	const facts = [];
	if (!events.length) return facts;
	const sorted = events.slice().sort((a, b) => a[0] - b[0]);
	const now = new Date();
	const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayIndex(now)).getTime();
	const lastWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayIndex(now) - 7).getTime();

	// Active time: the same estimate the heatmap shows per day.
	let focus = 0, focusWeek = 0;
	for (const [start, end] of activeSpans(sorted)) {
		focus += end - start;
		if (end > weekStart) focusWeek += end - Math.max(start, weekStart);
	}
	if (focus >= 60000) facts.push({ label: "Active time", value: "≈ " + duration(focus),
		detail: focusWeek >= 60000 && focusWeek < focus ? duration(focusWeek) + " of it this week" : "Time between actions in a session, not counting breaks over 15 minutes" });

	// This week against last week.
	let thisWeek = 0, lastWeek = 0;
	for (const [at] of sorted) { if (at >= weekStart) thisWeek++; else if (at >= lastWeekStart) lastWeek++; }
	let weekDetail;
	if (lastWeek === 0) weekDetail = sorted[0][0] >= weekStart ? "Your first tracked week: this is the baseline to beat" : "Nothing last week, so every action is a comeback";
	else if (thisWeek > lastWeek) weekDetail = "Up " + number(thisWeek - lastWeek) + " on last week's " + number(lastWeek);
	else if (thisWeek === lastWeek) weekDetail = "Level with last week. One more puts you ahead";
	else weekDetail = number(lastWeek - thisWeek + 1) + " more to beat last week's " + number(lastWeek);
	facts.push({ label: "This week", value: plural(thisWeek, ["action", "actions"]), detail: weekDetail,
		progress: lastWeek ? Math.min(1, thisWeek / lastWeek) : undefined });

	// Answers and the next milestone.
	const answers = sorted.filter((e) => e[2] === 1).length;
	if (answers) {
		const next = MILESTONES.find((m) => m > answers);
		const previous = [...MILESTONES].reverse().find((m) => m <= answers) || 0;
		facts.push({ label: "Questions answered", value: number(answers),
			detail: next ? number(next - answers) + " more to reach " + number(next) : "Past every milestone on the list",
			progress: next ? (answers - previous) / (next - previous) : 1 });
	}

	// Words typed or dictated in messages, answers and practice (a rough count).
	const written = sorted.reduce((sum, e) => sum + (e[3] || 0), 0);
	if (written) {
		const pages = written / 300;
		facts.push({ label: "Words written", value: "≈ " + number(written),
			detail: pages >= 1 ? "About " + (pages >= 10 ? Math.round(pages) : pages.toFixed(1)) + " pages across messages, answers and practice" : "Typed or dictated in messages, answers and practice" });
		// The first of equally long answers wins.
		const longest = sorted.reduce((top, e) => (e[2] === 1 && (e[3] || 0) > (top ? top[3] || 0 : 0) ? e : top), null);
		if (longest && (longest[3] || 0) >= 20) facts.push({ label: "Longest answer", value: number(longest[3]) + " words",
			detail: "Answered on " + shortDate(new Date(longest[0])) });
	}

	// Knowledge graph size.
	// Knowledge graph size: one graph for the whole app, so not filtered.
	if (graph && graph.propositions) facts.push({ label: "Knowledge graph · all sessions", value: plural(graph.propositions, ["idea", "ideas"]),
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
		facts.push({ label: "Your rhythm", value: persona, detail: "Most active around " + pad(peakHour) + ":00, and on " + fullDays[peakDay] });
	}

	// Consistency over the last 30 days.
	const today = dayNumber(keyOf(now));
	let recent = 0;
	for (const key of days.keys()) { const n = dayNumber(key); if (n > today - 30 && n <= today) recent++; }
	const first = new Date(sorted[0][0]);
	const since = today - dayNumber(keyOf(first));
	facts.push({ label: "Last 30 days", value: recent + " of 30 active",
		detail: since === 0 ? "You started today" : "Learning here for " + plural(since + 1, ["day", "days"]) + ", since " + shortDate(first),
		progress: recent / 30 });

	// Streak record.
	if (streak.current > 0) facts.push({ label: "Streak record",
		value: streak.current >= streak.longest ? "Personal best" : plural(streak.longest - streak.current + 1, ["day", "days"]) + " to go",
		detail: streak.current >= streak.longest ? "This " + streak.current + "-day streak is your longest so far" : "Keep going to beat your record of " + plural(streak.longest, ["day", "days"]) });

	// Honest signals.
	const graded = sorted.filter((e) => e[4] === 1 || e[4] === 2).length;
	const correct = sorted.filter((e) => e[4] === 1).length;
	if (graded >= 3) facts.push({ label: "Multiple-choice checks", value: Math.round((correct / graded) * 100) + "% correct",
		detail: "Across " + plural(graded, ["check", "checks"]), progress: correct / graded });
	const unknown = sorted.filter((e) => e[4] === 3).length;
	if (unknown) facts.push({ label: "Honest gaps", value: unknown + "× “I don’t know”",
		detail: "Each one shows the teacher exactly where to start" });
	return facts;
}

function readPref(name, fallback) {
	try { return localStorage.getItem("activity-heatmap:" + name) || fallback; } catch { return fallback; }
}
function writePref(name, value) {
	try { localStorage.setItem("activity-heatmap:" + name, value); } catch { /* preference only */ }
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
	addActiveTime(activeSpans(filtered), days);
	return { days, filtered };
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

function mountHeatmap(ctx, container, signal) {
	let alive = !signal.aborted;
	let data = null;
	let loadError = null;
	let year = new Date().getFullYear();
	let filter = readPref("filter", "all");
	let color = readPref("color", "emerald");
	let shade = SHADES.some((x) => x.key === readPref("shade", "")) ? readPref("shade", "") : "actions";
	let goal = GOALS.includes(Number(readPref("goal", "0"))) ? Number(readPref("goal", "0")) : 0;
	let selected = null;
	let focusKey = null;
	let renderedDay = keyOf(new Date());
	// Preferences the learner changed in this view; a late initial read must not undo them.
	const touched = new Set();

	const root = el("div", "lh-heatmap", undefined, container);
	const applyColor = () => {
		const chosen = COLORS.find((c) => c.key === color) || COLORS[0];
		root.style.setProperty("--hm-accent", chosen.value);
	};
	applyColor();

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

	const shadeGroup = el("div", "hm-segments", undefined, toolbar);
	shadeGroup.setAttribute("role", "group"); shadeGroup.setAttribute("aria-label", "Shade days by");
	el("span", "hm-segment-label", "Shade by", shadeGroup);
	const shadeButtons = SHADES.map((x) => {
		const b = el("button", "hm-segment", x.label, shadeGroup); b.type = "button";
		b.addEventListener("click", () => { shade = x.key; savePref("shade", shade); render(); });
		return [x.key, b];
	});

	const goalLabel = el("label", "hm-goal-pick", undefined, toolbar);
	el("span", undefined, "Daily goal", goalLabel);
	const goalSelect = el("select", "hm-select", undefined, goalLabel);
	for (const value of GOALS) {
		const option = el("option", undefined, value ? value + " min" : "Off", goalSelect);
		option.value = String(value);
	}
	goalSelect.addEventListener("change", () => { goal = Number(goalSelect.value) || 0; savePref("goal", goal); render(); });

	const swatches = el("div", "hm-swatches", undefined, toolbar);
	swatches.setAttribute("role", "group"); swatches.setAttribute("aria-label", "Heatmap colour");
	const swatchButtons = COLORS.map((c) => {
		const b = el("button", "hm-swatch", undefined, swatches); b.type = "button";
		b.style.background = c.value; b.title = c.label; b.setAttribute("aria-label", c.label + " colour");
		b.addEventListener("click", () => { color = c.key; savePref("color", color); applyColor(); syncControls(); });
		return [c.key, b];
	});

	const prefNote = el("p", "hm-note", undefined, root); prefNote.hidden = true;
	prefNote.setAttribute("role", "status");
	const status = el("div", "hm-status", undefined, root);
	status.setAttribute("role", "status");
	const body = el("div", "hm-body", undefined, root);
	const tooltip = el("div", "hm-tooltip", undefined, root); tooltip.hidden = true;
	tooltip.setAttribute("aria-hidden", "true");

	prev.addEventListener("click", () => { year--; selected = null; render(); });
	next.addEventListener("click", () => { year++; selected = null; render(); });
	todayBtn.addEventListener("click", () => { year = new Date().getFullYear(); selected = keyOf(new Date()); focusKey = selected; render(); });

	function setFilter(key) { filter = key; savePref("filter", filter); selected = null; render(); }

	function syncControls() {
		yearLabel.textContent = String(year);
		next.disabled = year >= new Date().getFullYear();
		for (const [key, b] of segmentButtons) b.setAttribute("aria-pressed", String(key === filter));
		for (const [key, b] of swatchButtons) b.setAttribute("aria-pressed", String(key === color));
		for (const [key, b] of shadeButtons) b.setAttribute("aria-pressed", String(key === shade));
		goalSelect.value = String(goal);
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
		renderedDay = keyOf(new Date());
		const hadGridFocus = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest(".hm-grid"));
		tooltip.hidden = true;
		body.replaceChildren();
		const { days, filtered } = aggregateDays(data, filter);
		const todayKey = renderedDay;
		const yearDays = [...days.entries()].filter(([key]) => key.startsWith(year + "-"));
		const yearTotal = yearDays.reduce((sum, [, day]) => sum + day.total, 0);
		const best = yearDays.reduce((top, entry) => (!top || entry[1].total > top[1].total ? entry : top), null);
		const streak = streaksOf(days, dayNumber(todayKey));

		if (loadError) showStatus("Couldn't refresh your activity, so this may be out of date. " + loadError, "Try again", () => load());
		else if (!data.events.length) showStatus("No activity yet. Answer a question in a session and it will show up here.");
		else if (!filtered.length) {
			const label = (FILTERS.find((f) => f.key === filter) || FILTERS[0]).label;
			showStatus("No " + label + " activity yet.", "Show all sessions", () => setFilter("all"));
		} else showStatus("");

		// Stat tiles
		const tiles = el("div", "hm-tiles", undefined, body);
		tile(tiles, "Current streak", plural(streak.current, ["day", "days"]),
			streak.current === 0 ? "Study today to start one" : streak.doneToday ? "Today is done" : "Study today to keep it");
		tile(tiles, "Longest streak", plural(streak.longest, ["day", "days"]));
		tile(tiles, "Active days in " + year, String(yearDays.length));
		tile(tiles, "Actions in " + year, String(yearTotal),
			yearDays.length ? "≈ " + Math.round(yearTotal / yearDays.length) + " per active day" : undefined);
		if (goal) {
			const today = days.get(todayKey);
			const done = today ? minutes(today.activeMs) : 0;
			const metDays = yearDays.filter(([, day]) => goalMet(day, goal)).length;
			const box = tile(tiles, "Today's goal", done + " of " + goal + " min",
				(goalMet(today, goal) ? "Met today · " : "") + "Met on " + plural(metDays, ["day", "days"]) + " in " + year);
			box.classList.add("hm-goal-tile");
			const track = el("div", "hm-progress", undefined, box);
			track.setAttribute("role", "progressbar");
			track.setAttribute("aria-label", "Today's goal");
			track.setAttribute("aria-valuemin", "0"); track.setAttribute("aria-valuemax", String(goal));
			track.setAttribute("aria-valuenow", String(Math.min(done, goal)));
			el("div", "hm-progress-fill", undefined, track).style.width = Math.round(Math.min(1, done / goal) * 100) + "%";
		}
		tile(tiles, "Best day in " + year, best ? String(best[1].total) : "–",
			best ? dateOfKey(best[0]).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : undefined);

		// Heatmap grid. One day is in the tab order; arrow keys move between days.
		const card = el("div", "hm-card", undefined, body);
		const scroller = el("div", "hm-scroller", undefined, card);
		const grid = el("div", "hm-grid", undefined, scroller);
		grid.setAttribute("role", "group");
		grid.setAttribute("aria-label", "Activity in " + year + ". Use the arrow keys to move between days and Enter to open one.");
		[0, 2, 4].forEach((row) => {
			const label = el("div", "hm-weekday", WEEKDAYS[row], grid);
			label.style.gridRow = String(row + 2); label.style.gridColumn = "1";
			label.setAttribute("aria-hidden", "true");
		});
		const first = new Date(year, 0, 1);
		const offset = mondayIndex(first);
		const firstKey = keyOf(first), lastKey = keyOf(new Date(year, 11, 31));
		const inYear = (key) => key && key >= firstKey && key <= lastKey;
		const tabKey = inYear(focusKey) ? focusKey : inYear(selected) ? selected : inYear(todayKey) ? todayKey : firstKey;
		let lastMonthColumn = -10;
		for (let cursor = new Date(first); cursor.getFullYear() === year; cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)) {
			const dayOfYear = Math.round((Date.UTC(year, cursor.getMonth(), cursor.getDate()) - Date.UTC(year, 0, 1)) / DAY_MS);
			const column = Math.floor((dayOfYear + offset) / 7) + 2;
			const row = mondayIndex(cursor) + 2;
			const key = keyOf(cursor);
			if (cursor.getDate() === 1 && column - lastMonthColumn >= 3) {
				const month = el("div", "hm-month", MONTHS[cursor.getMonth()], grid);
				month.style.gridRow = "1"; month.style.gridColumn = column + " / span 3";
				month.setAttribute("aria-hidden", "true");
				lastMonthColumn = column;
			}
			const day = days.get(key);
			const total = day ? day.total : 0;
			const cell = el("div", "hm-cell hm-l" + dayLevel(day, shade), undefined, grid);
			if (goalMet(day, goal)) cell.classList.add("hm-goal-met");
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

		const legend = el("div", "hm-legend", undefined, card);
		el("span", undefined, shade === "time" ? "Active time per day" : "Actions per day", legend);
		const ranges = ["0", ...(shade === "time" ? TIME_RANGES : levelRanges(ACTION_LEVELS))];
		for (let level = 0; level <= 4; level++) {
			const item = el("span", "hm-legend-item", undefined, legend);
			el("span", "hm-cell hm-l" + level, undefined, item).setAttribute("aria-hidden", "true");
			el("span", undefined, ranges[level], item);
		}
		if (goal) {
			const item = el("span", "hm-legend-item hm-legend-goal", undefined, legend);
			el("span", "hm-cell hm-l0 hm-goal-met", undefined, item).setAttribute("aria-hidden", "true");
			el("span", undefined, "goal met", item);
		}

		const describeDay = (key) => {
			const day = days.get(key);
			const date = longDate(dateOfKey(key));
			if (!day) return [date, key > todayKey ? "Hasn't happened yet" : "No activity"];
			const lines = [date, plural(day.total, ["action", "actions"]) + " · " + activeText(day.activeMs)];
			if (goal) lines.push(goalMet(day, goal) ? "Daily goal met" : minutes(day.activeMs) + " of " + goal + " min goal");
			return lines;
		};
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
					+ (day.last > day.first ? " · first action " + clock(day.first) + ", last " + clock(day.last) : " · at " + clock(day.first))
					+ (goal ? (goalMet(day, goal) ? " · daily goal met" : " · " + minutes(day.activeMs) + " of " + goal + " min goal") : ""), detail);
				const list = el("div", "hm-sessions", undefined, detail);
				for (const [sessionIndex, count] of [...day.sessions.entries()].sort((a, b) => b[1] - a[1])) {
					const session = data.sessions[sessionIndex];
					const row = el("button", "hm-session", undefined, list); row.type = "button";
					el("span", "hm-session-kind", session.kind === "practice" ? "Practice" : "Teaching", row);
					el("span", "hm-session-title", session.title, row);
					el("span", "hm-session-count", plural(count, ["action", "actions"]), row);
					row.addEventListener("click", () => ctx.app.openSession(session.id));
				}
			}
		}

		// Facts about the learner (all time, for the chosen session type)
		const facts = computeFacts(filtered, days, streak, data.graph);
		if (facts.length) {
			const about = el("section", "hm-about", undefined, body);
			const heading = el("div", "hm-about-head", undefined, about);
			el("h3", "hm-card-title", "About you", heading);
			el("span", "hm-muted", "All time" + (filter === "all" ? "" : " · " + (FILTERS.find((f) => f.key === filter) || FILTERS[0]).label + " sessions") + " · updates as you study", heading);
			const factGrid = el("div", "hm-facts", undefined, about);
			for (const fact of facts) {
				const box = el("div", "hm-fact", undefined, factGrid);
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
		const weekdayTotals = new Array(7).fill(0), hourTotals = new Array(24).fill(0);
		for (const [key, day] of yearDays) {
			weekdayTotals[mondayIndex(dateOfKey(key))] += day.total;
			day.hours.forEach((n, hour) => { hourTotals[hour] += n; });
		}
		const charts = el("div", "hm-charts", undefined, body);
		bars(charts, "By weekday · " + year, WEEKDAYS, weekdayTotals, (i, n) => WEEKDAYS[i] + ": " + plural(n, ["action", "actions"]));
		bars(charts, "By hour of day · " + year, hourTotals.map((_, hour) => (hour % 6 === 0 ? pad(hour) : "")), hourTotals,
			(hour, n) => pad(hour) + ":00–" + pad(hour) + ":59: " + plural(n, ["action", "actions"]));

		el("p", "hm-footnote", "An action is a message you sent, a question you answered, or a practice submission. Shades use fixed counts (or fixed minutes when shading by time), so they mean the same in every year. The daily goal counts active time in the sessions shown. Active time is estimated: within a session, gaps of up to 15 minutes between actions count, longer gaps count as breaks.", body);
	}

	// Preferences: the plugin's backend file is the saved copy; localStorage only
	// gives the first paint. Saves go one at a time and send only what changed.
	let saveQueue = Promise.resolve();
	function savePref(field, value) {
		touched.add(field);
		writePref(field, value);
		saveQueue = saveQueue.then(() => ctx.call("setPrefs", { [field]: value })).then(
			() => { if (alive) prefNote.hidden = true; },
			() => {
				if (!alive) return;
				prefNote.replaceChildren();
				prefNote.hidden = false;
				el("span", undefined, "Couldn't save that choice, so it only lasts until you close this page. ", prefNote);
				const retry = el("button", "hm-link", "Try again", prefNote); retry.type = "button";
				retry.addEventListener("click", () => savePref(field, { color, filter, shade, goal }[field]));
			});
	}
	async function loadPrefs() {
		try {
			const prefs = await ctx.call("getPrefs", {});
			if (!alive || !prefs) return;
			if (!touched.has("color") && prefs.color) color = prefs.color;
			if (!touched.has("filter") && prefs.filter) filter = prefs.filter;
			if (!touched.has("shade") && SHADES.some((x) => x.key === prefs.shade)) shade = prefs.shade;
			if (!touched.has("goal") && GOALS.includes(prefs.goal)) goal = prefs.goal;
			applyColor(); render();
		} catch { /* keep defaults */ }
	}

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
	const RELOAD_ON = ["turn-settled", "chats-changed", "record-changed", "activity-changed"];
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
	loadPrefs().then(load);

	let torn = false;
	const teardown = () => {
		if (torn) return;
		torn = true; alive = false;
		clearTimeout(reloadTimer); clearTimeout(midnightTimer);
		document.removeEventListener("visibilitychange", onVisible);
		offEvent(); offResync();
		root.remove();
	};
	signal.addEventListener("abort", teardown, { once: true });
	return teardown;
}

export function activate(ctx) {
	ctx.registerView({
		id: "heatmap",
		name: "Activity",
		mount: (container, signal) => mountHeatmap(ctx, container, signal),
	});
	ctx.registerAction({ id: "open", name: "Activity heatmap", icon: ICON, run: () => ctx.app.openView("heatmap") });
	ctx.placeAction({ id: "sidebar-open", actionId: "open", location: "sidebar" });
	ctx.placeAction({ id: "graph-open", actionId: "open", location: "graph" });
}

// Pure helpers, exported for the tests in tests/. The app only calls activate.
export { dayLevel, goalMet, TIME_LEVELS, activeSpans, addActiveTime, aggregateDays, computeFacts, streaksOf, levelOf, levelRanges, ACTION_LEVELS, keyOf, dayNumber };
