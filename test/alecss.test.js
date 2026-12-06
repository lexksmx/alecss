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
	const out = await css("mt-8 pr-8 int-0 inl-0 bwb-1 brtl-8 brt-8");
	assert.ok(out.includes("margin-block-start:var(--mt)"));
	assert.ok(out.includes("padding-inline-end:var(--pr)"));
	assert.ok(out.includes("inset-block-start:var(--int)"));
	assert.ok(out.includes("inset-inline-start:var(--inl)"));
	assert.ok(out.includes("border-block-end-width:var(--bwb)"));
	assert.ok(out.includes("border-start-start-radius:var(--brtl)"));
	assert.ok(out.includes("border-start-end-radius:var(--brt)"));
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

test("hover, focus, dark, pseudo elements", async () => {
	const out = await css("h:bg-main f:bd-main d:ds-n b:co-main a:icon b:icon");
	assert.ok(out.includes(".h\\:bg-main:hover"));
	assert.ok(out.includes(".f\\:bd-main:focus-visible"));
	assert.ok(out.includes(".dark .d\\:ds-n"));
	assert.ok(out.includes(".b\\:co-main::before,.b\\:co-main>.svg"));
	assert.match(out, /\.a\\:icon::after,\n\.b\\:icon::before\{content:''/);
});

test("colour: tones, intensities, and a tone wins over bg-n", async () => {
	const out = await css("bg-n bg-main bg-300 co-lead bd-line");
	assert.ok(out.includes("--bg-tone:var(--main);--bg-solid:var(--main)"));
	assert.ok(out.includes("--bg-solid:initial;--bg-p:35%;--bg-t:#0000"));
	assert.ok(out.indexOf("--bg-solid:transparent") < out.indexOf("--bg-solid:var(--main)"));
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
	assert.ok(out.startsWith("/*"));
	assert.ok(out.includes("@layer theme,base,components,utilities,layout;"));
	assert.ok(out.includes("[hidden]{display:none!important}"));
	assert.ok(!out.includes("system-ui,"));
	assert.ok(out.trimEnd().endsWith("}"));
});
