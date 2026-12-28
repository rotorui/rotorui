# rotorcss

A small CSS framework where one stylesheet works in right-to-left and left-to-right pages.
About 3 KB gzipped, with no JavaScript. [Demo](https://rotorui.github.io/rotorui/css/)

- Set `dir` and `lang` as usual. Everything mirrors, including one direction inside another.
- Fonts and line height for Arabic, Persian, Urdu (Nastaliq), Hebrew and Latin text.
- Light and dark colours.
- Your own CSS always wins, because the framework is in cascade layers.

```sh
npm install rotorcss@beta
```

```css
@import "rotorcss";
```

Or link `node_modules/rotorcss/dist/rotor.min.css` from your page.

```html
<form class="r-card r-stack">
  <div class="r-field">
    <label class="r-label" for="name">Name</label>
    <input class="r-input" id="name">
  </div>
  <button class="r-btn r-btn-primary">Save</button>
</form>
```

| Group | Classes |
|---|---|
| Layout | `r-container`, `r-stack`, `r-row`, `r-grid`, `r-push` |
| Gaps | `r-gap-s`, `r-gap-l`, `r-gap-xl` |
| Buttons | `r-btn` with `r-btn-primary`, `r-btn-danger` or `r-btn-quiet`. `aria-pressed` and `aria-current` show it as selected |
| Forms | `r-field`, `r-label`, `r-input`, `r-check`, `r-hint`, `r-error` |
| Surfaces | `r-card` |
| Messages | `r-alert`, `r-badge` with `r-tone-info`, `r-tone-success`, `r-tone-warning` or `r-tone-danger` |
| Tables | `r-table`, `r-num` for number cells, `r-scroll` around wide tables |
| Navigation | `r-nav` with `r-nav-column`, `r-crumbs`. Mark the current page with `aria-current="page"` |
| Interactive parts | `r-menu`, `r-dialog`, `r-tabs`, `r-options` (select list), `r-date` (field with a calendar button), `r-calendar`. [`@rotorui/angular`](https://www.npmjs.com/package/@rotorui/angular) makes them work |
| Text | `r-start`, `r-center`, `r-end`, `r-soft`, `r-small`, `r-large` |
| Direction | `r-ltr` for phone numbers and codes, `r-flip` for arrows |
| Accessibility | `r-sr-only` |

## Change the look

```css
:root {
  --r-accent: light-dark(#7a3e00, #ffb870);
  --r-on-accent: light-dark(#fff, #2b1500);
  --r-radius: .25rem;
}
```

Use `data-theme="light"` or `data-theme="dark"` on any element to fix its colours. Set
`--r-gap` on a layout, or `--r-min` (smallest column) on `r-grid`, for one-off sizes.

## Tables

```html
<div class="r-scroll" tabindex="0" role="region" aria-label="Bills">
  <table class="r-table">
    <tr><th scope="row">January</th><td class="r-num">-150.00</td></tr>
  </table>
</div>
```

`r-num` lines digits up on the right in both directions and keeps the minus sign in front. Outside
a card, set `--r-scroll-bg` on `r-scroll` to the colour behind the table.

## Good to know

- Colour alone does not explain an alert or badge, so say what it means in the text.

- It styles plain elements such as headings and links, and removes their margins. Use `r-stack`
  for spacing.
- Styles outside a cascade layer, such as Bootstrap's, override RotorCSS.
- No fonts are downloaded. Nastaliq appears only if the reader's device has such a font.
- Needs a browser from mid-2024 or later (`light-dark()`, `:dir()`, `lh`).

MIT licensed.
