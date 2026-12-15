// Builds the release ZIP that LearnHarness's community plugin list installs:
//   activity-heatmap-<version>.zip
//     activity-heatmap/dist/manifest.json, main.js, backend.cjs, styles.css
// Only dist/ goes in. Nothing from data/ (your saved settings) or the repo.
// Usage: npm run package  (writes to release/). No dependencies.
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const manifest = JSON.parse(readFileSync(join(dist, "manifest.json"), "utf8"));
const outDir = process.argv[2] || join(root, "release");

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});
const crc32 = (buf) => {
	let c = 0xffffffff;
	for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
};

/** A plain ZIP (deflate, no links, no ZIP64), as the plugin list requires. */
export function buildZip(entries) {
	const locals = [], centrals = [];
	let offset = 0;
	const DOS_TIME = 0, DOS_DATE = (2026 - 1980) << 9 | 1 << 5 | 1; // fixed date, so builds are repeatable
	for (const { name, data } of entries) {
		const nameBuf = Buffer.from(name, "utf8");
		const packed = deflateRawSync(data, { level: 9 });
		const crc = crc32(data);
		const local = Buffer.alloc(30);
		local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
		local.writeUInt16LE(DOS_TIME, 10); local.writeUInt16LE(DOS_DATE, 12); local.writeUInt32LE(crc, 14);
		local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
		locals.push(local, nameBuf, packed);
		const central = Buffer.alloc(46);
		central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8);
		central.writeUInt16LE(8, 10); central.writeUInt16LE(DOS_TIME, 12); central.writeUInt16LE(DOS_DATE, 14); central.writeUInt32LE(crc, 16);
		central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28);
		central.writeUInt32LE(0, 38); central.writeUInt32LE(offset, 42);
		centrals.push(central, nameBuf);
		offset += 30 + nameBuf.length + packed.length;
	}
	const centralSize = centrals.reduce((sum, b) => sum + b.length, 0);
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
	end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(offset, 16);
	return Buffer.concat([...locals, ...centrals, end]);
}

export function packageEntries() {
	const files = readdirSync(dist).filter((name) => statSync(join(dist, name)).isFile()).sort();
	return files.map((name) => ({ name: manifest.id + "/dist/" + name, data: readFileSync(join(dist, name)) }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	mkdirSync(outDir, { recursive: true });
	const file = join(outDir, manifest.id + "-" + manifest.version + ".zip");
	writeFileSync(file, buildZip(packageEntries()));
	console.log("Wrote " + file + " for release tag v" + manifest.version);
}
