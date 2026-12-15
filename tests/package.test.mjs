import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { buildZip, packageEntries } from "../scripts/package.mjs";

/** Reads a ZIP's central directory back: name, method, flags and the unpacked bytes. */
function readZip(zip) {
	const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
	const count = zip.readUInt16LE(end + 10);
	let cursor = zip.readUInt32LE(end + 16);
	const out = [];
	for (let i = 0; i < count; i++) {
		assert.equal(zip.readUInt32LE(cursor), 0x02014b50);
		const flags = zip.readUInt16LE(cursor + 8), method = zip.readUInt16LE(cursor + 10), size = zip.readUInt32LE(cursor + 24);
		const compressed = zip.readUInt32LE(cursor + 20), nameLength = zip.readUInt16LE(cursor + 28), offset = zip.readUInt32LE(cursor + 42);
		const name = zip.subarray(cursor + 46, cursor + 46 + nameLength).toString("utf8");
		const from = offset + 30 + zip.readUInt16LE(offset + 26) + zip.readUInt16LE(offset + 28);
		const data = inflateRawSync(zip.subarray(from, from + compressed));
		assert.equal(data.length, size);
		out.push({ name, method, flags, attrs: zip.readUInt32LE(cursor + 38), data });
		cursor += 46 + nameLength;
	}
	return out;
}

test("the release ZIP holds only the built files, in the layout the plugin list installs", () => {
	const manifest = JSON.parse(readFileSync(new URL("../dist/manifest.json", import.meta.url), "utf8"));
	const entries = readZip(buildZip(packageEntries()));
	assert.deepEqual(entries.map((e) => e.name), ["backend.cjs", "main.js", "manifest.json", "styles.css"].map((f) => manifest.id + "/dist/" + f));
	for (const entry of entries) {
		assert.equal(entry.method, 8);
		assert.equal(entry.flags & ~0x080e, 0, "no flags the app refuses");
		assert.equal(entry.attrs, 0, "plain files, no links");
		assert.ok(!entry.name.split("/").includes("data"), "never plugin data");
		assert.deepEqual(entry.data, readFileSync(new URL("../dist/" + entry.name.split("/").pop(), import.meta.url)));
	}
});
