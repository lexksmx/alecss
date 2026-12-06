// Vite / Astro plugin: writes the CSS when the server starts and again each time a page or your CSS file changes.
//   import alecss from "@alexkaguiar/alecss/vite";
//   plugins: [alecss({ content: ["src/**/*.astro"], css: "src/theme.css", out: "src/alecss.css" })]
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { build, readContent, themeTones, unknownClasses } from "./index.js";

export default function alecssVite({ content, css, out, base = true, minify = false, keep = [] } = {}) {
	if (!content?.length || !out) throw new Error("@alexkaguiar/alecss/vite needs content (globs) and out (the CSS file to write)");
	const globs = [content].flat();
	const target = path.resolve(out);
	const own = css && path.resolve(css);
	let last = "";
	let timer;

	async function write() {
		const { content: pages } = await readContent(globs, { ignore: [path.relative(process.cwd(), target)] });
		const ownCss = own ? await readFile(own, "utf8").catch(() => "") : "";
		const text = await build({ content: pages, base, minify, keep, css: ownCss });
		if (text !== last) {
			last = text;
			await writeFile(target, text);
			const unknown = await unknownClasses(pages, { extraTones: themeTones(ownCss) });
			if (unknown.length) console.warn(`[alecss] classes that look like ALECSS but match no rule (typo?): ${unknown.join(" ")}`);
		}
	}

	return {
		name: "alecss",
		buildStart: write,
		configureServer(server) {
			const again = (file) => {
				const full = path.resolve(file);
				if (full === target || !(full === own || /\.(astro|html|jsx|tsx|vue|svelte|md|mdx|js|ts)$/.test(full))) return;
				clearTimeout(timer);
				timer = setTimeout(() => write().catch((error) => server.config.logger.error(`alecss: ${error.message}`)), 40);
			};
			server.watcher.add([...globs, ...(own ? [own] : [])]);
			for (const event of ["add", "change", "unlink"]) server.watcher.on(event, again);
		},
	};
}
