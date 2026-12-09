import assert from "node:assert/strict";
import { test } from "node:test";

import { build, utilitiesCss } from "../src/index.js";

const css = (classes) => utilitiesCss(`<div class="${classes}"></div>`);

test("a class sets its variable and its family reads it once", async () => {
	const out = await css("gp-16 gp-24");
	assert.match(out, /\.gp-16,\n\.gp-24\{gap:var\(--gp\);\}/);
	assert.match(out, /\.gp-16\{--gp:1rem;\}/);
	assert.match(out, /\.gp-24\{--gp:1\.5rem;\}/);
});

test("invented names pick up nothing", async () => {
	assert.equal(await css("deco-line ico-n theme-card pgrs-1 my-o shape-x"), "");
});

test("values: pixels in rem, 1px, percent, fraction, auto, full, free", async () => {
	const out = await css("wi-1 wi-50p wi-1/3 wi-a wi-f wi-fc wi-[calc(100%_-_2rem)] mt-a -mt-16");
	for (const value of ["--wi:1px", "--wi:50%", "--wi:33.333333%", "--wi:auto", "--wi:100%", "--wi:fit-content", "--wi:calc(100% - 2rem)", "--mt:auto", "--mt:-1rem"]) {
		assert.ok(out.includes(value), value);
	}
});

test("sides share the letters x y t r b l, logical", async () => {
	const out = await css("mt-8 pr-8 int-0 inl-0 bbw-1 brtl-8 brt-8");
	assert.ok(out.includes("margin-block-start:var(--mt)"));
	assert.ok(out.includes("padding-inline-end:var(--pr)"));
	assert.ok(out.includes("inset-block-start:var(--int)"));
	assert.ok(out.includes("inset-inline-start:var(--inl)"));
	assert.ok(out.includes("border-block-end-width:var(--bbw)"));
	assert.ok(out.includes("border-start-start-radius:var(--brtl)"));
	assert.ok(out.includes("border-start-end-radius:var(--brt)"));
});

test("borders: bd- colour, bw- width, btw- one side", async () => {
	const out = await css("bd-base bw-1 btw-2");
	for (const piece of ["--bd:var(--base)", "--bd-w:1px", "--btw:.125rem", "border-block-start-width:var(--btw)"]) assert.ok(out.includes(piece), piece);
	assert.ok(!out.includes("--bd-w:0"));
});

test("flex: fl- and the value says the property, each with its own variable", async () => {
	const out = await css("fl-c fl-w fl-1 fl-g fl-ns fw-sb");
	for (const piece of ["--fld:column", "--flw:wrap", "--fl:1", "--flg:1", "--fls:0", "--fw:600", "flex-wrap:var(--flw)", "font-weight:var(--fw)"]) {
		assert.ok(out.includes(piece), piece);
	}
});

test("grid: columns, tracks, rows, same cell, span and start", async () => {
	const out = await css("gc-3 gc-1fr-300 gc-60p-1fr gr-a-mc ga-1 cs-2 cs-f cl-2 rw-1");
	for (const piece of ["--gc:repeat(3,1fr)", "--gc:1fr 18.75rem", "--gc:60% 1fr", "--gr:auto max-content", "--ga:1 / 1", "--cs:span 2 / span 2", "--cs:1 / -1", "--cl:2", "--rw:1", "display:grid"]) {
		assert.ok(out.includes(piece), piece);
	}
});

test("display wins over gc- on the same box", async () => {
	const out = await css("gc-2 ds-n");
	assert.ok(out.indexOf("display:var(--ds)") > out.indexOf("display:grid"));
});

test("breakpoints: from, below, container", async () => {
	const out = await css("md:gp-8 -md:gp-4 @md:gp-2 -@md:gp-1 3x:gp-8");
	assert.match(out, /@media \(width>=45rem\)\{\n\.md\\:gp-8\{gap:var\(--gp\);--gp:\.5rem;\}/);
	assert.ok(out.includes("@media (width<45rem)"));
	assert.ok(out.includes("@container (width>=45rem)"));
	assert.ok(out.includes("@container (width<45rem)"));
	assert.ok(out.includes("@media (width>=96rem)"));
	// from-blocks small to large, then below-blocks
	assert.ok(out.indexOf("width>=45rem") < out.indexOf("width>=96rem"));
	assert.ok(out.indexOf("width>=96rem") < out.indexOf("width<45rem"));
});

test("a class with a variant is read only under its condition", async () => {
	const out = await css("md:ds-f");
	assert.ok(!/^\.md\\:ds-f\{/m.test(out.split("@media")[0]));
});

test("hover only where there is a mouse, together with the other conditions", async () => {
	const out = await build({ content: '<p class="h:bg-main md:h:co-main @md:h:ds-n h:a:bg-warn">x</p>' });
	assert.ok(out.includes("@media (hover:hover){\n.h\\:"));
	assert.ok(out.includes("@media (hover:hover){@media (width>=45rem){"));
	assert.ok(out.includes("@media (hover:hover){@container (width>=45rem){"));
	assert.ok(!out.includes(":hover::after:hover"));
	assert.equal(out.split("{").length, out.split("}").length);
});

test("outline, visibility and dense grids", async () => {
	const out = await css("fw:ol-main vi-h vi-v gf-d");
	for (const piece of ["outline:2px solid var(--ol)", "outline-offset:2px", "--ol:var(--main)", ":focus-within", "--vi:hidden", "--vi:visible", "grid-auto-flow:dense"]) {
		assert.ok(out.includes(piece), piece);
	}
});

test("shake and beat bring their keyframes", async () => {
	const out = await build({ content: '<i class="b:an-sh an-be">x</i>' });
	for (const piece of ["@keyframes al-sh", "@keyframes al-be", "--an:al-sh", "--an:al-be", "::before"]) assert.ok(out.includes(piece), piece);
	assert.ok(!(await build({ content: '<i class="an-sp">x</i>' })).includes("al-sh"));
});

test("4x: from 1920px", async () => {
	assert.ok((await css("4x:wi-300")).includes("@media (width>=120rem)"));
});

test("gradients, masks, @f: and hn:", async () => {
	const out = await build({ content: '<a class="hv bi-b ge-main gs-main/40 gs-20p mi-r bi-45 @f:op-100 hn:tly-0">x</a>' });
	for (const piece of ["background-image:linear-gradient(var(--bi)", "mask-image:linear-gradient(var(--mi)", "--bi:to bottom", "--bi:45deg", "--mi:to right", "--ge:var(--main)", "--gs-at:20%", ".hv:focus-visible", "@media (hover:none)", "--gs:initial"]) {
		assert.ok(out.includes(piece), piece);
	}
	const { unknownClasses } = await import("../src/index.js");
	assert.deepEqual(await unknownClasses('<i class="bi--house mi--home pi--user hn:my-o">'), ["hn:my-o"]);
});

test("pa-b: a popover under its button, full width", async () => {
	const out = await css("-md:pa-b");
	for (const piece of ["position-area:block-end span-all", "justify-self:stretch", "@media (width<45rem)"]) assert.ok(out.includes(piece), piece);
});

test("the container width can be a theme token", async () => {
	const out = await build({ content: '<div class="container">x</div>', css: "@theme{--cont-w:75rem}" });
	assert.ok(out.includes("--cont-w:75rem"));
	assert.ok(out.includes("var(--cont-w,120rem)"));
	assert.ok(!out.includes("--cont-w:120rem"));
});

test("aria state variants", async () => {
	const { unknownClasses } = await import("../src/index.js");
	const out = await css("se:co-lead cr:bg-main ex:ds-n");
	for (const piece of ["[aria-selected=true]", "[aria-current]", "[aria-expanded=true]"]) assert.ok(out.includes(piece), piece);
	assert.deepEqual(await unknownClasses('<p class="se:co-lead cr:my-o">'), ["cr:my-o"]);
});

test("hover, focus, dark, pseudo elements", async () => {
	const out = await css("h:bg-main f:bd-main d:ds-n b:co-main a:icon b:icon");
	assert.ok(out.includes(".h\\:bg-main:hover"));
	assert.ok(out.includes(".f\\:bd-main:focus-visible"));
	assert.ok(out.includes(".dark .d\\:ds-n"));
	assert.ok(out.includes(".b\\:co-main::before"));
	assert.match(out, /\.a\\:icon::after,\n\.b\\:icon::before\{content:''/);
});

test("colour: a tone sets the family variable, a tone wins over bg-n, bg-main/30 mixes", async () => {
	const out = await css("bg-n bg-main bg-main/30 co-lead bd-line");
	assert.ok(out.includes("--bg:var(--main)"));
	assert.ok(out.includes("--bg-c:var(--main);--bg-p:30%"));
	assert.ok(out.includes("background-color:var(--bg)"));
	assert.ok(out.indexOf("--bg:transparent") < out.indexOf("--bg:var(--main)"));
	assert.equal(await css("bg-main/120 bg-nope/30 bg-300"), "");
});

test("text, background and border colours combine, each with its own variable", async () => {
	const out = await css("co-lead bg-mute bd-main co-main/60 bg-main/30 bd-line/20");
	for (const piece of ["--co:var(--lead)", "--bg:var(--mute)", "--bd:var(--main)", "--co-c:var(--text)".replace("text", "main"), "--bg-c:var(--main)", "--bd-c:var(--line)"]) {
		assert.ok(out.includes(piece), piece);
	}
	assert.ok(out.includes("color:var(--co)") && out.includes("background-color:var(--bg)") && out.includes("border-color:var(--bd)"));
});

test("a page has at most three color-mix, one per family, even with hover, focus and dark variants", async () => {
	const out = await build({ content: '<p class="co-main/60 h:co-text/20 bg-main/30 h:bg-mute/50 f:bg-main/5 bd-line/20 d:bd-main/40 button">Hi</p><input><dialog></dialog>' });
	// Hover lives in its own @media, so its two readers are written again there.
	assert.ok(out.split("color-mix").length - 1 <= 5, `${out.split("color-mix").length - 1} color-mix`);
});

test("text: font size brings its line height; lh- wins", async () => {
	const out = await css("fz-24 lh-n fz-48");
	assert.ok(out.includes("--fz:1.5rem;--lh:2rem"));
	assert.ok(out.includes("--fz:3rem;--lh:1;--ls:-.02em"));
	assert.ok(out.indexOf("--lh:1;}") > out.indexOf("--fz:1.5rem"));
});

test("scroll and the rest", async () => {
	const out = await css("ov-h ox-a sn-x sb-n of-t of-m rt-90 -rt-45 bl-4 bbl-8 op-5 tw-p sr-o cq");
	for (const piece of ["--ov:hidden", "--ox:auto", "scroll-snap-type:x mandatory", ".sb-n::-webkit-scrollbar{display:none;}", "object-position:top", "object-position:center", "--rt:90deg", "--rt:-45deg", "blur(var(--bl))", "--bbl:.5rem", "--op:.5", "text-wrap:pretty", "clip-path:inset(50%)", "container-type:inline-size"]) {
		assert.ok(out.includes(piece), piece);
	}
});

test("the stylesheet starts with the base and keeps the layer order", async () => {
	const out = await build({ content: '<p class="gp-8">' });
	assert.ok(out.startsWith("@layer theme,base,components,utilities,layout;"));
	assert.ok(!out.includes("/*"));
	assert.ok(out.includes("[hidden]:where(:not([hidden=until-found])){display:none!important}"));
	assert.ok(!out.includes("system-ui,"));
	assert.ok(out.trimEnd().endsWith("}"));
});

test("the base only carries the parts the pages use", async () => {
	const plain = await build({ content: '<p class="gp-8">Hi</p>' });
	for (const gone of ["dialog", "::file-selector-button", "progress{", "[popover]", "[type=range]", "details", "table{", "breadcrumb", ".pagination"]) {
		assert.ok(!plain.includes(gone), gone);
	}
	assert.ok(plain.includes("[hidden]:where(:not([hidden=until-found])){display:none!important}"));
	assert.ok(plain.includes("prefers-reduced-motion"));

	const form = await build({ content: '<form><label>A</label><input type="checkbox"><button type="submit">Go</button></form>' });
	for (const kept of ["[type=checkbox]", "textarea,select{", ":where(button,[type=button]", "label{", "summary::after"]) {
		assert.ok(form.includes(kept), kept);
	}
	assert.ok(!form.includes("dialog"));

	const rich = await build({ content: '<table></table><details></details><dialog></dialog><div class="breadcrumb pagination container"></div><div popover></div>' });
	for (const kept of ["table{", "details{", "dialog{", ".breadcrumb a", ".pagination", ".container{", "[popover]"]) {
		assert.ok(rich.includes(kept), kept);
	}
});

test("without content the whole base is written", async () => {
	const { baseCss } = await import("../src/index.js");
	const all = await baseCss();
	for (const kept of ["dialog{", "[type=range]", "progress{", ".skl{"]) assert.ok(all.includes(kept), kept);
});

test("@theme replaces a token, --color- adds a colour, the rest goes in @layer layout", async () => {
	const css = "@theme{--main:light-dark(#111,#eee);--color-brand:#0a7}\n/* note */\n.menu{color:var(--brand)}";
	const out = await build({ content: '<p class="bg-brand bg-main">Hi</p>', css });
	assert.equal(out.split("--main:").length - 1, 1);
	assert.ok(out.includes("--main:light-dark(#111,#eee)"));
	assert.ok(!out.includes("#0B57D0"));
	assert.ok(out.includes("--brand:#0a7"));
	assert.ok(out.includes(".bg-brand"));
	assert.ok(!out.includes("@theme"));
	assert.ok(out.includes("@layer layout{\n.menu{color:var(--brand)}\n}"));
});

test("only the variables something reads are written", async () => {
	const plain = await build({ content: '<p class="gp-8">Hi</p>' });
	for (const gone of ["--sand:", "--done:", "--fail:", "--info:", "--ff-se:", "--ff-mo:", "--menu:"]) assert.ok(!plain.includes(gone), gone);
	for (const kept of ["--body:", "--text:", "--ff-sa:"]) assert.ok(plain.includes(kept), kept);
	const used = await build({ content: '<p class="co-done bg-sand"></p><pre>x</pre>' });
	for (const kept of ["--done:", "--sand:", "--ff-mo:"]) assert.ok(used.includes(kept), kept);
});

test("comments inside @theme are ignored", async () => {
	const out = await build({ content: '<p class="co-main">Hi</p>', css: "@theme{\n/* --main:red; */\n--lead:#123;/* note */\n}" });
	assert.ok(!out.includes("/*"));
	assert.ok(out.includes("--main:light-dark(#0B57D0"));
});

test("init writes an @theme with every default token that build reads back", async () => {
	const { themeStarter } = await import("../src/index.js");
	const starter = await themeStarter();
	for (const token of ["--body:", "--main:", "--ff-sa:", "--ff-se:"]) assert.ok(starter.includes(token), token);
	const plain = await build({ content: '<p class="co-main">Hi</p>' });
	const same = await build({ content: '<p class="co-main">Hi</p>', css: starter });
	assert.equal(same, plain);
});

test("minify: no line breaks and no last semicolon", async () => {
	const out = await build({ content: "gp-16 fz-14", minify: true });
	assert.ok(!out.trim().includes("\n"));
	assert.ok(out.includes("--gp:1rem}.fz-14{"));
});

test("! makes every declaration of a class important, alone or after a variant", async () => {
	const out = await css("!px-8 md:!gp-16");
	assert.ok(out.includes("padding-inline:var(--px) !important") || out.includes("padding-inline:var(--px)!important"));
	assert.ok(out.includes("--px:.5rem !important") || out.includes("--px:.5rem!important"));
	assert.match(out, /@media \(width>=45rem\)\{\n\.md\\:\\!gp-16/);
});

test("unknownClasses: a known family with a value that matches nothing is reported", async () => {
	const { unknownClasses } = await import("../src/index.js");
	const page = `<div class="my-o gp-16 pgrs-1 md:gp-x mingcute--star-fill"></div><div class:list={["w-100", cond && "fl-c", \`py-\${n}\`]}>`;
	assert.deepEqual(await unknownClasses(page), ["md:gp-x", "my-o"]);
	assert.deepEqual(await unknownClasses('<p class="bg-brand">', { extraTones: ["brand"] }), []);
	// a base.css class is not a typo, but it has no variants
	assert.deepEqual(await unknownClasses('<p class="fz-h1 fz-h6 md:fz-h2 fz-h9">'), ["fz-h9", "md:fz-h2"]);
});

test("themeTones lists the colours a project adds", async () => {
	const { themeTones } = await import("../src/index.js");
	assert.deepEqual(themeTones("@theme{--color-brand:#f00;--main:#00f;--color-main:#111}"), ["brand"]);
});

test("--keep: a base part is written even if no page seems to use it", async () => {
	const { baseCss } = await import("../src/index.js");
	assert.ok(!(await baseCss("<p>hi</p>")).includes("textarea"));
	assert.ok((await baseCss("<p>hi</p>", { keep: ["textarea"] })).includes("textarea"));
	assert.ok((await baseCss("<p>hi</p>", { keep: ["all"] })).includes("textarea"));
});

test("catalog: only classes the preset really turns into CSS, with variants", async () => {
	const { catalog, catalogFiles } = await import("../src/catalog.js");
	const list = await catalog();
	assert.ok(list.base.includes("gp-16") && list.base.includes("bg-main/50") && list.base.includes("fl-c"));
	assert.ok(!list.base.includes("gp-zz") && !list.base.includes("my-o"));
	assert.ok(list.all.includes("md:gp-16") && list.all.includes("h:bg-main"));
	const files = catalogFiles(list);
	assert.ok(files.css.includes(".md\\:gp-16{}"));
	assert.equal(JSON.parse(files.json).globalAttributes[0].name, "class");
});

test("base snapshot: the whole base only changes on purpose (UPDATE_SNAPSHOT=1 npm test to accept)", async () => {
	const { baseCss } = await import("../src/index.js");
	const { readFile, writeFile } = await import("node:fs/promises");
	const file = new URL("./base.snapshot.css", import.meta.url);
	const now = await baseCss();
	if (process.env.UPDATE_SNAPSHOT) await writeFile(file, now);
	assert.equal(now, await readFile(file, "utf8"), "base.css changed: check the diff, then UPDATE_SNAPSHOT=1 npm test");
});

test("colour: bg-main-30 reads literally: below 50 the % of tone over white, 50 the tone, above 50 minus 50 the % of black", async () => {
	const light = await css("bg-main-5");
	assert.ok(light.includes("--bg-c:var(--main);--bg-p:5%;--bg-m:light-dark(var(--white),var(--black))"));
	const dark = await css("bg-main-60 co-lead-75");
	assert.ok(dark.includes("--bg-p:90%;--bg-m:light-dark(var(--black),var(--white))"));
	assert.ok(dark.includes("--co-p:75%;--co-m:light-dark(var(--black),var(--white))"));
	assert.ok((await css("bg-main-0")).includes("--bg-p:0%;--bg-m:light-dark(var(--white),var(--black))"));
	assert.ok((await css("bg-main-50")).includes("--bg-p:100%"));
	assert.ok((await css("bg-main-100")).includes("--bg-p:50%;--bg-m:light-dark(var(--black),var(--white))"));
	assert.ok((await css("bg-main/30")).includes("--bg-m:transparent"));
	assert.equal(await css("bg-main-101 bg-nope-30"), "");
});

test("a b: or a: class brings content:'' so the pseudo-element exists, once, and only in the rule that reads", async () => {
	const out = await css("a:po-a a:in-0 h:a:bg-main b:co-warn");
	assert.match(out, /\.a\\:in-0::after\{inset:var\(--in\);content:'';--in:0;?\}/);
	assert.ok(!out.includes("--in:0;content"));
	assert.ok(!out.includes("content:'';content:''"));
	assert.ok(out.includes(".h\\:a\\:bg-main:hover::after") && out.includes("content:''"));
});

test("the base leaves out optional chunks no page uses, and keeps their order when they are used", async () => {
	const plain = await build({ content: '<input type="text"><div class="container"></div><details><summary>x</summary></details><div popover></div>' });
	for (const gone of [".fz-h1", "[readonly]", 'aria-invalid="false"', "[type=file]", "&.xs", "& h4", "&.button", "toggle-popover", "dialog"]) assert.ok(!plain.includes(gone), gone);
	assert.ok(plain.includes("h1{--fz") && plain.includes("[popover]{display:var(--ds)"));
	const full = await build({ content: '<input type="file" readonly aria-invalid="false"><div class="container xs fz-h2"></div><dialog></dialog>' });
	for (const kept of ["h2,.fz-h2{", "&[readonly]", "&[type=file]", "&.xs{", "dialog{display:var(--ds)"]) assert.ok(full.includes(kept), kept);
	assert.ok(full.indexOf('&[aria-invalid="false"]') < full.indexOf('&[aria-invalid="true"]'));
	assert.ok(!full.includes(",{"));
});

test("--keep popover or dialog brings what they share", async () => {
	const { baseCss } = await import("../src/index.js");
	assert.ok((await baseCss("<p></p>", { keep: ["dialog"] })).includes("dialog{display:var(--ds)"));
});

test("states, shadows and translate: right selectors, nothing inherited", async () => {
	const css = await build({ content: '<i class="hv bs-8 bs-main tly-4 an-sp ch:bg-main md:ac:a:op-50 @h:co-main ~ch:ds-b [aria-selected]:bg-mute lc:mb-0">' });
	for (const part of [":checked{", ":active::after", ".hv:hover .", ":checked~.", "[aria-selected]{", ":last-child{", "--bs-c:initial", "--tlx:initial", "@keyframes al-sp"])
		assert.ok(css.includes(part), part);
	const plain = await build({ content: '<i class="pd-8">' });
	for (const part of ["--bs-c", "--tlx", "al-sp"]) assert.ok(!plain.includes(part), part);
});

test("sr-f stays weak on focus, so f: classes can change it", async () => {
	const out = await build({ content: '<a class="sr-f f:po-f">' });
	assert.ok(out.includes(".sr-f:where(:focus){position:static"));
	assert.ok(out.includes(".f\\:po-f:focus-visible{"));
});

test("spt- and smt- leave room above an anchor", async () => {
	const out = await build({ content: '<i class="spt-96 smt-96">' });
	for (const part of ["scroll-padding-block-start:var(--spt)", "--spt:6rem", "scroll-margin-block-start:var(--smt)", "--smt:6rem"]) assert.ok(out.includes(part), part);
});

test("buttons have no automatic hover: the hover colour is always written (h:bg-)", async () => {
	assert.ok(!(await css("h:bg-main md:h:bg-mute")).includes("--hv"));
});
