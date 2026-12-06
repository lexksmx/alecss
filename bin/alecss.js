#!/usr/bin/env node
// alecss "<files>"… -o <output.css> [--watch] [--no-base]
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import chokidar from "chokidar";

import { build, readContent } from "../src/index.js";

const args = process.argv.slice(2);
const help = `Usage: alecss "<files>"… -o <output.css> [--watch] [--no-base]

  "<files>"   pages to read, as globs: "src/**/*.astro" "public/*.html"
  -o          the CSS file to write
  --watch     write it again each time a page changes
  --no-base   only the utilities, without the theme and base styles`;

if (!args.length || args.includes("-h") || args.includes("--help")) {
	console.log(help);
	process.exit(args.length ? 0 : 1);
}

const outputIndex = args.findIndex((arg) => arg === "-o" || arg === "--output");
const output = outputIndex === -1 ? undefined : args[outputIndex + 1];
const globs = args.filter((arg, index) => !arg.startsWith("-") && index !== outputIndex + 1);
const watch = args.includes("--watch");
const base = !args.includes("--no-base");

if (!output || !globs.length) {
	console.error(help);
	process.exit(1);
}

const outputPath = path.resolve(output);

async function write() {
	const { files, content } = await readContent(globs, { ignore: [outputPath] });
	const css = await build({ content, base });
	await mkdir(path.dirname(outputPath), { recursive: true });
	await writeFile(outputPath, css);
	console.log(`[alecss] ${path.relative(process.cwd(), outputPath)} from ${files.length} files`);
}

// The folder each glob starts from: "src/pages/home/**/*.astro" is watched from src/pages/home.
function watchedFolder(glob) {
	const parts = glob.split("/");
	const index = parts.findIndex((part) => /[*?[\]{}()!]/.test(part));
	const folder = (index === -1 ? parts.slice(0, -1) : parts.slice(0, index)).join("/");
	return folder || ".";
}

try {
	await write();
} catch (error) {
	console.error("[alecss]", error);
	process.exit(1);
}

if (watch) {
	let timer;
	const folders = [...new Set(globs.map(watchedFolder))];
	chokidar
		.watch(folders, { ignoreInitial: true, ignored: (file) => path.resolve(file) === outputPath || file.includes("node_modules") })
		.on("all", () => {
			clearTimeout(timer);
			timer = setTimeout(() => write().catch((error) => console.error("[alecss]", error)), 100);
		});
	console.log(`[alecss] watching ${folders.join(", ")}`);
}
