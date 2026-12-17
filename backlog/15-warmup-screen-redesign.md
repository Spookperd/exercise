# 15 — Warm-up screen: say what the exercise is, and how heavy to start

**Status:** done (warm-up branch; `warmupRamp` in performance.js with tests; checked at 375x667)

**Replaces the UI part of ticket 06** (06 still owns the "today's target" progression rule).

## Stefan's brief
> On the warm-up screen you lose the fidelity of what the exercise is about. Have the title, a very short description of what you want to do, and a good starting weight: half to a third, or remembering the previous one. Simple. Don't overcomplicate it with statefulness.

## Today
A 🔥 emoji, "Warm Up First", the exercise name without its variant, "Perform 2-3 warmup sets… use light weight", and two buttons. No numbers, no description.

## New layout (top → bottom, fits 375×667 without scrolling)

```
‹ Workout                                  3 of 8
──────────────────────────────────────────────────
Romanian Deadlift                      (22, bold)
Hamstrings · Barbell                    (text2)

Hinge at the hips with a barbell, slight
knee bend, bar slides down the thighs.  (what, 15)

• Push hips back, not down
• Bar stays touching your legs
• Stop when hamstrings are stretched     (cues)
▶ Watch form

┌ Warm up ───────────────────────────────────────┐
│  2 sets, then working weight                    │
│  40 kg × 8     →    60 kg × 4                   │  ← big numerals
│  Working: 80 kg × 8–10                          │
└────────────────────────────────────────────────┘

[        Start working sets        ]   ← sticky footer, accent
       Skip exercise                   ← text button, opens ticket 04 sheet
```

## Starting weight rule (deliberately simple)
- **Have history** (from `getLastPerformance`, ticket 03): W = last top-set weight.
  - 1 warm-up set → `0.5W × 8`
  - 2 or "2-3" → `0.5W × 8`, `0.75W × 4`
  - 3 → `0.4W × 8`, `0.6W × 5`, `0.8W × 3`
  - Round to the exercise increment (ticket 06; default 2.5).
- **No history:** show one line instead of numbers: "First time: warm up with an empty bar or the lightest setting, then pick a weight you could lift about 12 times." No state, no wizard.
- Nothing is tracked. Warm-up sets are not logged and there are no checkboxes. The screen is only a prompt.

## Other details
- Show `name (variant)`, e.g. "Hack Squat (Heavy)". Today the variant is dropped.
- Exercises with `warmupSets === '0'` skip this screen, as now. The set screen still shows the what/cues collapsed.
- "Start working sets" prefills the set screen with the working target.
- Copy: no emoji, no exclamation marks.

## Done when
- From the warm-up screen alone, someone who forgot the exercise knows what it is, how it should look (video one tap away) and what to load first.
- Everything fits above the fold on 375×667 in both themes.
