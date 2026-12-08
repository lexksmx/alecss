// ALECSS from code: read the pages, write the CSS they need.
import { readFile } from "node:fs/promises";

import { createGenerator } from "@unocss/core";
import fg from "fast-glob";

import { classPrefixes } from "./catalog.js";
import alecss, { breakpoints, tones } from "./preset.js";

export { alecss, breakpoints, tones };

const baseUrl = new URL("./base.css", import.meta.url);

// A class name used as a word: "container" in class="container md:gp-8" or in a string of a script.
const word = (name) => new RegExp(`(?:^|[\\s"'\`{])${name}(?=[\\s"'\`}]|$)`);
const type = (names) => new RegExp(`type=["']?(?:${names})\\b|\\[type=(?:${names})\\]`);
const tag = (names) => new RegExp(`<(?:${names})[\\s>/]`);

// Which parts of base.css a project needs. Parts not listed here (theme, core, core-end, motion) always go out.
const uses = {
	mark: [tag("mark")],
	subsup: [tag("sub|sup")],
	date: [type("date|time|datetime-local|month|week")],
	code: [tag("code|kbd|samp")],
	blockquote: [tag("blockquote")],
	pre: [tag("pre")],
	table: [tag("table"), word("table")],
	label: [tag("label")],
	input: [tag("input|textarea|select")],
	textarea: [tag("textarea")],
	select: [tag("select")],
	check: [type("checkbox|radio")],
	range: [type("range")],
	search: [type("search")],
	fieldset: [tag("fieldset|legend")],
	container: [word("container")],
	button: [tag("button"), type("button|reset|submit"), word("button")],
	filesel: [type("file")],
	details: [tag("details")],
	progress: [tag("progress")],
	meter: [tag("meter")],
	busy: [/aria-busy/],
	skl: [word("skl")],
	breadcrumb: [word("breadcrumb")],
	pagination: [word("pagination")],
	popover: [/popover/],
	dialog: [tag("dialog")],
	// the drawn marks of checkboxes, radios and summaries
	marks: [type("checkbox|radio"), tag("details")],
	// the size of the .svg sprites and of those marks
	svg: [word("svg"), type("checkbox|radio"), tag("details")],
	disabled: [/disabled/],
	// optional chunks inside a part
	"fz-h": [/fz-h[1-6]/],
	readonly: [/read-?only/i],
	valid: [/aria-?invalid/i],
	xs: [word("xs")],
	sm: [word("sm")],
	h4: [tag("h4")],
	"summary-button": [/<summary[\s\S]{0,300}?\bbutton\b/],
	modal: [word("modal")],
	icons: [/\bicon\b/],
	shadow: [/(?<![\w-])bs-/],
	translate: [/tl[xy]-/],
	gradient: [/(?<![\w-])(?:bi|mi)-(?:t|r|b|l|\d)/],
	...Object.fromEntries(["sp", "pu", "bo", "fi", "su", "sh", "be"].map((name) => [`an-${name}`, [new RegExp(`(?<![\\w-])an-${name}(?![\\w-])`)]])),
	"toggle-popover": [/toggle-popover/],
};

let cache;
async function baseParts() {
	if (cache) return cache;
	const text = await readFile(baseUrl, "utf8");
	const pieces = text.split(/^\/\*@ (\S+) (\S+) \*\/\n/m).slice(1);
	const list = [];
	for (let i = 0; i < pieces.length; i += 3) list.push({ name: pieces[i], layer: pieces[i + 1], css: pieces[i + 2].trim() });
	return (cache = list);
}

// Comments and the indentation of the source go; the CSS stays the same.
const squeeze = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^[ \t]+/gm, "").replace(/\n{2,}/g, "\n").trim();

// The fixed part: theme tokens, element defaults and components. With content, only the parts it uses.
export async function baseCss(content, { keep = [] } = {}) {
	const used = (name) => {
		if (name === "overlay") return used("popover") || used("dialog");
		return !uses[name] || content === undefined || keep.includes("all") || keep.includes(name) || uses[name].some((test) => test.test(content));
	};
	const optional = (css) => css.replace(/\/\*\? (\S+) \*\/([\s\S]*?)\/\*\?\*\//g, (all, name, chunk) => (used(name) ? chunk : ""));
	const layers = { theme: [], base: [], components: [], utilities: [] };
	for (const part of await baseParts()) // a selector list that lost its last chunk would end in a comma
		if (used(part.name)) layers[part.layer].push(optional(part.css).replace(/,(?=\{)/g, ""));
	const body = Object.entries(layers).filter(([, css]) => css.length).map(([layer, css]) => `@layer ${layer}{\n${squeeze(css.join("\n"))}\n}`);
	return ["@layer theme,base,components,utilities,layout;", ...body].join("\n");
}

// One generator per set of extra colours (UnoCSS keeps a cache inside it).
const generators = new Map();
async function getGenerator(extraTones = []) {
	const key = extraTones.join(",");
	if (!generators.has(key)) generators.set(key, await createGenerator({ presets: [alecss({ extraTones })] }));
	return generators.get(key);
}

// The utilities that a piece of text (HTML, Astro, JSX…) uses, inside @layer utilities.
export async function utilitiesCss(content, { extraTones } = {}) {
	const uno = await getGenerator(extraTones);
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
		if (/^}+$/.test(line) || (line.startsWith("@") && line.endsWith("{"))) {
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
	// A rule made of two entries can carry the same declaration twice (content:''): once is enough.
	const once = (body) => [...new Set(body.split(";"))].join(";");
	return out.map((rule) => (typeof rule === "object" ? `${rule.selector}{${once(rule.body)}}` : rule)).join("\n");
}

// The files a list of globs names, read and joined.
export async function readContent(globs, { cwd = process.cwd(), ignore = [] } = {}) {
	const files = await fg(globs, { cwd, onlyFiles: true, absolute: true, ignore: ["**/node_modules/**", ...ignore] });
	const texts = await Promise.all(files.map((file) => readFile(file, "utf8").catch(() => "")));
	return { files, content: texts.join("\n") };
}

// ---------------------------------------------------------------------------------------------------------------
// The project's own CSS file: an @theme{} block changes the tokens, the rest is its own CSS (written in @layer layout).

// "--a:1;--b:calc(1 + 2)" as [name, value] pairs; a ; inside parentheses or quotes does not end a declaration.
function declarations(text) {
	const out = [];
	let depth = 0;
	let quote = "";
	let start = 0;
	const push = (end) => {
		const piece = text.slice(start, end).trim();
		const colon = piece.indexOf(":");
		if (colon > 0) out.push([piece.slice(0, colon).trim(), piece.slice(colon + 1).trim()]);
		start = end + 1;
	};
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quote) quote = c === quote ? "" : quote;
		else if (c === '"' || c === "'") quote = c;
		else if (c === "(") depth++;
		else if (c === ")") depth--;
		else if (c === ";" && depth === 0) push(i);
	}
	push(text.length);
	return out;
}

// The @theme{} blocks of a CSS text, and what is left of it.
function splitTheme(css) {
	const tokens = [];
	let rest = "";
	let at = 0;
	for (const match of css.matchAll(/@theme\s*\{/g)) {
		if (match.index < at) continue;
		let depth = 1;
		let i = match.index + match[0].length;
		for (; i < css.length && depth; i++) depth += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
		tokens.push(...declarations(css.slice(match.index + match[0].length, i - 1)));
		rest += css.slice(at, match.index);
		at = i;
	}
	return { tokens, rest: rest + css.slice(at) };
}

// The colours a project's CSS adds in its @theme (--color-brand → "brand").
export function themeTones(css = "") {
	return splitTheme(css.replace(/\/\*[\s\S]*?\*\//g, "")).tokens
		.filter(([name]) => name.startsWith("--color-"))
		.map(([name]) => name.slice(8))
		.filter((name) => !tones.includes(name));
}

const rootBlock = /:root\{[^}]*\}/;

// The :root of the base with the project's tokens: --main replaces the default --main, --color-brand adds the colour brand.
function applyTheme(base, tokens) {
	const root = base.match(rootBlock);
	if (!root) return { css: base, extraTones: [] };
	const list = declarations(root[0].slice(6, -1));
	const extraTones = [];
	for (const [raw, value] of tokens) {
		if (!raw.startsWith("--")) continue;
		const colour = raw.startsWith("--color-");
		const name = colour ? `--${raw.slice(8)}` : raw;
		if (colour && !tones.includes(name.slice(2)) && !extraTones.includes(name.slice(2))) extraTones.push(name.slice(2));
		const found = list.find(([key]) => key === name);
		if (found) found[1] = value;
		else list.push([name, value]);
	}
	return { css: base.replace(rootBlock, `:root{${list.map(([key, value]) => `${key}:${value}`).join(";")}}`), extraTones };
}

const refs = (text) => new Set([...text.matchAll(/var\(\s*--([\w-]+)/g)].map((match) => match[1]));

// Only the variables something reads stay in :root: the utilities, the base, the project's CSS and its pages.
function shake(css, content) {
	const root = css.match(rootBlock);
	if (!root) return css;
	const list = declarations(root[0].slice(6, -1));
	const outside = css.replace(rootBlock, "") + "\n" + content;
	let kept = list;
	for (;;) {
		const read = refs(outside + kept.map(([, value]) => value).join(" "));
		const next = list.filter(([key]) => !key.startsWith("--") || read.has(key.slice(2)));
		if (next.length === kept.length) break;
		kept = next;
	}
	return css.replace(rootBlock, `:root{${kept.map(([key, value]) => `${key}:${value}`).join(";")}}`);
}

// The starter file of `alecss init`: an @theme with every default token, grouped, ready to change.
const groups = [
	["page and text", ["body", "text", "lead", "fore"]],
	["surfaces and lines", ["form", "menu", "mute", "base", "line"]],
	["brand and states", ["main", "done", "fail", "warn", "info", "sand", "white", "black"]],
	["fonts", ["ff-sa", "ff-mo", "ff-se"]],
];

export async function themeStarter() {
	const theme = (await baseParts()).find((part) => part.name === "theme");
	const root = theme.css.match(rootBlock)[0];
	const values = new Map(declarations(root.slice(6, -1)));
	const lines = groups.flatMap(([title, names]) => [`\t/* ${title} */`, ...names.map((name) => `\t--${name}:${values.get(`--${name}`)};`)]);
	return `/* Your tokens and your own CSS. alecss reads this file with --css.
   Every line in @theme replaces the ALECSS default of the same name (the values below are the defaults):
   change a value to restyle the project, delete a line to go back to the default.
   --color-name:value adds a colour (bg-name, co-name, bd-name). Only the variables something uses reach the final CSS. */
@theme{
${lines.join("\n")}
}

/* Your own CSS goes here. It is written inside @layer layout, so it wins over the utilities. */
`;
}

// The whole stylesheet of a project: the base, the utilities its files use, then its own CSS.
// css: the project's own CSS file as text; its @theme{} changes the tokens, the rest goes in @layer layout.
export async function build({ content = "", base = true, css = "", minify = false, keep = [] } = {}) {
	const { tokens, rest } = splitTheme(css.replace(/\/\*[\s\S]*?\*\//g, ""));
	const seen = `${content}\n${rest}`;
	let head = base ? await baseCss(seen, { keep }) : "";
	let extraTones = [];
	if (base) ({ css: head, extraTones } = applyTheme(head, tokens));
	const own = squeeze(rest);
	const parts = [head, await utilitiesCss(content, { extraTones }), own ? `@layer layout{\n${own}\n}` : ""].filter(Boolean);
	const out = parts.join("\n");
	const text = base ? shake(out, seen) : out;
	return `${minify ? text.replace(/\n/g, "").replace(/;}/g, "}") : text}\n`;
}

// Classes that look like ALECSS ones (a known family before the first dash) but that neither a rule nor base.css
// turns into CSS: almost always a typo (my-o, gp-x). Only what is written in class="" or class:list={} is looked at.
const variantStart = /^(?:(?:h:b|h:a|h|f|d|b|a|ac|di|ch|iv|op|fw|fc|lc|od|ev|se|cr|ex|hn|@h|@f|~ch|\[[^\]]+\]|-?@?(?:xs|sm|s1|s2|md|m1|m2|lg|xl|2x|3x|4x)):)*!?/;

export async function unknownClasses(content, { extraTones } = {}) {
	const uno = await getGenerator(extraTones);
	const { matched } = await uno.generate(content, { preflights: false });
	const prefixes = await classPrefixes();
	// base.css has its own classes (fz-h1…): written without a variant, they work
	const inBase = new Set((await baseParts()).flatMap((part) => [...part.css.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1])));
	const wrong = new Set();
	const tokens = (text) => text.split(/\s+/).filter(Boolean);
	for (const [, double, single, braces] of content.matchAll(/\bclass(?::list)?\s*=\s*(?:"([^"{}]*)"|'([^'{}]*)'|\{([^}]*)\})/g)) {
		const words = braces === undefined
			? tokens(double ?? single)
			: [...braces.matchAll(/(["'`])([^"'`$]*)\1/g)].flatMap((m) => tokens(m[2]));
		for (const token of words) {
			// two dashes are an icon (bi--house, mi--home), never a utility
			if (matched.has(token) || inBase.has(token) || /--|[{}$]/.test(token)) continue;
			const name = token.replace(variantStart, "").replace(/^-/, "");
			if (prefixes.has(name.split("-")[0]) && name.includes("-")) wrong.add(token);
		}
	}
	return [...wrong].sort();
}
