# 05 — Sticky "Begin Workout" button

**Status:** done

## Stefan's feedback
> You have to scroll down off-screen to click Begin Workout. The button should be fixed, and only the list should scroll.

Checked on the live site: at a phone-sized viewport, all 8 exercises of Full Body push the button below the fold.

## Where
- `src/pages/WorkoutOverview.jsx`: the button is the last child inside `.page-content`.
- `src/index.css`: `.page` / `.page-content`.

## Fix
- Move the button out of `.page-content` into a new `.page-footer`:
  ```css
  .page { display: flex; flex-direction: column; height: 100dvh; }
  .page-content { flex: 1; overflow-y: auto; }
  .page-footer {
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    background: var(--bg);
    border-top: 1px solid var(--separator);
  }
  ```
- Reuse `.page-footer` for **Log Set** on the active-workout screen (it falls low once "Previous Sets" grows) and for **Finish & Save** on `WorkoutComplete`.
- Use `100dvh` rather than `100vh` so iOS Safari's toolbar doesn't cover the footer.

## Done when
- On a 375×667 screen the Begin button shows without scrolling for every workout. Scrolling moves only the exercise list.
- No content is hidden behind the footer (the list has bottom padding).
