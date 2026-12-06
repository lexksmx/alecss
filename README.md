# ALECSS

Utility classes made by a designer. Short names, one CSS variable per class, and only the CSS your pages use.

```html
<article class="ds-f fl-c gp-16 pd-24 br-16 bg-mute md:fl-r md:gp-24">
  <h2 class="fz-20 fw-sb co-lead">Title</h2>
  <p class="fz-14 lc-2">Text that stops after two lines…</p>
</article>
```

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

The command is still `alecss` (after installing, `npx alecss …` finds it). From the terminal, read your pages and write one stylesheet (theme, base and the utilities you use):

```sh
npx alecss "src/**/*.{astro,html}" -o public/site.css
npx alecss "src/**/*.{astro,html}" -o public/site.css --watch
npx alecss init src/site.css   # a starter file with every token
npx alecss "src/**/*.html" -o public/utilities.css --no-base
npx alecss "src/**/*.{astro,html}" --css src/site.css -o public/site.css
npx alecss "src/**/*.html" -o public/site.css --keep input,select   # force base parts no page seems to use
npx alecss catalog .vscode/alecss   # the class list for editor autocomplete (see below)
```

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
always go out. If a part is missing because the element is created somewhere the generator does not read, name it with `--keep` (CLI) or `keep: ["input", "select"]` (Vite); `all` writes every part. Comments and indentation are removed. Your own CSS file counts as a page: an element or class you only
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

Nothing is written twice: the token you set is the one in `:root`. And only the variables something reads are written
(the tones, fonts and defaults your pages, the base and your CSS do not use are left out).

Tones: `body text lead fore form menu main mute base line done fail warn info sand white black`.
Fonts: `--ff-sa` (sans, the device's own by default), `--ff-mo` (mono), `--ff-se` (serif).

## How names work

- **The family is two letters**: `bg`, `ds`, `fl`, `gc`, `mt`…
- **A third letter only means a side** (`t r b l x y`) or min/max: `int-0`, `bwb-1`, `maxw-640`.
- **When properties share a family, the value says which**: `fl-c` direction, `fl-w` wrap, `fl-1` flex.
- **Values**: a number is pixels written in rem (`16` → `1rem`, `1` → `1px`), `50p` is 50%, `1/3` a fraction,
  `f` 100%, `a` auto, `n` none, `[any_value]` anything (an underscore is a space). A leading `-` is negative: `-mt-16`.
- **Sides are logical**: `l` is the start and `r` the end, so right-to-left pages turn by themselves.

## Variants

| Variant | Meaning |
|---|---|
| `md:` | from 720px |
| `-md:` | below 720px |
| `@md:` | when the box marked `cq` is 720px or more |
| `-@md:` | when that box is below 720px |
| `h:` | hover |
| `f:` | keyboard focus (focus-visible) |
| `d:` | dark theme (`.dark` on the root) |
| `b:` `a:` | `::before`, `::after` (with `co-` and `fz-`, also the icon inside) |
| `h:b:` `h:a:` | hover on `::before`, `::after` |
| `!` | every declaration `!important` (`!px-8`, `md:!px-8`): the way out when unlayered CSS must be beaten |

Breakpoints: `xs` 384 · `sm` 480 · `s1` 528 · `s2` 576 · `md` 720 · `m1` 768 · `m2` 912 · `lg` 960 · `xl` 1200 ·
`2x` 1440 · `3x` 1536.

Dark is not a utility per se: the colour tokens are `light-dark()`, so a page changes theme by putting `.dark` or `.light` on the root.

Variants combine: `md:h:bg-main`, `d:md:ds-n`.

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
| `sn-x` `sn-y` | scroll snap (smooth) | |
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

`ds-` written on the same box wins over `gc-`.

### Alignment

`jc` justify-content · `ji` justify-items · `js` justify-self · `ai` align-items · `ac` align-content · `as` align-self ·
`pi` place-items · `pc` place-content · `ps` place-self. Values: `s` start, `e` end, `c` center, `st` stretch,
`b` baseline (`ai as`), `sb` space-between (`jc`).

### Spacing and size

A number is **pixels written in rem**: `gp-16` is `1rem`, `gp-24` is `1.5rem`, `gp-1` is `1px`. It is not a Tailwind step
(`gap-4` = 1rem), so `gp-1.5` is 1.5px, not 6px. Any number works; there is no fixed scale.

| Class | Property |
|---|---|
| `pd px py pt pr pb pl` | padding |
| `mg mx my mt mr mb ml` | margin (`a` auto, negative) |
| `gp gx gy` | gap, column gap, row gap |
| `wi he` | width, height (`a`, `f`; `wi-` also `fc` and fractions) |
| `maxw minw maxh minh` | max / min width and height |
| `ar-16/9` `ar-[21/9]` | aspect-ratio |

### Borders and radius

| Class | Property |
|---|---|
| `bd-{tone}` `bd-{tone}/30` `bd-n` | border colour, with a percentage, transparent |
| `bw-` | border width, all sides |
| `bwx bwy bwt bwr bwb bwl` | border width of some sides |
| `br-` | radius (`f` 100%) |
| `brt brr brb brl` | radius of the two corners of a side |
| `brtl brtr brbl brbr` | radius of one corner |

### Colour

`co-` text, `bg-` background, `bd-` border, each with a tone: `co-lead bg-mute bd-main` sets all three at once, each with
its own variable. A percentage mixes the tone with transparent: `bg-main/30` is 30% of main (`h:bg-main/30` on hover).
`bg-n` transparent background, `bd-n` transparent border, `bg-f` background bleeding to both edges of the window.

Plain tones need no `color-mix`. The percentage classes share one `color-mix` per family, so a page has three at most.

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
| `bx-n` | no shadow until hover |
| `sr-o` `sr-f` | only for screen readers (`sr-f` shows on focus) |

### Icons

An icon class sets `--svg` (for example `ph--eye` from an Iconify icon CSS); these paint it:

| Class | |
|---|---|
| `icon` | the element is the icon, in the text colour |
| `b:icon` `a:icon` | the icon in `::before` / `::after` |
| `icon-n` | no icon |
| `icon-o` | the icon with its own colours |

## Browsers

The base uses modern CSS on purpose: `@layer`, nesting, `light-dark()`, `color-mix()`, range media queries (`width>=45rem`),
container queries, `:has()` (two rules), `popover`, `@starting-style` and anchor positioning (`position-area`). That is the
Baseline 2025 set: current Chrome, Edge, Safari and Firefox. Older browsers lose the theme colours and the popover position,
not the layout. Also handled: `prefers-reduced-motion`, printing (always the light theme) and Windows high contrast
(`forced-colors`: checked boxes and radios).

## Tests

`npm test`. One test keeps a snapshot of the whole base (`test/base.snapshot.css`): if you change `base.css` on purpose, run
`UPDATE_SNAPSHOT=1 npm test` and read the diff before committing it. GitHub Actions runs the tests on Node 20 and 22.

## License

MIT © Alexk Aguiar
