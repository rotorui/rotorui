# RotorCSS: v0.1 spec

Package: `rotorcss`. Status: 0.1.0-beta.3 on npm.

## Problem

CSS frameworks usually ship a second stylesheet for right-to-left pages and treat Arabic-script
text like Latin text. Mixed-direction pages, Nastaliq line height and phone numbers inside Arabic
sentences are left to each project.

## Scope

| Part | Contents |
|---|---|
| Tokens | Colours for light and dark, spacing, text sizes, corners |
| Text | Fonts and line height per language (Arabic, Persian, Urdu, Hebrew, Latin), headings, links, code |
| Layout | Container, stack, row, grid |
| Components | Buttons, form fields, checkboxes and radios, cards, alerts, badges, tables, navigation, breadcrumbs, menus, dialogs, select lists, tabs |
| Utilities | Text alignment, isolated left-to-right values, mirrored icons, screen-reader text |

Not in v0.1: JavaScript, utility classes for every property, web fonts,
a build-time theme.

## Rules

1. One stylesheet serves both directions, including one nested inside the other. Only logical
   properties are allowed; the build fails on a physical one.
2. Everything is in cascade layers, so a page's own CSS wins without `!important`.
3. Classes start with `r-` and variables with `--r-`.
4. Text and controls meet WCAG 2.2 AA contrast in light and dark. Controls are at least 44px high.
5. No network requests: fonts come from the reader's device.
6. At most 5 KB gzipped.

## Done means

- A layout test shows that every component is an exact mirror image in the other direction.
- axe finds no violations in the demo, in Arabic, Urdu and English, light and dark, at 320px.
- Tests pass in Chromium, Firefox and WebKit.
- The packed package works in a clean project.
