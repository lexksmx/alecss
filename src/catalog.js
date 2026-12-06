// The list of classes ALECSS knows, for editors: autocomplete in HTML and Astro files.
// ALECSS has no fixed list (a family accepts any number), so this one is built by trying the common values of every
// family against the real rules: a class is in the list only if the preset really turns it into CSS.
import { createGenerator } from "@unocss/core";

import alecss, { breakpoints, tones } from "./preset.js";

// Family names and the words some of them take, read from the rules' own patterns.
function families(rules) {
	const names = new Set();
	const words = new Set();
	const fixed = new Set();
	for (const [pattern] of rules) {
		if (typeof pattern === "string") {
			fixed.add(pattern);
			continue;
		}
		const source = pattern.source;
		for (const [, name] of source.matchAll(/(?:^\^|\|)(?:\(-\)\?|\(\))?([a-z0-9]+)-/g)) names.add(name);
		for (const [, list] of source.matchAll(/\(([a-z0-9]+(?:\|[a-z0-9]+)+)\)/g)) list.split("|").forEach((word) => words.add(word));
	}
	for (const name of [...names]) if (name.length === 1 && /^[a-z]$/.test(name) && fixed.has(`${name}`)) names.delete(name);
	return { names, words, fixed };
}

const numbers = [0, 1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 128, 160, 192, 256, 320, 384, 512, 640, 768, 1024, 1200];
const percents = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100];

let prefixCache;
// The family names ("gp", "my", "fl"…): what comes before the first dash of a class.
export async function classPrefixes() {
	if (!prefixCache) prefixCache = families(alecss().rules).names;
	return prefixCache;
}

// Every class (without variants) the preset accepts, sorted.
export async function classNames({ extraTones = [] } = {}) {
	const preset = alecss({ extraTones });
	const { names, words, fixed } = families(preset.rules);
	const colours = [...tones, ...extraTones];
	const letters = "abcdefghijklmnopqrstuvwxyz";
	const values = new Set([...numbers.map(String), ...percents.map((n) => `${n}p`), "a", "f", "fc", "px", "1/2", "1/3", "2/3", "1/4", "3/4", "16/9", "4/3", "1/1", ...words]);
	for (const a of letters) {
		values.add(a);
		for (const b of letters) values.add(a + b);
	}
	for (const colour of colours) {
		values.add(colour);
		for (const n of [10, 20, 30, 40, 50, 60, 70, 80, 90]) values.add(`${colour}/${n}`);
	}
	const candidates = new Set(fixed);
	for (const name of names) for (const value of values) candidates.add(`${name}-${value}`);
	for (const name of names) for (const value of numbers) candidates.add(`-${name}-${value}`);
	const uno = await createGenerator({ presets: [preset] });
	const { matched } = await uno.generate([...candidates].join(" "), { preflights: false });
	return [...matched].sort();
}

// Variants worth completing: typed first, then the class.
export const variantPrefixes = ["h:", "f:", "d:", "sm:", "md:", "lg:", "xl:"];
export const allBreakpoints = Object.keys(breakpoints);

export async function catalog(options) {
	const base = await classNames(options);
	const withVariants = variantPrefixes.flatMap((prefix) => base.map((name) => prefix + name));
	return { base, all: [...base, ...withVariants] };
}

// The two files: a stylesheet with an empty rule per class (the "HTML CSS Support" extension) and VS Code's custom
// HTML data (class values for the html language service).
export function catalogFiles({ base, all }) {
	const css = all.map((name) => `.${name.replace(/[^\w-]/g, (c) => `\\${c}`)}{}`).join("\n") + "\n";
	const data = {
		version: 1.1,
		globalAttributes: [{ name: "class", valueSet: "alecss" }],
		valueSets: [{ name: "alecss", values: all.map((name) => ({ name })) }],
	};
	return { css, json: JSON.stringify(data) + "\n", count: { base: base.length, all: all.length } };
}
