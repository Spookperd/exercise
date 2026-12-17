# 17 — Set screen: one-glance layout, one-tap logging

**Status:** done (set branch of ActiveWorkout.jsx; verified at 375x667 light and dark, nothing scrolls)

The core user story: **mid-workout, tired, phone in one hand. I want to see what this is, what I did last week, what to do today, and log it, without scrolling.**

Source: a gym-floor UX review (2026-12-17) plus Stefan's brief. Depends on 03 (prefill), 06 (target), 13 (tokens), 14 (what/cues). Owns `ActiveWorkout.jsx`'s set-logging branch.

## Bugs found in the review (fix first)
1. **"Log Set" falls below the fold after set 1.** The "Previous Sets" card is inserted above the button (ActiveWorkout.jsx ~386–403). On the live site the button moved from y≈640 to y≈713, off-screen on a 667px phone.
2. **Contrast:** `--text3` (white at 0.3 alpha on black) is about 2.2:1 and is used for RPE targets, Skip and subs. Fixed by ticket 13's tokens; check it here.

## Tap count today vs target (one set, e.g. 80 kg × 8)
| Step | Today | Target |
|---|---|---|
| Warm-up screen | 1 | 1 (ticket 15) |
| Enter weight | ≈4 (type + dismiss keyboard) or 32× "+" | 0, prefilled |
| Enter reps | ≈4 or 8× "+" | 0, prefilled |
| Log | 1, plus a scroll from set 2 | 1, sticky |
| **Per set** | **≈10–12 + keyboard** | **1 if repeating last week, 2–3 if adjusting** |

## Layout (375×667, nothing scrolls)
```
┌───────────────────────────────────────┐
│ ‹   3 of 8 · Full Body          ⋯     │ nav. ⋯ = swap / skip / finish / discard
│ Incline DB Press            Set 2 of 3│ 22px bold. Name taps → progress (16)
│ Upper-chest press on a 30° bench  ›   │ `what` (14). › opens cues + Watch form
├───────────────────────────────────────┤
│ Last week   30 × 9   30 × 8   30 × 7  │ 15px, --text2. Taps → progress page
│ Today       32.5 kg × 8–10            │ 20px+, --accent, reason on tap (06)
│ This session  32.5 × 9                │ 13px, one line, tap to edit (07)
├───────────────────────────────────────┤
│  [−]        32.5 kg          [+]      │ 56px steppers, 56px wide numerals
│  [−]         8 reps          [+]      │
│  RPE   7   8   9   10                 │ 48px chips, optional, tap again to clear
│                                       │
│ ┌───────────────────────────────────┐ │ sticky .page-footer (05)
│ │        Log 32.5 × 8               │ │ 64px. Label echoes what will be saved
│ └───────────────────────────────────┘ │
│  Next: Seated Hamstring Curl          │ 13px
└───────────────────────────────────────┘
```

## Specific changes
- **Hero block (Last week / Today)** replaces "Target: 8-10 reps" (today 13px grey, right-aligned, the least visible text on screen) and the duplicate set-info bar.
- **The button label echoes the values** ("Log 32.5 × 8") so you can confirm with a glance, not a re-read.
- **RPE as chips** (7 / 8 / 9 / 10, plus a half-step on long-press if needed) instead of a 36px stepper with a number field.
- **Remove:** the RPE chip and muscle chip under the name (duplicated or irrelevant mid-set), the progress dots (replaced by "3 of 8" in the nav and "Next:" in the footer), and the underlined "Skip Exercise" link under Log (moved into ⋯, which opens ticket 04's sheet).
- **Superset/drop set:** one line under the name: "Superset: go straight to Lateral Raise" / "Drop set: now 15 kg". No banners in caps.
- **Feedback after logging:** the rest overlay opens with "Set 2 logged: 32.5 × 8 · Undo" at the top (ticket 08). For A1 supersets with no rest, show a 3-second toast with Undo instead.
- **Keyboard:** typing still works (tap the number), but should rarely be needed. Use `inputMode="decimal"` and select-all on focus.

## Done when
- Set 1 and set 3 look identical in layout: Log never moves, nothing scrolls on 375×667.
- Repeating last week's set is one tap.
- Both themes pass AA; every tap target is at least 48px.
