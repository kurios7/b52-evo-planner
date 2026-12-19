# PART 1: done (deployed 2026-12-12, about 12:35 AM EST)

## Delete bug
**Cause:**
1. The **active** plan (the one you just generated) had no Delete button at all. My plans showed only an "Active" tag for it, and the Plan tab had no delete.
2. Every delete or "are you sure" step used the browser's `window.confirm()`. That's unreliable in iPhone Home-Screen web apps and previews, so tapping Delete on a saved plan could do nothing.

**Fix:**
- There's a new in-app confirm sheet (`ask()` in `src/wiz.js`, shown in `#confirmHost`) with big 48 px **Cancel** and **Delete plan** buttons.
  - It replaces **all 12** `confirm()` calls: plans, profile, logs, discard workout, regenerate, reset, imports, and saving an empty workout.
- You can now delete **any** plan:
  - With the **Delete plan** button on the Plan tab.
  - With the **Delete** button on the Active row in My plans.
  - Saved plans still have their own Delete button.
- What happens when you delete the active plan:
  - Your most recent saved plan becomes active.
  - If there's no saved plan, you see the "build a plan" screen.
  - Workout logs are always kept.
- On phones, the plan-row buttons are now at least 44 px tall.

## Tempo
- Tap any **tempo** value (marked with a small "?") in Plan, Today, or an exercise's "Harder" tip. A sheet explains it in this order: **lower – pause – lift**, in seconds, with each number broken out. X means lift fast but under control.
- I checked every tempo string in the app: 2-0-1, 2-1-1, 3-1-1 and 2-0-X. All of them already use lower-pause-lift order, so none needed changing.
- The Progressive Volume style blurb now explains 3-1-1 right where it's mentioned.
- README: added the sections "What 'tempo 3-1-1' means" and "Deleting a plan".

## Tests
- New e2e checks:
  - Delete opens the in-app sheet, and Cancel keeps the plan.
  - Deleting a saved plan works.
  - Deleting the active plan promotes the newest saved plan.
  - On the phone (real taps): delete through to no plan, then the build screen shows, and Today still works.
  - Tapping a tempo value opens the explanation.
  - Any native browser dialog now counts as a failure.
- Results:
  - webkit-iphone: 92/92
  - chromium: 190/190
  - firefox: 188/190. The 2 failures are the known Firefox "InvalidStateError: Navigated away from page" error, which comes from the test harness, not the app.
- Syntax check: ES2017 OK.

## Deploy
- Service-worker cache: 1bc10009ab → **32a03989a6**.
- Netlify deploy 6b1cdc68d76fda8b9fb04cee.
- https://b52-evo-planner.netlify.app returns 200, and the new code is in the live HTML.
- If the Home-Screen app still shows the old version, close it and open it again (the update loads on the next launch).
