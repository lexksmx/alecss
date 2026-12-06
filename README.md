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
npm install alecss        # or: bun add alecss
```

## Use

From the terminal, read your pages and write one stylesheet (theme, base and the utilities you use):

```sh
npx alecss "src/**/*.{astro,html}" -o public/site.css
npx alecss "src/**/*.{astro,html}" -o public/site.css --watch
npx alecss "src/**/*.html" -o public/utilities.css --no-base
```

From code:

```js
import { build, readContent } from "alecss";

const { content } = await readContent(["src/**/*.astro"]);
const css = await build({ content }); // { content, base = true }
```

As a UnoCSS preset: `import alecss from "alecss/preset"`.

### Your own look

The base defines the tokens in `:root`. Override them in your stylesheet:

```css
:root{
  --main:light-dark(#2563eb,#60a5fa);
  --ff-sa:"Inter",sans-serif;
}
```

Tones: `body text lead fore form menu main mute base line done fail warn info sand white black`.
Fonts: `--ff-sa` (sans, the device's own by default), `--ff-mo` (mono), `--ff-se` (serif).

Your own CSS goes in `@layer layout{…}` (or unlayered) and wins over the utilities.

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

Breakpoints: `xs` 384 · `sm` 480 · `s1` 528 · `s2` 576 · `md` 720 · `m1` 768 · `m2` 912 · `lg` 960 · `xl` 1200 ·
`2x` 1440 · `3x` 1536.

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
| `bd-{tone}` `bd-{50…950}` `bd-n` | border colour, intensity, transparent |
| `bw-` | border width, all sides |
| `bwx bwy bwt bwr bwb bwl` | border width of some sides |
| `br-` | radius (`f` 100%) |
| `brt brr brb brl` | radius of the two corners of a side |
| `brtl brtr brbl brbr` | radius of one corner |

### Colour

`co-` text, `bg-` background, `bd-` border, each with a tone (`bg-main`) and an intensity that mixes it
(`bg-main bg-300` = 35% of main). `50 100 200 300 400 500 600` mix over transparent, `700 800 900 950` over `lead`.
`bg-n` transparent background, `bg-f` background bleeding to both edges of the window.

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

## License

MIT © Alexk Aguiar
