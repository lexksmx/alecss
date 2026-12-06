#!/usr/bin/env node
// alecss "<files>"… -o <output.css> [--css <project.css>] [--watch] [--no-base] [--min]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import chokidar from "chokidar";

import { catalog, catalogFiles } from "../src/catalog.js";
import { build, readContent, themeStarter, themeTones, unknownClasses } from "../src/index.js";

const args = process.argv.slice(2);
const help = `Usage: alecss init [file] [--force]   write a starter file with every token (default: theme.css)
       alecss "<files>"… -o <output.css> [--css <project.css>] [--watch] [--no-base] [--keep <parts>] [--min]
       alecss catalog [folder]               write the class list for editor autocomplete (default: alecss-editor)

  "<files>"   pages to read, as globs: "src/**/*.astro" "public/*.html"
  -o          the CSS file to write
  --css       your own CSS file: its @theme{} changes the tokens, the rest goes in @layer layout
  --watch     write it again each time a page changes
  --no-base   only the utilities, without the theme and base styles
  --keep      base parts to write even if no page seems to use them: --keep input,select,table (or all)
  --min       no line breaks and no last ; (about 4% smaller)`;

if (args[0] === "init") {
	const target = path.resolve(args.find((arg, index) => index > 0 && !arg.startsWith("-")) ?? "theme.css");
	if (!args.includes("--force") && (await readFile(target).then(() => true, () => false))) {
		console.error(`[alecss] ${path.relative(process.cwd(), target)} already exists (--force replaces it)`);
		process.exit(1);
	}
	await mkdir(path.dirname(target), { recursive: true });
	await writeFile(target, await themeStarter());
	console.log(`[alecss] ${path.relative(process.cwd(), target)} written. Use it with: alecss "<files>" --css ${path.relative(process.cwd(), target)} -o <output.css>`);
	process.exit(0);
}

if (args[0] === "catalog") {
	const folder = path.resolve(args.find((arg, index) => index > 0 && !arg.startsWith("-")) ?? "alecss-editor");
	const files = catalogFiles(await catalog());
	await mkdir(folder, { recursive: true });
	await writeFile(path.join(folder, "classes.css"), files.css);
	await writeFile(path.join(folder, "html-data.json"), files.json);
	console.log(`[alecss] ${files.count.base} classes (${files.count.all} with variants) written in ${path.relative(process.cwd(), folder) || "."}: classes.css and html-data.json`);
	console.log('  VS Code: "html.customData": ["' + path.relative(process.cwd(), path.join(folder, "html-data.json")) + '"]');
	process.exit(0);
}

if (!args.length || args.includes("-h") || args.includes("--help")) {
	console.log(help);
	process.exit(args.length ? 0 : 1);
}

const outputIndex = args.findIndex((arg) => arg === "-o" || arg === "--output");
const output = outputIndex === -1 ? undefined : args[outputIndex + 1];
const cssIndex = args.indexOf("--css");
const keepIndex = args.indexOf("--keep");
const own = cssIndex === -1 ? undefined : args[cssIndex + 1];
const globs = args.filter((arg, index) => !arg.startsWith("-") && ![outputIndex, cssIndex, keepIndex].some((flag) => flag !== -1 && index === flag + 1));
const watch = args.includes("--watch");
const base = !args.includes("--no-base");
const minify = args.includes("--min");
const keep = keepIndex === -1 ? [] : (args[keepIndex + 1] ?? "").split(",").filter(Boolean);

if (!output || !globs.length) {
	console.error(help);
	process.exit(1);
}

const outputPath = path.resolve(output);

async function write() {
	const { files, content } = await readContent(globs, { ignore: [outputPath] });
	const ownCss = own ? await readFile(own, "utf8") : "";
	const css = await build({ content, base, minify, keep, css: ownCss });
	await mkdir(path.dirname(outputPath), { recursive: true });
	await writeFile(outputPath, css);
	const unknown = await unknownClasses(content, { extraTones: themeTones(ownCss) });
	if (unknown.length) console.warn(`[alecss] ${unknown.length} class(es) look like ALECSS but match no rule (typo?): ${unknown.join(" ")}`);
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
	const folders = [...new Set([...globs.map(watchedFolder), ...(own ? [own] : [])])];
	chokidar
		.watch(folders, { ignoreInitial: true, ignored: (file) => path.resolve(file) === outputPath || file.includes("node_modules") })
		.on("all", () => {
			clearTimeout(timer);
			timer = setTimeout(() => write().catch((error) => console.error("[alecss]", error)), 100);
		});
	console.log(`[alecss] watching ${folders.join(", ")}`);
}
