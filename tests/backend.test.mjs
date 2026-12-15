import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { classify, sessionEvents } = createRequire(import.meta.url)("../dist/backend.cjs");
const AT = "2026-12-14T15:00:00.000Z";
const MS = Date.parse(AT);

test("learner messages count with their words", () => {
	assert.deepEqual(classify({ role: "user", content: [{ type: "text", text: "why does this work" }], timestamp: MS }), [MS, 0, 4, 0]);
});

test("native question answers use answeredAt, words and outcome", () => {
	const row = classify({ role: "toolResult", toolName: "quiz", timestamp: 1,
		details: { kind: "quiz", answeredAt: AT, correct: true, thinking: "two words", answers: [], dontKnow: false, questionText: "q" } });
	assert.deepEqual(row, [MS, 1, 2, 1]);
	assert.equal(classify({ role: "toolResult", toolName: "ask_user_question", details: { kind: "ask", answeredAt: AT, dontKnow: true } })[3], 3);
});

test("an unrelated tool result with answeredAt is not an answer", () => {
	assert.equal(classify({ role: "toolResult", toolName: "read_file", timestamp: MS, details: { answeredAt: AT } }), null);
});

test("dismissed and error results are ignored", () => {
	assert.equal(classify({ role: "toolResult", toolName: "quiz", details: { kind: "quiz", answeredAt: AT, dismissed: true } }), null);
	assert.equal(classify({ role: "toolResult", toolName: "quiz", isError: true, details: { kind: "quiz", answeredAt: AT } }), null);
	assert.equal(classify({ role: "toolResult", toolName: "x", details: { kind: "plugin-question-cancelled", reason: "dismissed" } }), null);
});

test("plugin question answers count, with plain-text answers as words", () => {
	const base = { role: "toolResult", toolName: "some_plugin_tool", timestamp: 1 };
	const text = classify({ ...base, details: { kind: "plugin-question", questionId: "q1", answeredAt: AT, answer: "one two three four five", thinking: "six seven" } });
	assert.deepEqual(text, [MS, 1, 7, 0]);
	// Structured answers count as an action but their contents are not guessed to be prose.
	const structured = classify({ ...base, details: { kind: "plugin-question", questionId: "q2", answeredAt: AT, answer: { steps: ["a b c"] }, grading: { correct: true } } });
	assert.deepEqual(structured, [MS, 1, 0, 0]);
});

test("native and plugin practice submissions each count once", () => {
	assert.deepEqual(classify({ role: "custom", customType: "practice-thinking", timestamp: MS, details: { text: "a b c" } }), [MS, 2, 3, 0]);
	const plugin = classify({ role: "custom", customType: "plugin-problem-submission", timestamp: 5,
		details: { kind: "plugin-problem-submission", problemId: "p", submission: { x: 1 }, thinking: "I tried this", submittedAt: AT } });
	assert.deepEqual(plugin, [MS, 2, 3, 0]);
	assert.equal(classify({ role: "custom", customType: "plugin-problem-submission", timestamp: 5, details: { kind: "other" } }), null);
});

test("background output and bad timestamps are ignored", () => {
	assert.equal(classify({ role: "assistant", content: "hi", timestamp: MS }), null);
	assert.equal(classify({ role: "custom", customType: "probe-handoff", timestamp: MS }), null);
	assert.equal(classify({ role: "user", content: "hi", timestamp: Number.NaN }), null);
	assert.equal(classify({ role: "user", content: "hi", timestamp: 9e15 }), null);
	assert.equal(classify(null), null);
});

test("a message saved twice with the same id counts once", () => {
	const message = { id: "m1", role: "user", content: "hello", timestamp: MS };
	assert.equal(sessionEvents({ messages: [message, { ...message }, { id: "m2", role: "user", content: "again", timestamp: MS + 1 }] }, 0).length, 2);
});
