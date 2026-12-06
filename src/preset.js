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
};

// The colour tones a project defines in its theme (base.css).
export const tones = ["body", "text", "lead", "fore", "form", "menu", "main", "mute", "base", "line", "done", "fail", "warn", "info", "sand", "white", "black"];

// Intensities: how much of the tone is mixed in (bg-300 = 35% of the tone over transparent).
const intensities = { 50: "5%", 100: "10%", 200: "20%", 300: "35%", 400: "50%", 500: "75%", 600: "100%", 700: "80%", 800: "60%", 900: "40%", 950: "20%" };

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

function size(token, { auto = false, full = false, fit = false, fractions = false } = {}) {
	return free(token)
		?? (auto && token === "a" ? "auto" : undefined)
		?? (full && token === "f" ? "100%" : undefined)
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
// Colour: a tone class (bg-main) sets the colour, an intensity (bg-300) mixes it, both read through color-mix.
function colour(prefix, property, extra = {}) {
	const p = `--${prefix}`;
	return reader({
		[`${p}-solid`]: "initial",
		[`${p}-base`]: `var(${p}-tone,var(--text))`,
		[p]: `color-mix(in oklch,var(${p}-base) var(${p}-p, 0%),var(${p}-t, var(${p}-base)))`,
		...extra,
		[property]: `var(${p}-solid,var(${p}))`,
	});
}

const colourReaders = {
	co: colour("co", "color"),
	bg: colour("bg", "background-color"),
	bd: colour("bd", "border-color", { "border-style": "var(--bd-s, solid)", "border-width": "var(--bd-w, 1px)" }),
};
// border-color reads --bd-color first, as the base controls do.
colourReaders.bd["border-color"] = "var(--bd-color,var(--bd-solid,var(--bd)))";

function colourRules(prefix) {
	const p = `--${prefix}`;
	const toneSolid = { co: "var(--fore)", bg: "#0000", bd: "#0000" }[prefix];
	return [
		[new RegExp(`^${prefix}-(${tones.join("|")})$`), ([, tone]) => [colourReaders[prefix], { [`${p}-tone`]: `var(--${tone})`, [`${p}-solid`]: `var(--${tone})` }]],
		[new RegExp(`^${prefix}-(${Object.keys(intensities).join("|")})$`), ([, level]) => [colourReaders[prefix], {
			[`${p}-solid`]: "initial",
			[`${p}-p`]: intensities[level],
			[`${p}-t`]: Number(level) >= 700 ? "var(--lead)" : toneSolid,
		}]],
	];
}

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

// The pseudo-element variants also reach an icon or sprite inside the element for colour and size, so
// b:co-main colours the ::before and the first icon alike.
const mirrored = (matcher) => matcher.startsWith("co-") || matcher.startsWith("fz-");
const iconChildren = (input) => `${input}>.svg,${input}>.icon,${input}>.b\\:icon,${input}>.a\\:icon`;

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
		parent: [`${rule} (width${below ? "<" : ">="}${width})`, order],
	};
}

function pseudoVariant(prefix, pseudo, hover) {
	return (matcher) => {
		if (!matcher.startsWith(prefix)) return undefined;
		const rest = matcher.slice(prefix.length);
		// b:icon and a:icon are classes of their own.
		if (!hover && rest === "icon") return undefined;
		return {
			matcher: rest,
			selector: (input, entries) => {
				const target = hover ? `${input}:hover` : input;
				if (!mirrored(rest)) return `${target}::${pseudo}`;
				const selector = `${target}::${pseudo},${iconChildren(target)}`;
				// h:b:co-… reads the colour of its sprite at rest too: the sprite stays in the text colour and takes
				// the tone on hover.
				const readsColour = entries.some(([property]) => property === "color");
				return hover && readsColour ? `${selector},${input}>.svg:${pseudo === "before" ? "first-child" : "last-child"}` : selector;
			},
		};
	};
}

function prefixVariant(prefix, selector) {
	return (matcher) => (matcher.startsWith(prefix) ? { matcher: matcher.slice(prefix.length), selector } : undefined);
}

// ---------------------------------------------------------------------------------------------------------------
// The order of the rules is the order of the CSS: when two classes set the same
// property on one box, the one further down wins (as- over ps-, lc- over ov-, ds- over gc-, the side widths over
// bw-), and the classes that only clear a value (bg-n, bd-n) come before the colours, so a colour wins over them.
const rules = [
	// Icons
	["icon", iconBody],
	[/^b:icon$/, () => ({ [symbols.selector]: (s) => `${s}::before`, content: "''", ...iconBody })],
	[/^a:icon$/, () => ({ [symbols.selector]: (s) => `${s}::after`, content: "''", ...iconBody })],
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
	family(/^fl-(w|nw|wr)$/, read("flex-wrap", "--flw"), ([, token]) => ({ "--flw": { w: "wrap", nw: "nowrap", wr: "wrap-reverse" }[token] })),
	family(/^fl-(s|ns)$/, read("flex-shrink", "--fls"), ([, token]) => ({ "--fls": token === "s" ? "1" : "0" })),

	// Images and media
	keyed("of", "--of", read("object-fit", "--of"), { n: "none", f: "fill", c: "cover", co: "contain", sd: "scale-down" }),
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
	[/^sr-f$/, () => [
		{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", "clip-path": "inset(50%)" },
		{ [symbols.selector]: (s) => `${s}:focus`, position: "static", width: "auto", height: "auto", overflow: "visible", "clip-path": "none" },
	]],

	// Overflow and scrolling
	keyed("ov", "--ov", read("overflow", "--ov"), overflow),
	keyed("ox", "--ox", read("overflow-x", "--ox"), overflow),
	keyed("oy", "--oy", read("overflow-y", "--oy"), overflow),
	["sn-x", { "scroll-snap-type": "x mandatory", "scroll-behavior": "smooth", "scroll-snap-align": "start" }],
	["sn-y", { "scroll-snap-type": "y mandatory", "scroll-behavior": "smooth", "scroll-snap-align": "start" }],
	[/^sb-n$/, () => [{ "scrollbar-width": "none" }, { [symbols.selector]: (s) => `${s}::-webkit-scrollbar`, display: "none" }]],

	// Colour
	["bg-n", [colourReaders.bg, { "--bg-solid": "transparent" }]],
	["bd-n", [colourReaders.bd, { "--bd-solid": "transparent" }]],
	...colourRules("bg"),
	...colourRules("bd"),
	...colourRules("co"),
	// Full-bleed background: the colour reaches both edges of the window.
	["bg-f", [colourReaders.bg, { "border-image": "conic-gradient(var(--bg) 0 0) fill 0 / 1 / 0 100vw", "background-color": "transparent" }]],

	// Borders: bw- all sides, then one side at a time.
	sized("bw", "--bd-w", colourReaders.bd),
	sized("bwx", "--bwx", read("border-inline-width", "--bwx")),
	sized("bwy", "--bwy", read("border-block-width", "--bwy")),
	sized("bwt", "--bwt", read("border-block-start-width", "--bwt")),
	sized("bwr", "--bwr", read("border-inline-end-width", "--bwr")),
	sized("bwb", "--bwb", read("border-block-end-width", "--bwb")),
	sized("bwl", "--bwl", read("border-inline-start-width", "--bwl")),
	[/^bx-n$/, () => ({ [symbols.selector]: (s) => `${s}:not(:hover)`, "box-shadow": "none" })],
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

	// Radius: all corners, two corners of a side, one corner.
	sized("br", "--br", read("border-radius", "--br"), { full: true }),
	sized("brt", "--brt", { "border-start-start-radius": "var(--brt)", "border-start-end-radius": "var(--brt)" }, { full: true }),
	sized("brr", "--brr", { "border-start-end-radius": "var(--brr)", "border-end-end-radius": "var(--brr)" }, { full: true }),
	sized("brb", "--brb", { "border-end-start-radius": "var(--brb)", "border-end-end-radius": "var(--brb)" }, { full: true }),
	sized("brl", "--brl", { "border-start-start-radius": "var(--brl)", "border-end-start-radius": "var(--brl)" }, { full: true }),
	sized("brtl", "--brtl", read("border-start-start-radius", "--brtl"), { full: true }),
	sized("brtr", "--brtr", read("border-start-end-radius", "--brtr"), { full: true }),
	sized("brbl", "--brbl", read("border-end-start-radius", "--brbl"), { full: true }),
	sized("brbr", "--brbr", read("border-end-end-radius", "--brbr"), { full: true }),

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
	keyed("ds", "--ds", read("display", "--ds"), { n: "none", b: "block", i: "inline", f: "flex", if: "inline-flex", g: "grid", ig: "inline-grid" }),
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
	family(/^fl-(r|c|rr|cr)$/, read("flex-direction", "--fld"), ([, token]) => ({ "--fld": { r: "row", c: "column", rr: "row-reverse", cr: "column-reverse" }[token] })),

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
	["tw-b", { "text-wrap": "balance" }],
	["tw-p", { "text-wrap": "pretty" }],
	["cv-v", { "content-visibility": "visible", "contain-intrinsic-size": "auto" }],
	["pa-is", { "--pa-i": "span-inline-start" }],
	["cq", { "container-type": "inline-size" }],
];

const variants = [
	pseudoVariant("h:b:", "before", true),
	pseudoVariant("h:a:", "after", true),
	prefixVariant("h:", (input) => `${input}:hover`),
	prefixVariant("f:", (input) => `${input}:focus-visible`),
	prefixVariant("d:", (input) => `.dark ${input}`),
	pseudoVariant("b:", "before", false),
	pseudoVariant("a:", "after", false),
	screenVariant,
];

export default function alecss() {
	return {
		name: "alecss",
		rules,
		variants,
	};
}
