// The ALECSS dictionary: every utility class, its variants and its breakpoints, as a UnoCSS preset.
//
// How a class works: it sets one CSS variable (.gp-16{--gp:1rem}) and a "reader" turns that variable into the
// property (gap:var(--gp)). The reader is written once for all the classes of a family and only for the classes a
// project really uses (".gp-16,.gp-24{gap:var(--gp)}"): no selector looks for pieces of class names, so an invented
// name can never pick up a utility by accident. A class with a variant gets its reader under the same condition
// (inside the same @media, :hover…), so below that condition nothing applies.
import { symbols } from "@unocss/core";

// ---------------------------------------------------------------------------------------------------------------
// Breakpoints: md: from 720px, -md: below 720px, @md: when the container is 720px or more, -@md: below.
export const breakpoints = {
	xs: "24rem",
	sm: "30rem",
	s1: "33rem",
	s2: "36rem",
	md: "45rem",
	m1: "48rem",
	m2: "57rem",
	lg: "60rem",
	xl: "75rem",
	"2x": "90rem",
	"3x": "96rem",
	"4x": "120rem",
};

// The colour tones a project defines in its theme (base.css).
export const tones = ["body", "text", "lead", "fore", "form", "menu", "main", "mute", "base", "line", "done", "fail", "warn", "info", "sand", "white", "black"];


// ---------------------------------------------------------------------------------------------------------------
// Values. A number is pixels written in rem (16 = 1rem), 1 is 1px; 50p is 50%; 1/3 a fraction; [x] any value
// (an underscore is a space); f is 100%, a is auto.
const compact = (value) => value.replace(/(^|-)0\./, "$1.");

function free(token) {
	const match = token.match(/^\[(.+)\]$/);
	return match ? match[1].replace(/\\_/g, "\0").replace(/_/g, " ").replace(/\0/g, "_") : undefined;
}

function rem(token) {
	if (!/^\d+(\.\d+)?$/.test(token)) return undefined;
	const pixels = Number(token);
	if (pixels === 0) return "0";
	if (pixels === 1) return "1px";
	return `${compact(String(Number((pixels / 16).toFixed(4))))}rem`;
}

function percent(token) {
	const match = token.match(/^(\d+(?:\.\d+)?)p$/);
	return match ? `${match[1]}%` : undefined;
}

function fraction(token) {
	const match = token.match(/^(\d+)\/(2|3|4|5|6|12)$/);
	if (!match) return undefined;
	const [top, bottom] = [Number(match[1]), Number(match[2])];
	if (top < 1 || top >= bottom) return undefined;
	return `${Number(((top / bottom) * 100).toFixed(6))}%`;
}

// br-f: a pill, not 100%, which on a box that is wider than tall draws an ellipse.
const pill = "calc(infinity * 1px)";

function size(token, { auto = false, full = false, fit = false, fractions = false } = {}) {
	return free(token)
		?? (auto && token === "a" ? "auto" : undefined)
		?? (full && token === "f" ? (full === true ? "100%" : full) : undefined)
		?? (fit && token === "fc" ? "fit-content" : undefined)
		?? (token === "px" ? "1px" : undefined)
		?? (fractions ? fraction(token) : undefined)
		?? percent(token)
		?? rem(token);
}

function negate(value, negative) {
	if (!negative || value === undefined) return value;
	if (value === "0") return "0";
	if (value === "auto") return undefined;
	if (/^-?[\d.]+[a-z%]*$/.test(value)) return value.startsWith("-") ? value.slice(1) : `-${value}`;
	return `calc(${value} * -1)`;
}

// ---------------------------------------------------------------------------------------------------------------
// Rule builders. A reader is sorted before the values of its family, so the values always read from it.
const reader = (body) => ({ [symbols.sort]: -1, ...body });

// A family: the class sets its variable, the reader turns it into one or more properties.
function family(pattern, read, value) {
	return [pattern, (match) => {
		const values = value(match);
		if (!values) return undefined;
		return [reader(read), values];
	}];
}

// A family whose values come from a word list: fw-sb, ta-c, po-r…
function keyed(name, variable, property, map) {
	const keys = Object.keys(map).sort((a, b) => b.length - a.length).join("|");
	return family(new RegExp(`^${name}-(${keys})$`), property, ([, key]) => ({ [variable]: map[key] }));
}

// A family whose value is a size: gp-16, wi-50p, mt-a…
function sized(name, variable, property, options = {}) {
	const pattern = options.negative ? new RegExp(`^(-)?${name}-(.+)$`) : new RegExp(`^()${name}-(.+)$`);
	return family(pattern, property, ([, negative, token]) => {
		const value = negate(size(token, options), negative);
		return value === undefined ? undefined : { [variable]: value };
	});
}

const read = (property, variable, fallback) => ({ [property]: `var(${variable}${fallback ? `,${fallback}` : ""})` });

// ---------------------------------------------------------------------------------------------------------------
// Colour. A tone class (bg-main) only sets the family's variable (--bg:var(--main)) and the family reads it once:
// background-color:var(--bg). A class with a percentage (bg-main/30) sets the tone and the percentage, and the family's
// single color-mix turns them into the variable. So a page has at most three color-mix: one for co, one for bg, one for bd.
const colourReaders = {
	co: reader({ color: "var(--co)" }),
	bg: reader({ "background-color": "var(--bg)" }),
	bd: reader({ "border-color": "var(--bd)", "border-style": "var(--bd-s,solid)" }),
	ol: reader({ outline: "2px solid var(--ol)", "outline-offset": "2px" }),
};

// The one color-mix of a family: the tone (-c) in a percentage (-p), the rest is -m: transparent (bg-main/30), white or black (bg-main-30).
const colourMix = (p) => reader({ [p]: `color-mix(in oklab,var(${p}-c) var(${p}-p),var(${p}-m))` });

// bg-main-30: the number is read literally. Below 50 it is the % of the tone over white (bg-main-5: 5% tone, 95% white),
// 50 is the tone itself, above 50 the number minus 50 is the % of black (bg-main-60: 10% black, a hover).
// In dark mode the two swap (light-dark), so a higher number always moves away from the page: darker in light, lighter in dark,
// and a low number is a soft tint of the page in both.
function shade(number) {
	const n = Number(number);
	if (n > 100) return undefined;
	const below = n < 50;
	const percent = below ? n : n === 50 ? 100 : 100 - (n - 50);
	return {
		percent: `${Math.round(percent * 100) / 100}%`,
		mix: below ? "light-dark(var(--white),var(--black))" : "light-dark(var(--black),var(--white))",
	};
}

function colourRules(prefix, toneList) {
	const p = `--${prefix}`;
	const tonesPattern = toneList.join("|");
	return [
		[new RegExp(`^${prefix}-(${tonesPattern})$`), ([, tone]) => [colourReaders[prefix], { [p]: `var(--${tone})` }].filter(Boolean)],
		[new RegExp(`^${prefix}-(${tonesPattern})/(\\d{1,3}(?:\\.\\d+)?)$`), ([, tone, percent]) => (Number(percent) > 100
			? undefined
			: [colourReaders[prefix], colourMix(p), { [`${p}-c`]: `var(--${tone})`, [`${p}-p`]: `${percent}%`, [`${p}-m`]: "transparent" }].filter(Boolean))],
		[new RegExp(`^${prefix}-(${tonesPattern})-(\\d{1,3}(?:\\.\\d+)?)$`), ([, tone, number]) => {
			const mixed = shade(number);
			return mixed && [colourReaders[prefix], colourMix(p), { [`${p}-c`]: `var(--${tone})`, [`${p}-p`]: mixed.percent, [`${p}-m`]: mixed.mix }].filter(Boolean);
		}],
	];
}

// ---------------------------------------------------------------------------------------------------------------
// Gradients and masks. gs- and ge- are the two ends (a tone, or a position such as gs-20p); bi- paints a gradient with
// them and mi- fades the box with the positions only. An end without a colour is transparent.
const directions = { t: "to top", r: "to right", b: "to bottom", l: "to left" };
const direction = (token) => directions[token] ?? `${token}deg`;
const stops = (way, from, to) => `linear-gradient(var(${way}),${from} var(--gs-at,0%),${to} var(--ge-at,100%))`;
const gradientRules = (toneList) => [
	family(/^bi-(t|r|b|l|\d+)$/, { "background-image": stops("--bi", "var(--gs,transparent)", "var(--ge,transparent)") }, ([, token]) => ({ "--bi": direction(token) })),
	family(/^mi-(t|r|b|l|\d+)$/, { "mask-image": stops("--mi", "#000", "transparent") }, ([, token]) => ({ "--mi": direction(token) })),
	[/^(gs|ge)-(\d+(?:\.\d+)?)p$/, ([, end, number]) => ({ [`--${end}-at`]: `${number}%` })],
	...colourRules("gs", toneList),
	...colourRules("ge", toneList),
];

// ---------------------------------------------------------------------------------------------------------------
// Words used by several families.
const place = { st: "stretch", s: "start", e: "end", c: "center" };
const align = { st: "stretch", s: "start", e: "end", c: "center", b: "baseline" };
const overflow = { h: "hidden", a: "auto", v: "visible", s: "scroll", c: "clip" };

// Grid tracks: gc-3 is three equal columns; gc-1fr-300, gc-300-1fr, gc-60p-1fr, gc-a-mc are tracks one by one.
function track(token) {
	if (token === "a") return "auto";
	if (token === "mc") return "max-content";
	if (/^\d+fr$/.test(token)) return token;
	return percent(token) ?? rem(token);
}

function tracks(token) {
	const custom = free(token);
	if (custom) return custom;
	if (/^\d+$/.test(token)) return `repeat(${token},1fr)`;
	const parts = token.split("-");
	if (parts.length < 2) return undefined;
	const values = parts.map(track);
	return values.every(Boolean) ? values.join(" ") : undefined;
}

function gridSpan(token) {
	if (token === "f") return "1 / -1";
	if (/^\d+$/.test(token)) return `span ${token} / span ${token}`;
	return free(token);
}

function gridLine(token) {
	if (token === "a") return "auto";
	if (/^-?\d+$/.test(token)) return token;
	return free(token);
}

// Font size brings its own line height, and a tighter spacing from 36px up.
function fontSize(token) {
	if (token === "in") return { "--fz": "inherit", "--lh": "inherit" };
	const value = free(token) ?? rem(token);
	if (!value) return undefined;
	const match = value.match(/^(-?\d*\.?\d+)(px|rem|em)$/);
	const inRem = match ? (match[2] === "px" ? Number(match[1]) / 16 : Number(match[1])) : undefined;
	return {
		"--fz": value,
		"--lh": inRem ? lineHeightFor(inRem) : "1.2",
		...(inRem && inRem >= 2.25 ? { "--ls": "-.02em" } : {}),
	};
}

function lineHeightFor(sizeRem) {
	if (sizeRem <= 0.75) return "1rem";
	if (sizeRem <= 0.875) return "1.25rem";
	if (sizeRem <= 1) return "1.5rem";
	if (sizeRem <= 1.25) return "1.75rem";
	if (sizeRem <= 1.5) return "2rem";
	if (sizeRem <= 1.875) return "2.25rem";
	if (sizeRem <= 2.25) return "2.5rem";
	if (sizeRem >= 3) return "1";
	const rounded = Math.round((sizeRem + 0.5) * 4) / 4;
	return `${Number(rounded.toFixed(4))}rem`;
}

function opacity(token) {
	const custom = free(token);
	if (custom) return custom;
	if (!/^\d+$/.test(token)) return undefined;
	const value = Number(token);
	if (value === 0) return "0";
	if (value <= 9) return `.${value}`;
	if (value <= 100) return compact(String(value / 100));
	return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Icons: an icon class (ph--eye) sets --svg; icon paints it in the current colour, b:icon / a:icon in a pseudo
// element, icon-n hides it, icon-o keeps the icon's own colours.
const iconBody = {
	mask: "var(--svg) 0 / 1em",
	background: "currentColor no-repeat 0/1em 1em",
	width: "1em",
	height: "1em",
	"font-size": "var(--fz,1em)",
	"line-height": "var(--lh,1)",
	"letter-spacing": "var(--ls,0)",
	"flex-shrink": "0",
	"vertical-align": "middle",
	display: "inline-flex",
	"align-self": "center",
};

// In a pseudo element the body stays identical to .icon's, so the three are written once; content goes apart.
const pseudoIcon = (pseudo) => {
	const selector = (s) => `${s}::${pseudo}`;
	return [{ [symbols.selector]: selector, ...iconBody }, { [symbols.selector]: selector, content: "''" }];
};

// ---------------------------------------------------------------------------------------------------------------
const screenEntries = Object.entries(breakpoints);
const screenNames = screenEntries.map(([name]) => name).join("|");

function screenVariant(matcher) {
	const match = matcher.match(new RegExp(`^(-)?(@)?(${screenNames}):(.+)$`));
	if (!match) return undefined;
	const [, below, container, name, rest] = match;
	const index = screenEntries.findIndex(([key]) => key === name);
	const width = breakpoints[name];
	const rule = container ? "@container" : "@media";
	// min-width blocks from small to large, then max-width ones from large to small, so the narrower one wins.
	const order = (container ? 300 : 100) + (below ? 100 + (screenEntries.length - index) : index);
	return {
		matcher: rest,
		handle: (input, next) => next(within(input, `${rule} (width${below ? "<" : ">="}${width})`, order)),
	};
}

// A variant's condition is added to the ones the class already has (md:h: keeps both), instead of replacing them.
const within = (input, rule, order) => ({ ...input, parent: [input.parent, rule].filter(Boolean).join(" $$ "), parentOrder: order ?? input.parentOrder });
// Hover only where there is a mouse: on touch screens a tapped box would stay hovered.
const hovered = (input, pseudo) => within({ ...input, selector: `${input.selector}:hover${pseudo ? `::${pseudo}` : ""}` }, "@media (hover:hover)", input.parentOrder ?? 90);

function pseudoVariant(prefix, pseudo, hover) {
	return (matcher) => {
		if (!matcher.startsWith(prefix)) return undefined;
		const rest = matcher.slice(prefix.length);
		// b:icon and a:icon are classes of their own.
		if (!hover && rest === "icon") return undefined;
		return {
			matcher: rest,
			...(hover ? { handle: (input, next) => next(hovered(input, pseudo)) } : { selector: (input) => `${input}::${pseudo}` }),
			// A pseudo-element only exists with content: every class under b: / a: brings it, so none is needed for it.
			body: (body) => {
				// Only the entry that reads a real property: the one that holds only variables (--po:absolute) needs none.
				const reads = body.some(([property]) => !property.startsWith("--"));
				if (reads && !body.some(([property]) => property === "content")) body.push(["content", "''"]);
				return body;
			},
		};
	};
}

function prefixVariant(prefix, selector) {
	return (matcher) => (matcher.startsWith(prefix) ? { matcher: matcher.slice(prefix.length), selector } : undefined);
}

// 150 → .15s
const seconds = (ms) => compact(`${Number(ms) / 1000}s`);
// an-: spin, pulse, bounce, fade-in, slide-up, shake, beat → duration, timing, repetitions. Their @keyframes are in base.css.
const animations = { sp: ["1s", "linear", "infinite"], pu: ["2s", "ease-in-out", "infinite"], bo: ["1s", "ease-in-out", "infinite"], fi: [".3s", "ease-out", "1"], su: [".3s", "ease-out", "1"], sh: ["3s", "ease-in-out", "infinite"], be: ["1.6s", "ease-in-out", "infinite"] };

// State variants: the abbreviation of the CSS pseudo-class or of the aria state.
export const states = {
	ac: ":active",
	di: ":disabled",
	ch: ":checked",
	iv: ":is(:user-invalid,[aria-invalid=true])",
	op: ":is([open],:popover-open,:open)",
	fw: ":focus-within",
	fc: ":first-child",
	lc: ":last-child",
	od: ":nth-child(odd)",
	ev: ":nth-child(even)",
	se: "[aria-selected=true]",
	cr: "[aria-current]",
	ex: "[aria-expanded=true]",
};

// A state belongs to the box: it goes before ::before / ::after (ch:a: and a:ch: are the same).
const onBox = (condition) => (input) => (input.includes("::") ? input.replace("::", `${condition}::`) : `${input}${condition}`);

// [aria-selected]:bg-main — the attribute written as in CSS.
function attributeVariant(matcher) {
	const match = matcher.match(/^\[([a-z][a-z-]*(?:=[\w-]+)?)\]:(.+)$/);
	return match ? { matcher: match[2], selector: onBox(`[${match[1]}]`) } : undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// The order of the rules is the order of the CSS: when two classes set the same
// property on one box, the one further down wins (as- over ps-, lc- over ov-, ds- over gc-, the side widths over
// bw-), and the classes that only clear a value (bg-n, bd-n) come before the colours, so a colour wins over them.
const makeRules = (toneList) => [
	// Icons
	["icon", iconBody],
	[/^b:icon$/, () => pseudoIcon("before")],
	[/^a:icon$/, () => pseudoIcon("after")],
	[/^icon-o$/, () => ({
		[symbols.selector]: (s) => `${s}:not(.b\\:icon,.a\\:icon),${s}::before,${s}::after`,
		background: "var(--svg) no-repeat center / 1em 1em",
		mask: "none",
	})],
	["icon-n", { "--svg": "initial" }],

	// Behaviour, position and the box's own text
	["is-i", { isolation: "isolate" }],
	keyed("va", "--va", read("vertical-align", "--va"), { t: "top", m: "middle", b: "bottom", bl: "baseline" }),
	family(/^op-(\d+|\[.+\])$/, read("opacity", "--op"), ([, token]) => {
		const value = opacity(token);
		return value && { "--op": value };
	}),
	keyed("po", "--po", read("position", "--po"), { s: "static", r: "relative", a: "absolute", f: "fixed", st: "sticky" }),
	sized("in", "--in", read("inset", "--in"), { auto: true, full: true, negative: true }),
	sized("inx", "--inx", read("inset-inline", "--inx"), { auto: true, full: true, negative: true }),
	sized("iny", "--iny", read("inset-block", "--iny"), { auto: true, full: true, negative: true }),
	sized("int", "--int", read("inset-block-start", "--int"), { auto: true, full: true, negative: true }),
	sized("inr", "--inr", read("inset-inline-end", "--inr"), { auto: true, full: true, negative: true }),
	sized("inb", "--inb", read("inset-block-end", "--inb"), { auto: true, full: true, negative: true }),
	sized("inl", "--inl", read("inset-inline-start", "--inl"), { auto: true, full: true, negative: true }),
	family(/^(-)?zi-(\d+)$/, read("z-index", "--zi"), ([, negative, value]) => ({ "--zi": negative ? `-${value}` : value })),
	["to-e", { "text-overflow": "ellipsis", overflow: "hidden", "max-width": "100%", "white-space": "nowrap" }],
	keyed("td", "--td", read("text-decoration", "--td"), { n: "none", u: "underline", lt: "line-through", ol: "overline" }),
	keyed("tt", "--tt", read("text-transform", "--tt"), { n: "none", u: "uppercase", l: "lowercase", c: "capitalize" }),

	// Flex: everything flex is fl- and the value says which property (the direction is further down).
	family(/^fl-(\d+|a|n|i|\[.+\])$/, read("flex", "--fl"), ([, token]) => ({ "--fl": free(token) ?? { a: "auto", n: "none", i: "initial" }[token] ?? token })),
	family(/^fl-(g|ng)$/, read("flex-grow", "--flg"), ([, token]) => ({ "--flg": token === "g" ? "1" : "0" })),
	family(/^fl-(w|nw|wr)$/, { display: "flex", ...read("flex-wrap", "--flw") }, ([, token]) => ({ "--flw": { w: "wrap", nw: "nowrap", wr: "wrap-reverse" }[token] })),
	family(/^fl-(s|ns)$/, read("flex-shrink", "--fls"), ([, token]) => ({ "--fls": token === "s" ? "1" : "0" })),

	// Images and media
	keyed("of", "--of", read("object-fit", "--of"), { n: "none", f: "fill", c: "cover", co: "contain", sd: "scale-down" }),
	keyed("lt", "--lt", read("list-style-type", "--lt"), { n: "none", d: "disc", dc: "decimal" }),
	["of-t", { "object-position": "top" }],
	["of-m", { "object-position": "center" }],
	["pe-n", { "pointer-events": "none" }],
	family(/^ar-(\d+)\/(\d+)$/, read("aspect-ratio", "--ar"), ([, width, height]) => ({ "--ar": `${width}/${height}` })),
	family(/^ar-(\[.+\])$/, read("aspect-ratio", "--ar"), ([, token]) => ({ "--ar": free(token) })),
	keyed("fs", "--fs", read("font-style", "--fs"), { n: "normal", i: "italic", o: "oblique" }),
	keyed("ft", "--ft", read("font-stretch", "--ft"), { uc: "ultra-condensed", xc: "extra-condensed", c: "condensed", sc: "semi-condensed", n: "normal", se: "semi-expanded", e: "expanded", xe: "extra-expanded", ue: "ultra-expanded" }),

	// Grid rows and the place- shorthands; the align- and justify- longhands further down win over them.
	family(/^gr-(.+)$/, read("grid-template-rows", "--gr"), ([, token]) => {
		const value = tracks(token);
		return value && { "--gr": value };
	}),
	keyed("pi", "--pi", read("place-items", "--pi"), place),
	keyed("pc", "--pc", read("place-content", "--pc"), place),
	keyed("ps", "--ps", read("place-self", "--ps"), place),
	keyed("as", "--as", read("align-self", "--as"), align),

	// Screen readers
	["sr-o", { position: "absolute", width: "1px", height: "1px", overflow: "hidden", "clip-path": "inset(50%)" }],
	// :where keeps the shown state weak, so f: classes can change it (sr-f f:po-f).
	[/^sr-f$/, () => [
		{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", "clip-path": "inset(50%)" },
		{ [symbols.selector]: (s) => `${s}:where(:focus)`, position: "static", width: "auto", height: "auto", overflow: "visible", "clip-path": "none" },
	]],

	// Overflow and scrolling
	keyed("ov", "--ov", read("overflow", "--ov"), overflow),
	keyed("ox", "--ox", read("overflow-x", "--ox"), overflow),
	keyed("oy", "--oy", read("overflow-y", "--oy"), overflow),
	// position-area: a popover opens under its button, as wide as the page (-md:pa-b -md:wi-a -md:mx-16).
	["pa-b", { "position-area": "block-end span-all", "justify-self": "stretch" }],
	keyed("vi", "--vi", read("visibility", "--vi"), { h: "hidden", v: "visible" }),
	[/^sn-x$/, () => [{ "scroll-snap-type": "x mandatory", "scroll-behavior": "smooth" }, { [symbols.selector]: (s) => `${s}>*`, "scroll-snap-align": "start" }]],
	[/^sn-y$/, () => [{ "scroll-snap-type": "y mandatory", "scroll-behavior": "smooth" }, { [symbols.selector]: (s) => `${s}>*`, "scroll-snap-align": "start" }]],
	[/^sb-n$/, () => [{ "scrollbar-width": "none" }, { [symbols.selector]: (s) => `${s}::-webkit-scrollbar`, display: "none" }]],

	// Colour
	["bg-n", [colourReaders.bg, { "--bg": "transparent" }]],
	["bd-n", [colourReaders.bd, { "--bd": "transparent" }]],
	...colourRules("bg", toneList),
	...colourRules("bd", toneList),
	...colourRules("co", toneList),
	// Outline: a 2px ring in the tone, 2px away from the box (fw:ol-main).
	...colourRules("ol", toneList),
	...gradientRules(toneList),
	// Full-bleed background: the colour reaches both edges of the window.
	["bg-f", [colourReaders.bg, { "border-image": "conic-gradient(var(--bg) 0 0) fill 0 / 1 / 0 100vw", "background-color": "transparent" }]],

	// Borders, as in CSS: bd- the colour, bw- the width of all sides, btw- of one side (border-top-width). The base draws no
	// border (border:0 solid), so a width is what makes it appear; the side widths come after bw-, so they win.
	sized("bw", "--bd-w", reader({ "border-style": "var(--bd-s,solid)", "border-width": "var(--bd-w)" })),
	sized("bxw", "--bxw", read("border-inline-width", "--bxw")),
	sized("byw", "--byw", read("border-block-width", "--byw")),
	sized("btw", "--btw", read("border-block-start-width", "--btw")),
	sized("brw", "--brw", read("border-inline-end-width", "--brw")),
	sized("bbw", "--bbw", read("border-block-end-width", "--bbw")),
	sized("blw", "--blw", read("border-inline-start-width", "--blw")),
	["ff-sa", { "font-family": "var(--ff-sa)" }],
	["ff-mo", { "font-family": "var(--ff-mo)" }],
	["ff-se", { "font-family": "var(--ff-se)" }],
	keyed("fw", "--fw", read("font-weight", "--fw"), { n: "400", m: "500", sb: "600", b: "700" }),

	// Sizes
	family(/^wi-(.+)$/, read("width", "--wi"), ([, token]) => {
		const value = size(token, { auto: true, full: true, fit: true, fractions: true });
		return value && { "--wi": value };
	}),
	sized("maxw", "--maxw", read("max-width", "--maxw"), { full: true }),
	sized("minw", "--minw", read("min-width", "--minw"), { full: true }),
	sized("he", "--he", read("height", "--he"), { auto: true, full: true }),
	sized("maxh", "--maxh", read("max-height", "--maxh"), { full: true }),
	sized("minh", "--minh", read("min-height", "--minh"), { full: true }),

	// Spacing: the letters x y t r b l are the same in margin, padding, inset and borders.
	sized("mg", "--mg", read("margin", "--mg"), { auto: true, negative: true }),
	sized("mx", "--mx", read("margin-inline", "--mx"), { auto: true, negative: true }),
	sized("my", "--my", read("margin-block", "--my"), { auto: true, negative: true }),
	sized("mt", "--mt", read("margin-block-start", "--mt"), { auto: true, negative: true }),
	sized("mr", "--mr", read("margin-inline-end", "--mr"), { auto: true, negative: true }),
	sized("mb", "--mb", read("margin-block-end", "--mb"), { auto: true, negative: true }),
	sized("ml", "--ml", read("margin-inline-start", "--ml"), { auto: true, negative: true }),
	sized("pd", "--pd", read("padding", "--pd")),
	sized("px", "--px", read("padding-inline", "--px")),
	sized("py", "--py", read("padding-block", "--py")),
	sized("pt", "--pt", read("padding-block-start", "--pt")),
	sized("pr", "--pr", read("padding-inline-end", "--pr")),
	sized("pb", "--pb", read("padding-block-end", "--pb")),
	sized("pl", "--pl", read("padding-inline-start", "--pl")),
	sized("gp", "--gp", read("gap", "--gp")),
	sized("gx", "--gx", read("column-gap", "--gx")),
	sized("gy", "--gy", read("row-gap", "--gy")),
	// Room for a sticky header when jumping to an anchor: spt- on <html>, smt- on the target.
	sized("spt", "--spt", read("scroll-padding-block-start", "--spt")),
	sized("smt", "--smt", read("scroll-margin-block-start", "--smt"), { negative: true }),

	// Radius: all corners, two corners of a side, one corner.
	sized("br", "--br", read("border-radius", "--br"), { full: pill }),
	sized("brt", "--brt", { "border-start-start-radius": "var(--brt)", "border-start-end-radius": "var(--brt)" }, { full: pill }),
	sized("brr", "--brr", { "border-start-end-radius": "var(--brr)", "border-end-end-radius": "var(--brr)" }, { full: pill }),
	sized("brb", "--brb", { "border-end-start-radius": "var(--brb)", "border-end-end-radius": "var(--brb)" }, { full: pill }),
	sized("brl", "--brl", { "border-start-start-radius": "var(--brl)", "border-end-start-radius": "var(--brl)" }, { full: pill }),
	sized("brtl", "--brtl", read("border-start-start-radius", "--brtl"), { full: pill }),
	sized("brtr", "--brtr", read("border-start-end-radius", "--brtr"), { full: pill }),
	sized("brbl", "--brbl", read("border-end-start-radius", "--brbl"), { full: pill }),
	sized("brbr", "--brbr", read("border-end-end-radius", "--brbr"), { full: pill }),

	// Text: fz- first, so lh- and ls- on the same box win over the line height and spacing it brings.
	family(/^fz-(.+)$/, { "font-size": "var(--fz,1rem)", "line-height": "var(--lh,1.5rem)", "letter-spacing": "var(--ls,0)" }, ([, token]) => fontSize(token)),
	family(/^lh-(.+)$/, read("line-height", "--lh", "1.5rem"), ([, token]) => {
		const value = token === "n" ? "1" : size(token);
		return value && { "--lh": value };
	}),
	keyed("ls", "--ls", read("letter-spacing", "--ls", "0"), { 0: "0em", 1: ".025em", 2: ".05em", 3: ".1em" }),
	family(/^-ls-(1|2)$/, read("letter-spacing", "--ls", "0"), ([, key]) => ({ "--ls": key === "1" ? "-.025em" : "-.05em" })),
	family(/^lc-(\d+)$/, {
		overflow: "hidden",
		display: "-webkit-box",
		"-webkit-box-orient": "vertical",
		"-webkit-line-clamp": "var(--lc,1)",
		"line-clamp": "var(--lc,1)",
		"max-width": "100%",
	}, ([, lines]) => ({ "--lc": lines })),

	// Grid: gc- sets the columns and makes the box a grid; ds- written on the same box wins.
	family(/^gc-(.+)$/, { display: "grid", "grid-template-columns": "var(--gc)" }, ([, token]) => {
		const value = tracks(token);
		return value && { "--gc": value };
	}),
	// Flex: a direction or a wrap makes the box a flex box; ds- written on the same box wins (as with gc-), so it goes above ds-.
	family(/^fl-(r|c|rr|cr)$/, { display: "flex", ...read("flex-direction", "--fld") }, ([, token]) => ({ "--fld": { r: "row", c: "column", rr: "row-reverse", cr: "column-reverse" }[token] })),
	keyed("ds", "--ds", read("display", "--ds"), { n: "none", b: "block", i: "inline", f: "flex", if: "inline-flex", g: "grid", ig: "inline-grid" }),
	["gf-d", { "grid-auto-flow": "dense" }],
	family(/^ga-(.+)$/, read("grid-area", "--ga"), ([, token]) => {
		const value = /^\d+$/.test(token) ? `${token} / ${token}` : free(token);
		return value && { "--ga": value };
	}),
	family(/^cs-(.+)$/, read("grid-column", "--cs"), ([, token]) => {
		const value = gridSpan(token);
		return value && { "--cs": value };
	}),
	family(/^rs-(.+)$/, read("grid-row", "--rs"), ([, token]) => {
		const value = gridSpan(token);
		return value && { "--rs": value };
	}),
	family(/^cl-(.+)$/, read("grid-column-start", "--cl"), ([, token]) => {
		const value = gridLine(token);
		return value && { "--cl": value };
	}),
	family(/^rw-(.+)$/, read("grid-row-start", "--rw"), ([, token]) => {
		const value = gridLine(token);
		return value && { "--rw": value };
	}),

	// Alignment: the initials of the property (justify-content = jc).
	keyed("jc", "--jc", read("justify-content", "--jc"), { s: "start", e: "end", c: "center", sb: "space-between" }),
	keyed("ji", "--ji", read("justify-items", "--ji"), place),
	keyed("js", "--js", read("justify-self", "--js"), place),
	keyed("ai", "--ai", read("align-items", "--ai", "stretch"), align),
	keyed("ac", "--ac", read("align-content", "--ac"), place),
	keyed("ta", "--ta", read("text-align", "--ta", "start"), { s: "start", e: "end", c: "center" }),
	family(/^(-)?or-(\d+)$/, read("order", "--or"), ([, negative, value]) => ({ "--or": negative ? `-${value}` : value })),
	family(/^or-(f|l)$/, read("order", "--or"), ([, edge]) => ({ "--or": edge === "f" ? "-9" : "9" })),

	// Effects
	family(/^sc-(.+)$/, read("scale", "--sc"), ([, token]) => {
		const value = free(token) ?? (/^\d*\.?\d+$/.test(token) ? token : undefined);
		return value && { "--sc": value };
	}),
	family(/^(-)?rt-(\d+)$/, read("rotate", "--rt"), ([, negative, degrees]) => ({ "--rt": `${negative ? "-" : ""}${degrees}deg` })),
	family(/^bl-(.+)$/, { filter: "blur(var(--bl))" }, ([, token]) => {
		const value = size(token);
		return value && { "--bl": value };
	}),
	family(/^bbl-(.+)$/, { "backdrop-filter": "blur(var(--bbl))" }, ([, token]) => {
		const value = size(token);
		return value && { "--bbl": value };
	}),
	// box-shadow: the size writes the shadow; the colour (bs-main) and inset (bs-i) only change its variables.
	["bs-n", { "box-shadow": "none" }],
	family(/^bs-(\d+|\[.+\])$/, { "box-shadow": "var(--bs-i,) 0 calc(var(--bs) / 2) var(--bs) var(--bs-c,light-dark(rgb(0 0 0/.15),rgb(0 0 0/.55)))" }, ([, token]) => {
		const value = size(token);
		return value && { "--bs": value };
	}),
	["bs-i", { "--bs-i": "inset" }],
	[new RegExp(`^bs-(${toneList.join("|")})(?:/(\\d+))?$`), ([, tone, mix]) => ({ "--bs-c": mix === undefined ? `var(--${tone})` : `color-mix(in oklab,var(--${tone}) ${mix}%,transparent)` })],

	// translate: x and y share one property.
	sized("tlx", "--tlx", { translate: "var(--tlx,0) var(--tly,0)" }, { full: true, negative: true }),
	sized("tly", "--tly", { translate: "var(--tlx,0) var(--tly,0)" }, { full: true, negative: true }),

	// transition and animation: times are milliseconds. Longhands, so duration, timing and delay never overwrite each other.
	family(/^tr-(\d+)$/, { "transition-property": "color,background-color,border-color,outline-color,opacity,box-shadow,translate,scale,rotate,visibility", "transition-duration": "var(--tr)" }, ([, ms]) => ({ "--tr": seconds(ms) })),
	keyed("tr", "--trf", read("transition-timing-function", "--trf"), { e: "ease", l: "linear", eo: "ease-out", eio: "ease-in-out" }),
	family(/^trd-(\d+)$/, read("transition-delay", "--trd"), ([, ms]) => ({ "--trd": seconds(ms) })),
	["tr-n", { transition: "none" }],
	family(/^an-(sp|pu|bo|fi|su|sh|be)$/, { "animation-name": "var(--an)", "animation-duration": "var(--an-t)", "animation-timing-function": "var(--an-f)", "animation-iteration-count": "var(--an-n)", "animation-fill-mode": "both" }, ([, name]) => {
		const [time, timing, count] = animations[name];
		return { "--an": `al-${name}`, "--an-t": time, "--an-f": timing, "--an-n": count };
	}),
	family(/^and-(\d+)$/, read("animation-delay", "--and"), ([, ms]) => ({ "--and": seconds(ms) })),

	keyed("cu", "--cu", read("cursor", "--cu"), { p: "pointer", d: "default", na: "not-allowed", g: "grab", w: "wait", t: "text" }),
	keyed("ws", "--ws", read("white-space", "--ws"), { n: "normal", nw: "nowrap", p: "pre", pw: "pre-wrap" }),
	keyed("ow", "--ow", read("overflow-wrap", "--ow"), { a: "anywhere" }),
	keyed("us", "--us", { "-webkit-user-select": "var(--us)", "user-select": "var(--us)" }, { n: "none", a: "all", t: "text" }),

	["tw-b", { "text-wrap": "balance" }],
	["tw-p", { "text-wrap": "pretty" }],
	["cv-v", { "content-visibility": "visible", "contain-intrinsic-size": "auto" }],
	["pa-is", { "--pa-i": "span-inline-start" }],
	["cq", { "container-type": "inline-size" }],
];

// !px-8: the same class, every declaration with !important (the way out when something unlayered must be beaten).
function importantVariant(matcher) {
	if (!matcher.startsWith("!")) return undefined;
	return {
		matcher: matcher.slice(1),
		body: (body) => {
			for (const entry of body) if (typeof entry[1] === "string" && !entry[1].endsWith("!important")) entry[1] += " !important";
			return body;
		},
	};
}

const variants = [
	importantVariant,
	pseudoVariant("h:b:", "before", true),
	pseudoVariant("h:a:", "after", true),
	(matcher) => (matcher.startsWith("h:") ? {
		matcher: matcher.slice(2),
		handle: (input, next) => next(hovered(input)),
	} : undefined),
	prefixVariant("f:", (input) => `${input}:focus-visible`),
	prefixVariant("d:", (input) => `.dark ${input}`),
	pseudoVariant("b:", "before", false),
	pseudoVariant("a:", "after", false),
	...Object.entries(states).map(([name, pseudo]) => prefixVariant(`${name}:`, onBox(pseudo))),
	// @h: when the box marked hv is hovered
	(matcher) => (matcher.startsWith("@h:") ? { matcher: matcher.slice(3), handle: (input, next) => next(within({ ...input, selector: `.hv:hover ${input.selector}` }, "@media (hover:hover)", input.parentOrder ?? 90)) } : undefined),
	// @f: when the box marked hv has the keyboard focus
	prefixVariant("@f:", (input) => `.hv:focus-visible ${input}`),
	// hn: screens without hover (touch)
	(matcher) => (matcher.startsWith("hn:") ? { matcher: matcher.slice(3), handle: (input, next) => next(within(input, "@media (hover:none)", input.parentOrder ?? 90)) } : undefined),
	// ~ch: when an earlier sibling is checked
	prefixVariant("~ch:", (input) => `:checked~${input}`),
	attributeVariant,
	screenVariant,
];

// extraTones: colours a project adds in its @theme (--color-brand makes bg-brand, co-brand and bd-brand).
export default function alecss({ extraTones = [] } = {}) {
	return {
		name: "alecss",
		rules: makeRules([...tones, ...extraTones]),
		variants,
	};
}
