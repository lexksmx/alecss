// ALECSS from code: read the pages, write the CSS they need.
import { readFile } from "node:fs/promises";

import { createGenerator } from "@unocss/core";
import fg from "fast-glob";

import alecss, { breakpoints, tones } from "./preset.js";

export { alecss, breakpoints, tones };

const baseUrl = new URL("./base.css", import.meta.url);

// The fixed part: theme tokens, element defaults and components.
export async function baseCss() {
	return (await readFile(baseUrl, "utf8")).trim();
}

let generator;
async function getGenerator() {
	generator ??= await createGenerator({ presets: [alecss()] });
	return generator;
}

// The utilities that a piece of text (HTML, Astro, JSX…) uses, inside @layer utilities.
export async function utilitiesCss(content) {
	const uno = await getGenerator();
	const { css } = await uno.generate(content, { preflights: false });
	const body = joinSameSelector(css.replace(/\/\*\s*layer:[^*]*\*\/\s*/g, "").trim());
	return body ? `@layer utilities{\n${body}\n}` : "";
}

// A family with one class comes out as its reader and its value under the same selector, one after the other:
// they become one rule. UnoCSS writes one rule per line, a selector list one selector per line.
function joinSameSelector(css) {
	const out = [];
	let pending = [];
	for (const line of css.split("\n")) {
		if (line === "}" || (line.startsWith("@") && line.endsWith("{"))) {
			out.push(line);
			continue;
		}
		const open = line.indexOf("{");
		if (open === -1) {
			pending.push(line);
			continue;
		}
		const selector = [...pending, line.slice(0, open)].join("\n");
		const body = line.slice(open + 1, -1);
		pending = [];
		const last = out.at(-1);
		if (typeof last === "object" && last.selector === selector) last.body += body;
		else out.push({ selector, body });
	}
	return out.map((rule) => (typeof rule === "object" ? `${rule.selector}{${rule.body}}` : rule)).join("\n");
}

// The files a list of globs names, read and joined.
export async function readContent(globs, { cwd = process.cwd(), ignore = [] } = {}) {
	const files = await fg(globs, { cwd, onlyFiles: true, absolute: true, ignore: ["**/node_modules/**", ...ignore] });
	const texts = await Promise.all(files.map((file) => readFile(file, "utf8").catch(() => "")));
	return { files, content: texts.join("\n") };
}

// The whole stylesheet of a project: the base, then the utilities its files use.
export async function build({ content = "", base = true } = {}) {
	const parts = [base ? await baseCss() : "", await utilitiesCss(content)].filter(Boolean);
	return `${parts.join("\n\n")}\n`;
}
