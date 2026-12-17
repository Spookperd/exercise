# 13 — Design system: light/dark themes, new look, no emoji

**Status:** done

**Do this before any other visual ticket (05, 08, 09, 14–17).** Every later ticket builds on these tokens.

## Stefan's brief
- Follow the **system light/dark setting**. Light mode should be a real design, not dark mode inverted.
- Drop the black-and-yellow. More **slick and modern**.
- Fewer emojis.
- **Mobile first.** Used mid-set, tired, one hand.

## Direction: "Chalk & rubber"
Taken from the gym itself: chalk-white walls and bars, dark rubber flooring, and the green of a turf sled track. Calm and high-contrast, readable under harsh strip lights. One accent, used only for "do this" (the primary action and today's target). Everything else stays neutral, so the number you need stands out.

What we're avoiding on purpose: the current pure-black + orange (the generic "dark + one loud accent" look), cream + terracotta, and the SaaS kit of identical rounded cards with soft shadows and gradient washes.

### Colour tokens
Replace the `:root` block in `src/index.css`. Keep variable names stable where possible, so existing classes keep working.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#EEF1EF` chalk | `#101413` rubber | page |
| `--surface` | `#FFFFFF` | `#1A1F1D` | sheets, input wells |
| `--surface2` | `#E3E8E5` | `#252B28` | steppers, chips, pressed |
| `--line` | `#D3DAD6` | `#2F3633` | dividers (replaces `--separator`) |
| `--text` | `#14201B` | `#ECF1EE` | primary text, big numbers |
| `--text2` | `#55625C` | `#9BA7A1` | secondary |
| `--text3` | `#88948E` | `#66726C` | hints. Never for numbers you need to act on |
| `--accent` | `#0C7A5B` turf | `#4ED3A6` | primary button, today's target, progress |
| `--on-accent` | `#FFFFFF` | `#06261C` | text on accent |
| `--accent-soft` | `#0C7A5B1A` | `#4ED3A61F` | target pill bg, chart fill |
| `--up` | = accent | = accent | "add weight" signal |
| `--warn` | `#B4531B` | `#F0965C` | pain/injury skip, discard |
| `--danger` | `#C0362C` | `#FF6B5E` | delete only |

Check every text/background pair against WCAG AA (4.5:1 for body, 3:1 for the 40px+ numbers). Adjust lightness, not hue, if a pair fails.

Superset/dropset markers: use `--text` with a 3px left rule in `--accent`, not new colours. Remove the per-muscle colour map in `WorkoutOverview.jsx` (9 colours that carry no meaning). Muscle becomes plain `--text2` text.

### Theme switching
- Default: `@media (prefers-color-scheme: dark) { :root { …dark… } }`.
- Settings → **Appearance: System / Light / Dark**. Store it in zustand and set `document.documentElement.dataset.theme = 'light' | 'dark'` (absent = system). Use CSS `:root[data-theme="dark"] {…}` and `:root[data-theme="light"] {…}`.
- Add `color-scheme: light dark;` on `:root` so native inputs and scrollbars match.
- `index.html`: two theme-color tags:
  `<meta name="theme-color" content="#EEF1EF" media="(prefers-color-scheme: light)">` and the dark equivalent. Change `apple-mobile-web-app-status-bar-style` to `default`.
- `vite.config.js` manifest: `theme_color`/`background_color` → `#101413` (the manifest can't do media queries; dark is the safer splash).
- Regenerate the icons (`scripts/generate-icons.mjs`) in the new palette: a turf-green tile with a white mark. No orange.

### Type
- **Archivo** (variable, has a width axis), self-hosted via `@fontsource-variable/archivo` so the PWA works offline. One family for everything.
- Body: Archivo 400/500, `font-stretch: 100%`.
- **Numbers that matter** (weight, reps, timer, targets): Archivo 760, `font-stretch: 118%`, `font-variant-numeric: tabular-nums`, `letter-spacing: -0.02em`. This wide, heavy numeral is the app's one bold element. Everything else stays quiet.
- Scale (px): 13 meta · 15 body · 17 emphasis · 22 exercise name · 34 screen title · 56 working number · 72 rest timer.
- **Sentence case everywhere.** Remove the uppercase/letter-spaced `.section-title` and banner styles (`SUPERSET — A`, `REST`, `DROP SET`). Most of these labels can simply be deleted (see ticket 17).

### Shape and depth
- Radius scale with meaning: 20px for bottom sheets, 14px for input wells, 999px for pills/steppers, 0 for list rows (rows separated by `--line`, not boxed in cards).
- No drop shadows in light mode except bottom sheets (`0 -8px 24px rgb(0 0 0 / .08)`). In dark mode, depth comes from surface steps only.
- Remove the gradient on `.next-workout-card` and the resume banner.

### Icons instead of emoji
Add `lucide-react` (tree-shaken, ~1kb per icon). Stroke 1.75, 22px, colour `currentColor`.

| Now | Replace with |
|---|---|
| 🔥 warm-up | none (ticket 15 gives the warm-up screen real content instead) |
| 🏆 complete | none, or `Check` in an accent circle |
| 📋 empty history | `ClipboardList` |
| 🗑 delete | `Trash2` |
| 📷 image placeholder | remove (ticket 15 adds a video link) |
| 🏋 🔄 in subs sheet | `Dumbbell` / `Repeat` |
| ‹ text back arrow | `ChevronLeft` |
| ⓘ | `Info` |
| ⏸ parked | `Pause` |

### Motion
One meaningful moment: when **Log set** is tapped, the logged numbers briefly settle into the "This session" list (150–200ms). Bottom sheets slide up. Nothing animates on page load. Respect `prefers-reduced-motion`.

### Touch and reach
- Minimum tap target 48×48px. Steppers 56px.
- Primary actions live in the bottom 40% of the screen (the `.page-footer` from ticket 05).
- Use `100dvh` and safe-area insets throughout.

## Done when
- Toggling iOS/Android dark mode switches the app live. The Settings override works and persists.
- Both themes pass AA contrast on every screen (check with Chrome DevTools or axe).
- `grep -P "[\x{1F300}-\x{1FAFF}]" -r src` returns nothing.
- Screenshots of Home, Overview, Set, Rest and Complete in **both** themes, at 375×667, are attached to the PR or commit message.
