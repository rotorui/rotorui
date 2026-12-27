# Interactive components: first spec

Package: `@rotorui/angular`. Styles: `rotorcss`. Status: menu and dialog in 0.1.0-beta.2 on
npm; select and tabs built, not on npm yet.

## Problem

Menus and dialogs often break in right-to-left pages: a menu opens from the wrong edge, the arrow
keys for submenus point the wrong way, and typing Arabic letters does not find an item.

## Scope

| Part | Behaviour |
|---|---|
| Menu | Opens under its button, from the start edge or `placement="end"`. Stays on screen. |
| Submenu | Opens towards the end of the line, with the matching arrow key. |
| Dialog | Modal. Keeps focus inside, stops the page scrolling, returns a result. |
| Select | A text field with a searchable list. Works with Angular forms. |
| Tabs | One open panel. Arrow keys follow the direction of the line. |

Not included: choosing several options, loading options while typing, vertical tabs, checkable menu items, opening on hover, animation, React.

## Rules

1. Directives on plain HTML, using the browser's popover and `<dialog>`. No new dependencies.
2. A menu follows the direction of the page around it, not that of its button: a button showing a
   phone number stays left-to-right without moving the menu.
3. Keyboard behaviour follows the ARIA Authoring Practices menu button and dialog patterns.
4. Escape closes only the innermost part. Focus goes back to the button that opened it.
5. Typing finds an item with or without Arabic marks: `ا` finds `أ` and `آ`.
6. Search treats letters that keyboards type differently as the same: `ی` and `ي`, `ک` and `ك`, `ة` and
   `ه`. Labels and words that start with the search come first, also after `ال`.
7. The select goes on the page's own input, so its label, hint and error stay plain HTML. Short lists
   are better served by the browser's `<select>`.
8. The directives work without RotorCSS, but a select needs a style for `[data-active]`.

## Done means

- Placement, keys and focus are tested in both directions in Chromium, Firefox and WebKit.
- axe finds no violations with each part open, in Arabic, Urdu and English, light and dark,
  at 320px.
