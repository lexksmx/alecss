# ALECSS

Utility classes made by a designer. You style a page by writing short class names in the HTML; ALECSS reads your pages
and writes a CSS file with **only** the classes you used.

```html
<article class="ds-f fl-c gp-16 pd-24 br-16 bg-mute md:fl-r md:gp-24">
  <h2 class="fz-20 fw-sb co-lead">Title</h2>
  <p class="fz-14 lc-2">Text that stops after two lines…</p>
</article>
```

What those classes mean, read from left to right:

| Class | In plain words | CSS it stands for |
|---|---|---|
| `ds-f` | display: flex | `display:flex` |
| `fl-c` | flex direction: column | `flex-direction:column` |
| `gp-16` | gap of 16 pixels | `gap:1rem` |
| `pd-24` | padding of 24 pixels | `padding:1.5rem` |
| `br-16` | rounded corners, 16 pixels | `border-radius:1rem` |
| `bg-mute` | background in the "mute" colour (a soft grey) | `background-color:var(--mute)` |
| `md:fl-r` | from tablet width up: flex direction row | inside `@media (width>=45rem)` |
| `fz-20` | font size 20 pixels (with its line height) | `font-size:1.25rem` |
| `fw-sb` | font weight semibold | `font-weight:600` |
| `co-lead` | text colour "lead" (the strongest text colour) | `color:var(--lead)` |
| `lc-2` | cut the text after 2 lines | `-webkit-line-clamp:2` |

## Why it is light

A class does not carry its property. It sets one variable, and one rule per family turns that variable into the property:

```css
.gp-16,.gp-24,.md\:gp-24{gap:var(--gp)}
.gp-16{--gp:1rem}
.gp-24{--gp:1.5rem}
@media (width>=45rem){ .md\:gp-24{gap:var(--gp);--gp:1.5rem} }
```

The generator reads your files and writes only the classes you use, with their exact names. An invented class name such
as `deco-line` never picks up a utility by accident.

## Install

```sh
npm install @alexkaguiar/alecss        # or: bun add @alexkaguiar/alecss
```

## Use

The command is `alecss`. After installing, `npx alecss …` finds it. It reads your pages and writes one stylesheet
(theme, base styles and the classes you use).

| What you want | Command |
|---|---|
| Write the CSS once | `npx alecss "src/**/*.{astro,html}" -o public/site.css` |
| Write it again every time a page changes | add `--watch` |
| Use your own CSS file (colours, fonts, extra CSS) | add `--css src/site.css` |
| Start a CSS file with every colour and font to change | `npx alecss init src/site.css` |
| Only the classes, without the theme and base styles | add `--no-base` |
| Smaller file (no line breaks) | add `--min` |
| Force base parts that no page seems to use | add `--keep input,select` (or `--keep all`) |
| Write the class list for editor autocomplete | `npx alecss catalog .vscode/alecss` |

If a class looks like ALECSS (a known family, like `gp-` or `my-`) but no rule turns it into CSS, the generator prints it:
`[alecss] 1 class(es) look like ALECSS but match no rule (typo?): my-o`. Only `class=""` and `class:list={}` are checked.

From code:

```js
import { build, readContent } from "@alexkaguiar/alecss";

const { content } = await readContent(["src/**/*.astro"]);
const css = await build({ content, css: ownCssText }); // { content, base = true, css = "" }
```

As a UnoCSS preset: `import alecss from "@alexkaguiar/alecss/preset"`.

### Margins

Text elements (`p`, `h1`–`h6`, `ul`, `ol`, `table`…) keep their natural margins, so plain text flows without classes
(first and last child have none). Where you don't want them, reset that element with `my-0`, and do the same to
anything you place inside a text block.

### Vite / Astro: written for you

```js
import alecss from "@alexkaguiar/alecss/vite";
// plugins: [...]
alecss({ content: ["src/**/*.astro"], css: "src/theme.css", out: "src/alecss.css" })
```

Add `minify: true` for production (no line breaks, no last `;`; the CLI flag is `--min`).

The CSS is written when the dev server starts and again every time a page or your CSS file changes. A build writes it once.

### Autocomplete in the editor

ALECSS has no fixed list of classes (a family takes any number), so the editor gets one built from the real rules:
`npx alecss catalog .vscode/alecss` writes `html-data.json` (about 4,000 classes, 33,000 with `h: f: d: sm: md: lg: xl:`)
and `classes.css` (one empty rule per class).

- VS Code, HTML and Astro: `"html.customData": [".vscode/alecss/html-data.json"]` in `.vscode/settings.json`, then reload the window.
- "HTML CSS Support" extension: point `css.styleSheets` at `.vscode/alecss/classes.css`.

The list holds the common values; any other value you type (`gp-17`, `wi-[calc(100%_-_2rem)]`) still works. Run the command
again after changing `@theme` colours (`--color-brand` adds `bg-brand`…). Keep the folder out of Git.

### Only what you use

The generator reads your pages and writes only the base parts they need: no `dialog` rules without a `<dialog>`, no
range, progress or file-input styles without those elements. The theme, the element defaults and the utilities you use
always go out. If a part is missing because the element is created somewhere the generator does not read, name it with `--keep` (CLI) or `keep: ["input", "select"]` (Vite); `all` writes every part. Small pieces inside a part work the same way and `--keep` forces them too: `fz-h` (`.fz-h1`…), `readonly`, `valid` (`aria-invalid="false"`), `xs`, `sm` (container widths), `modal`. Comments and indentation are removed. Your own CSS file counts as a page: an element or class you only
style there (`dialog{…}`) keeps its base part.

### Your own look

Write your own CSS file. Its `@theme{}` block changes the tokens; everything else is your CSS and is written inside
`@layer layout`, so it wins over the utilities (no need to write the layer yourself):

```css
@theme{
  --main:light-dark(#2563eb,#60a5fa);   /* replaces the default --main */
  --ff-sa:"Inter",sans-serif;
  --color-accent:light-dark(#0a7,#3dc); /* a new colour: bg-accent, co-accent, bd-accent */
}

.menu{ /* your own CSS */ }
```

```sh
npx alecss "src/**/*.{astro,html}" --css src/site.css -o public/site.css
```

The width of `.container` is a token too: `@theme{--cont-w:75rem}` (default 120rem).

Nothing is written twice: the token you set is the one in `:root`. And only the variables something reads are written
(the tones, fonts and defaults your pages, the base and your CSS do not use are left out).

### The colours (tones)

Every colour has a short name. Each one has a light and a dark value, and the page picks the right one by itself.

| Tone | What it is for |
|---|---|
| `body` | page background |
| `text` | normal text |
| `lead` | strong text: titles, important words |
| `fore` | text on top of `main` (for example a button label) |
| `form` | background of inputs and selects |
| `menu` | background of menus and popovers |
| `mute` | soft grey background (cards, blocks) |
| `base` | a little stronger grey than `mute` |
| `line` | thin borders and dividers |
| `main` | the brand colour: links, buttons, highlights |
| `done` | success (green) |
| `fail` | error (red) |
| `warn` | warning (yellow) |
| `info` | information (blue-green) |
| `sand` | warm accent (brown / orange) |
| `white` `black` | pure white and black, the same in light and dark |

### The fonts

| Token | Default |
|---|---|
| `--ff-sa` | sans-serif, the device's own font |
| `--ff-mo` | monospace |
| `--ff-se` | serif |

Use them with the classes `ff-sa`, `ff-mo`, `ff-se`.

## How names work

A class has the shape `family-value`: the first part says **what** changes, the second says **how much**.

| Part | Rule | Examples |
|---|---|---|
| The family | always two letters | `bg` background, `ds` display, `fl` flex, `gc` grid columns, `mt` margin top |
| A third letter | only means a side (`t` top, `r` right, `b` bottom, `l` left, `x` left and right, `y` top and bottom) or min / max | `int-0` top inset, `bbw-1` bottom border width, `maxw-640` max width |
| One family, several jobs | the value says which job | `fl-c` direction, `fl-w` wrap, `fl-1` flex amount |
| Sides are logical | `l` is the start and `r` the end, so right-to-left pages turn by themselves | `ml-8` is the margin at the start |

### What a value means

| You write | You get | Example |
|---|---|---|
| a number | pixels, written in rem (16 pixels = `1rem`) | `gp-16` → `1rem`, `gp-24` → `1.5rem` |
| `1` | exactly 1 pixel | `bw-1` → `1px` |
| a number and `p` | a percentage | `wi-50p` → `50%` |
| a fraction | a fraction of the parent | `wi-1/3` → `33.333333%` |
| `f` | 100% (full) | `wi-f` → `100%` |
| `a` | auto | `mt-a` → `auto` |
| `n` | none | `ds-n` → `display:none` |
| `[anything]` | any CSS value (use `_` for a space) | `wi-[calc(100%_-_2rem)]` |
| a leading `-` | a negative value | `-mt-16` → `-1rem` |

A number is **pixels written in rem**. It is not a step in a scale, so `gp-1.5` is 1.5 pixels.
Any number works; there is no fixed scale.

### Restyling the native components

`popover` and `dialog` write each property once, from the same variables the classes set, so a class on the element
changes it (`wi-256`, `lg:po-s`, `lg:ds-b`, `lg:pd-0`, `bg-n`, `bw-0`) and so can your CSS. Open and closed only change
variables. `progress` takes `co-` for the bar and `bg-` for its track.
Buttons and the current page of a `.pagination` read `--bg`, `--co` and `--bd`, so `bg-`, `co-`, `bd-` or your CSS change them:
`[role=tab][aria-selected=true]{--bg:var(--body);--co:var(--lead)}`, or in the HTML `se:co-lead`. Three have no class: `--tf` (transform), `--sh` (shadow) and `--bdf` (backdrop blur, popover only).

## Variants

| Variant | Meaning |
|---|---|
| `md:` | from 720px |
| `-md:` | below 720px |
| `@md:` | when the box marked `cq` is 720px or more |
| `-@md:` | when that box is below 720px |
| `h:` | hover, only where there is a mouse (nothing stays hovered after a tap). buttons have no automatic hover shade: write one (`h:bg-main-60`) |
| `f:` | keyboard focus (focus-visible) |
| `d:` | dark theme (`.dark` on the root) |
| `b:` `a:` | `::before`, `::after` (with `co-` and `fz-`, also the icon inside) |
| `h:b:` `h:a:` | hover on `::before`, `::after` |
| `ac:` `di:` `ch:` | `:active`, `:disabled`, `:checked` |
| `iv:` | invalid (`:user-invalid` or `aria-invalid="true"`) |
| `op:` | open: `[open]`, an open popover |
| `se:` `cr:` `ex:` | `[aria-selected=true]`, `[aria-current]`, `[aria-expanded=true]` (a selected tab, the current link, an open menu button) |
| `fw:` | `:focus-within` |
| `fc:` `lc:` `od:` `ev:` | first child, last child, odd, even |
| `@h:` | when the box marked `hv` is hovered (`hv` on the card, `@h:co-main` inside) |
| `@f:` | when the box marked `hv` has the keyboard focus |
| `hn:` | on screens without hover (touch) |
| `~ch:` | when an earlier sibling is checked |
| `[aria-selected]:` `[data-open]:` | when the box has that attribute (`[aria-selected=true]:` for a value) |
| `!` | every declaration `!important` (`!px-8`, `md:!px-8`): the way out when unlayered CSS must be beaten |

### Breakpoints

| Name | From |
|---|---|
| `xs` | 384px |
| `sm` | 480px |
| `s1` | 528px |
| `s2` | 576px |
| `md` | 720px |
| `m1` | 768px |
| `m2` | 912px |
| `lg` | 960px |
| `xl` | 1200px |
| `2x` | 1440px |
| `3x` | 1536px |
| `4x` | 1920px |

### Combining variants

| You write | It applies |
|---|---|
| `md:gp-24` | gap of 24px from 720px up |
| `-md:ds-n` | hidden below 720px |
| `md:h:bg-main` | main background on hover, from 720px up |
| `d:md:ds-n` | hidden in the dark theme, from 720px up |

### Dark theme

There is no "dark" class per colour. The colours are `light-dark()` values, so the page changes theme by itself when you
put `.dark` or `.light` on the root element (`<html class="dark">`). Use the `d:` variant only for something that must
differ beyond colour.

## Classes

### Layout

| Class | Property | Values |
|---|---|---|
| `ds-` | display | `n b i f if g ig` |
| `po-` | position | `s r a f st` |
| `in- inx- iny- int- inr- inb- inl-` | inset | size, `a`, `f`, negative |
| `zi-` | z-index | number, negative |
| `or-` | order | number, negative, `f` first, `l` last |
| `ov- ox- oy-` | overflow | `h a v s c` |
| `vi-h` `vi-v` | visibility hidden / visible (a hidden box keeps its place) | |
| `pa-b` | position-area: a popover opens under its button, across the whole page (with `wi-a` and `mx-`) | |
| `sn-x` `sn-y` | scroll snap (smooth): each child is a stop | |
| `sb-n` | hide the scrollbar | |
| `cq` | container for `@` variants | |

### Flex

| Class | Property |
|---|---|
| `fl-c fl-r fl-cr fl-rr` | flex-direction |
| `fl-w fl-nw fl-wr` | flex-wrap |
| `fl-1 fl-a fl-n fl-i fl-[…]` | flex |
| `fl-g fl-ng` | grow / no grow |
| `fl-s fl-ns` | shrink / no shrink |

### Grid

| Class | Property | Values |
|---|---|---|
| `gc-` | columns (also makes the box a grid) | `3`, tracks `1fr-300` `60p-1fr` `a-mc`, `[…]` |
| `gr-` | rows | same as `gc-` |
| `ga-1` | grid-area 1 / 1 (stack in the same cell) | number, `[…]` |
| `cs- rs-` | column / row span | number, `f` full |
| `cl- rw-` | column / row start | number, `a` |
| `gf-d` | grid-auto-flow dense: small items fill the gaps | |

`ds-` written on the same box wins over `gc-`.

### Alignment

| Class | Property |
|---|---|
| `jc-` | justify-content |
| `ji-` | justify-items |
| `js-` | justify-self |
| `ai-` | align-items |
| `ac-` | align-content |
| `as-` | align-self |
| `pi- pc- ps-` | place-items, place-content, place-self |

| Value | Means | Works with |
|---|---|---|
| `s` | start | all |
| `e` | end | all |
| `c` | center | all |
| `st` | stretch | `ai as pi pc ps ji js ac` |
| `b` | baseline | `ai as` |
| `sb` | space-between | `jc` |

Example: `ds-f jc-sb ai-c` is a row with the items spread out and centred vertically.

### Spacing and size

A number is **pixels written in rem**: `gp-16` is `1rem`, `gp-24` is `1.5rem`, `gp-1` is `1px`. It is not a step in a scale, so
`gp-1.5` is 1.5px. Any number works; there is no fixed scale.

| Class | Property |
|---|---|
| `pd px py pt pr pb pl` | padding |
| `mg mx my mt mr mb ml` | margin (`a` auto, negative) |
| `gp gx gy` | gap, column gap, row gap |
| `spt` `smt` | scroll padding top (on `<html>`), scroll margin top (on the target): room for a sticky header |
| `wi he` | width, height (`a`, `f`; `wi-` also `fc` and fractions) |
| `maxw minw maxh minh` | max / min width and height |
| `ar-16/9` `ar-[21/9]` | aspect-ratio |

### Borders and radius

| Class | Property |
|---|---|
| `bd-{tone}` `bd-{tone}/30` `bd-n` | border colour, with a percentage, transparent (it draws nothing until a `bw-` width is given) |
| `bw-` | border width, all sides |
| `btw brw bbw blw bxw byw` | border width of some sides (`btw` top, as in `border-top-width`): `bd-base btw-1` is a top border only, `bd-base bw-1 btw-2` is 1px with a 2px top |
| `br-` | radius (`f` a pill: `calc(infinity * 1px)`, never an ellipse) |
| `brt brr brb brl` | radius of the two corners of a side |
| `brtl brtr brbl brbr` | radius of one corner |

### Colour

Three families paint with a tone (see the table of colours above): `co-` the text, `bg-` the background, `bd-` the border.

| You write | You get |
|---|---|
| `co-lead` | text in the `lead` colour |
| `bg-mute` | `mute` background |
| `bd-main` | border in the `main` colour (1px solid; change the width with `bw-`) |
| `bg-main/30` | `main` mixed with transparent, 30% of it. Any number from 0 to 100 |
| `bg-main-30` | `main` lighter or darker, read literally. Below 50 the number is the % of `main` over white (`bg-main-5`: 5% `main`, 95% white). 50 is `main` itself. Above 50 the number minus 50 is the % of black (`bg-main-60`: 10% black). In dark mode white and black swap, so `h:bg-main-60` darkens a button in light and lightens it in dark. 0 is white, 100 is 50% black |
| `h:bg-main/30` | the same, only on hover |
| `bg-n` | transparent background |
| `bd-n` | transparent border |
| `ol-{tone}` | a 2px outline in the tone, 2px away from the box (`fw:ol-main`: a ring while focus is inside) |
| `bg-f` | the background reaches both edges of the window, even inside a narrow box (a full-width band) |

You can write the three on one element (`co-lead bg-mute bd-main`): each one has its own variable, so they never fight.
The percentage classes share one `color-mix` per family, so a page has three of them at most.

### Gradients and masks

| Class | What it does |
|---|---|
| `bi-t` `bi-r` `bi-b` `bi-l` `bi-45` | background-image: a gradient towards that side, or at that angle |
| `mi-t` `mi-r` `mi-b` `mi-l` `mi-45` | mask-image: the box (picture or text) fades out towards that side |
| `gs-{tone}` `ge-{tone}` | gradient start and end colour (`gs-main/40` too). An end without a colour is transparent |
| `gs-20p` `ge-80p` | where each end sits. Masks use the same two |

```html
<div class="bi-r gs-main ge-info"></div>
<div class="bi-b gs-main/40 ge-body ge-60p"></div>
<img class="mi-b gs-60p" src="photo.jpg" alt="">
```

Sides are physical here: they do not flip on right-to-left pages. `bi-` replaces any background picture of the element
(the arrow of a `select`, the hover shade of a button), and `mi-` does not go on an element that paints an icon.

### Text

| Class | Property | Values |
|---|---|---|
| `fz-` | font-size, with its line height | pixels, `in` inherit |
| `fw-` | font-weight | `n` 400, `m` 500, `sb` 600, `b` 700 |
| `lh-` | line-height | pixels, `n` 1 |
| `ls-` `-ls-` | letter-spacing | `0 1 2 3`, `-1 -2` |
| `lc-` | line clamp | lines |
| `ta-` | text-align | `s e c` |
| `tt-` | text-transform | `n u l c` |
| `td-` | text-decoration | `n u lt ol` |
| `fs-` | font-style | `n i o` |
| `ft-` | font-stretch | `uc xc c sc n se e xe ue` |
| `va-` | vertical-align | `t m b bl` |
| `ff-sa ff-mo ff-se` | font family | |
| `to-e` | one line with ellipsis | |
| `tw-b tw-p` | text-wrap balance, pretty | |

### Effects and the rest

| Class | Property |
|---|---|
| `op-` | opacity (`op-5` .5, `op-50` .5) |
| `sc-` | scale |
| `rt-` `-rt-` | rotate in degrees |
| `bl-` `bbl-` | blur, backdrop blur |
| `of-` | object-fit (`n f c co sd`) |
| `lt-` | list-style-type (`n d dc`): `lt-n` removes the bullets |
| `of-t` `of-m` | object-position top, center |
| `pe-n` | pointer-events none |
| `is-i` | isolation |
| `cv-v` | content-visibility visible |
| `bs-4 bs-8 bs-16 bs-32` | box-shadow, the number is the blur in pixels; `bs-n` none, `bs-i` inset, `bs-main` `bs-main/30` its colour |
| `tr-150` `tr-n` | transition (colours, opacity, shadow, translate, scale, rotate, visibility), in milliseconds |
| `tr-e tr-l tr-eo tr-eio` `trd-100` | transition timing and delay |
| `tlx- tly-` `-tly-4` | translate |
| `an-sp an-pu an-bo an-fi an-su an-sh an-be` `and-100` | animation: spin, pulse, bounce, fade-in, slide-up, shake (with a pause), heartbeat; delay |
| `cu-` | cursor: `p d na g w t` |
| `ws-` `ow-a` | white-space `n nw p pw`; overflow-wrap anywhere |
| `us-` | user-select `n a t` |
| `sr-o` `sr-f` | only for screen readers (`sr-f` shows on focus; `f:` classes can change how, as in `sr-f f:po-f`) |

### Icons

An icon class sets `--svg` (for example `ph--eye` from an Iconify icon CSS); these paint it:

| Class | |
|---|---|
| `icon` | the element is the icon, in the text colour |
| `b:icon` `a:icon` | the icon in `::before` / `::after` |
| `b:` `a:` + any class | that class on `::before` / `::after`. The class brings `content:''`, so the pseudo-element exists (`a:po-a a:in-0` stretches a link over its card) |
| `icon-n` | no icon |
| `icon-o` | the icon with its own colours |

## Browsers

The base uses modern CSS on purpose: `@layer`, nesting, `light-dark()`, `color-mix()`, range media queries (`width>=45rem`),
container queries, `:has()` (two rules), `popover`, `@starting-style` and anchor positioning (`position-area`). That is the
Baseline 2025 set: current Chrome, Edge, Safari and Firefox. Older browsers lose the theme colours and the popover position,
not the layout. Also handled: `prefers-reduced-motion`, printing (always the light theme) and Windows high contrast
(`forced-colors`: boxes, radios, switches, icons and the focus of fields).

## Built with

| Technology | What it does in ALECSS |
|---|---|
| [UnoCSS](https://unocss.dev) (`@unocss/core`) | the engine that turns the classes found in your pages into CSS |
| [fast-glob](https://github.com/mrmlnc/fast-glob) | finds the files to read |
| [chokidar](https://github.com/paulmillr/chokidar) | watches them for `--watch` |
| [Node.js](https://nodejs.org) | runs the command and the tests (version 20 or newer) |
| [Vite](https://vite.dev) | optional: the plugin that writes the CSS while you work, also in Astro |
| [Iconify](https://iconify.design) | optional: the icon sets the `icon` classes paint |
| Modern CSS | cascade layers, nesting, variables, `light-dark()`, `color-mix()`, container queries and `popover` |

## Tests

`npm test`. One test keeps a snapshot of the whole base (`test/base.snapshot.css`): if you change `base.css` on purpose, run
`UPDATE_SNAPSHOT=1 npm test` and read the diff before committing it. GitHub Actions runs the tests on Node 20 and 22.

## License

MIT © Alexk Aguiar
