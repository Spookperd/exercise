# 0002 — "Chalk & rubber" design system, system light/dark, no emoji

**Status:** Accepted · 2026-12-17

## Context
The original UI was pure black with an orange/yellow accent, many emojis, all-caps labels, and colour used as decoration (nine muscle colours). Stefan disliked the black and yellow, wanted a slick modern look, a real light mode that follows the system setting, and above all an app usable mid-set: tired, one hand, glanceable.

## Decision
- **Palette from the gym itself:** chalk-white (`#EEF1EF`) and graphite rubber (`#101413`) bases, with one turf-green accent used only for "do this": the primary button and today's target. All colours are CSS variables at the top of `src/index.css`. Light and dark are both designed rather than inverted. QA adjusted a few values to pass WCAG AA.
- **Theme:** follows `prefers-color-scheme` by default. Settings → Appearance (System / Light / Dark) stored in the zustand store and applied as `data-theme` on `<html>`. There are two `theme-color` meta tags. The manifest uses the dark colour.
- **Type:** one family, Archivo (variable, self-hosted via `@fontsource-variable/archivo` so the PWA works offline). The one bold element is the wide, heavy, tabular numerals for weight, reps and timer (`.num-xl`, `.num-lg`, `.num-timer`).
- **No emoji**, icons from `lucide-react`. Sentence case everywhere. No gradients. Shadows only on bottom sheets.
- **Mobile first:** 48px+ tap targets, primary actions in a sticky `.page-footer` in the thumb zone, `100dvh` and safe-area insets.

## Alternatives considered
- Keep dark-only, swap the accent. Rejected: Stefan asked for a light mode, and "dark + one loud accent" is the look being replaced.
- A chart or UI component library. Rejected: the app is small, and one hand-rolled SVG chart is enough (see ticket 16).

## Consequences
- New UI must use the tokens only. No hard-coded colours or emoji (enforced in `CLAUDE.md`).
- Dead CSS from the old design remains in `index.css` and can be pruned later.
