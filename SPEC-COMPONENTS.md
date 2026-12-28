# Interactive components: first spec

Package: `@rotorui/angular`. Styles: `rotorcss`. Status: menu, dialog, select and tabs in
0.1.0-beta.3 on npm; date picker built, not on npm yet.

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
| Date | A text field with a calendar, Gregorian or Hijri (Umm al-Qura), or both with a switch. |

Not included: choosing several options, loading options while typing, vertical tabs, date ranges, times, other calendars such as the Persian one, checkable menu items, opening on hover, animation, React.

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

### Dates

9. The form value is always a Gregorian `YYYY-MM-DD` string or `null`, whichever calendar is shown. A
   `Date` would carry a time zone, which can move the day.
10. Hijri dates are Umm al-Qura, from the browser's own calendar data, so there is no table to
    download. It covers 1300 to 1600 AH; other Hijri years are refused.
11. A button opens the calendar. Tapping the field only opens the keyboard, for typing.
12. Typing accepts any digits, common separators, or eight digits without separators, because number
    keyboards on phones may have no slash. The day and month follow the order of the `locale`.
13. With both calendars, the year says which one was typed: 1300 to 1600 is Hijri.
14. The field reads left to right but lines up with the page. Digits are 0-9 unless the locale asks for
    others, as in `ar-u-nu-arab`.
15. The calendar follows the direction of the page: the left arrow key is the next day in Arabic. It keeps
    six rows, so it does not change size between months.

## Done means

- Placement, keys and focus are tested in both directions in Chromium, Firefox and WebKit.
- axe finds no violations with each part open, in Arabic, Urdu and English, light and dark,
  at 320px.
