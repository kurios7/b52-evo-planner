# UX pass: first-time phone user (iPhone 13, 390 px)

Round 1 deployed at about 12:55 AM EST (SW cache c60bc83095). Round 2, with Testy's fixes, is below.

Screenshots are in `screenshots/ux/before/` and `screenshots/ux/after/` (same tour: onboarding → Plan → Today → logging a set → Log → Progress → My plans → switching style → share → More → library → settings → profile). Side by side: `screenshots/ux/ux-before-after.png`. To re-run the tour: `tools/ux_tour.py before|after`.

## What was confusing (before)
1. **8 tabs in a sideways-scrolling top bar.** "Library", "Machine & Safety" and "Settings" were off-screen. "Profile" came first, and "Log / History" was split into two ideas.
2. **No clear "what do I do next."** After setup, Plan showed **six equal buttons** (Regenerate, Delete, Print, Share, Import, Default plans) before any content, and there was no Start button.
3. **Today opened with form controls** (Week dropdown, Day dropdown, "Load", a date field) before the workout. Nothing explained how to log a set.
4. **Jargon with no explanation:** RPE, W4·DL / deload, 1RM, tempo, drop set, and "leave reps in reserve."
5. **Empty screens were dead ends:** Log and Progress just said "nothing yet."
6. There was no "how this works" overview anywhere.

## What changed (after)
- **Bottom tab bar on phones: Today · Plan · Log · Progress · More.** Five big 60 px tabs with icons, fixed at the bottom where your thumb is. On desktop it stays a simple top row with the same 5 tabs.
- **New "More" screen** with large rows, each with a one-line description: My plans, Change workout style, Share my plan, Profile & preferences, Exercise library, Machine & safety, Settings & backup, How this app works, What the words mean.
- **One primary action per screen:**
  - **Plan:** a big **Start today's workout →** button (it says "Continue…" when a workout is in progress). Below it are just **My plans** and **Share plan**. Everything else (Regenerate, Print, Import, Browse all styles, Delete plan) is behind **More options ▾**.
  - **Today:** the workout comes first. Week, day and date are tucked behind **Change day / date**. The page ends with a full-width **Finish & save workout** button.
  - **Log / Progress empty states:** a short explanation plus a **Go to today's workout →** button.
- **First-run "How it works" card** on Plan, 3 steps: Check Today → Log as you go → Finish & save. **Got it** hides it for good, and you can reopen it from More → How this app works.
- **"How to log" hint** on Today: do a set, type the weight and reps, tap ✓, and the rest timer starts by itself; tap an exercise name for how-to.
- **Plain-language labels:**
  - "RPE 7.5" became **"effort 7.5/10 ?"** and the column header became **Effort**.
  - "W4·DL" became **"W4 easy"**, with an "Easy week (a deload ?)" banner.
  - "Estimated 1RM" became **"Strength estimate (1RM ?)"**.
  - "Log / History" became **Log**.
  - "Default plans" became **Browse all styles**.
  - "Generate plan" became **Build my plan →**.
  - "Leave reps in reserve" became "stop each set with a couple of reps still in the tank."
- **Tap-to-explain for every jargon word** (the small **?**): effort/RPE, tempo (with the lower-pause-lift breakdown), deload, 1RM, drop set. There's also a full **"What the words mean"** glossary under More.
- **Tap targets:** bottom tabs 60 px, primary buttons 56 px, week buttons 44 px, More rows 64 px, plan-option buttons 46 px. The rest timer, toasts and error bar sit above the tab bar.
- **Look is unchanged:** black and white, bold tight Switzer type, IBM Plex Mono labels, no ornamental borders.

## Tests
New e2e checks:
- the first-run guide and the primary Start button show, and "Got it" persists
- the guide can be reopened from More, and the glossary works
- the phone shows 5 bottom tabs ≥ 56 px
- tapping "effort" explains RPE
- the More screen lists every section
- the delete and tempo checks from PART 1 still pass (they now go through More options)

All tab navigation in the tests now goes through the new nav (`go()` helper).


## Round 2: Testy's usability review (`testy/usability-report.md`, 22 issues)

| # | Issue | Status | What changed |
|---|---|---|---|
| H1 | "Powered by Netlify" badge covers controls | **Worked around** | The badge is Netlify's free-plan "Powered by Netlify" iframe (`#nl-badge-frame`, injected by `/.netlify/scripts/hud`). I tried to turn it off via the API (`built_with_badge_enabled:false`) and got **HTTP 422 "Removing the Netlify badge is not available on this plan"**. Removing it needs a Netlify Personal plan ($9/mo); that's the user's call, so nothing was bought. Instead, the app measures the badge (`badgeWatch()`), sets `--badge`, and lifts the bottom tab bar, the wizard Next/Back footer and the rest timer above it. On phones, toasts now show at the top. The test injects a fake badge and checks the tabs and the timer's Stop/+15s are still tappable. If a visitor taps "Hide this badge", the space closes up again. |
| H2–H5 | No nav, no start, jargon, Today opened with forms | Fixed (round 1) | Bottom tabs + More, Start button, How it works, effort/tempo/deload/1RM help, workout first on Today. |
| M1 | ✓ on an empty set logged "65×0" | Fixed | ✓ with empty reps fills in the **target reps** and shows a toast ("Logged 10 reps (the target). Change the number…"). With no target, it refuses and focuses the reps box. It never saves 0 reps. |
| M2 | Finish saved silently with 2 of 17 sets | Fixed | Asks "Save with 2 of 17 sets ticked?". After saving, a "Workout saved: Nice work" summary shows the next workout. |
| M3 | Overlapping plan/style paths | Fixed | The **Style bar is the one route**. "Browse all styles → Use this style" now opens the same switch sheet (keep a copy, warning). Regenerate is renamed **"Rebuild this plan"**, and its sheet explains the difference and points to the Style bar. The chips fade at the edge and scroll to the active style. |
| M4 | My plans cramped, identical copies | Fixed | Buttons sit under the text and are 44 px tall, labelled **"Switch to this plan"**. Copies are named "Progressive Volume (copy Dec 12, 1:12 AM)". Delete confirmations name the plan. (No rename yet.) |
| M5 | Bare "OK" on destructive actions | Fixed | All of them use the in-app sheet with named danger buttons: "Delete Jon and all logs", "Erase everything" then "Yes, erase it all", "Rebuild plan", "Delete plan". **Delete profile moved** off the Profile save row into a **Danger zone** card in Settings. |
| M6 | Share: 3 options, no guidance | Fixed | A big **Copy link** comes first ("Easiest: paste in a text…"). "Other ways to share" (code, .json, each with one line of guidance) is collapsed. Copy buttons change to "Copied ✓". The Settings section is now **"Share the app itself"**, with the hosted link and a Copy app link button. File and self-hosting steps are tucked away. |
| M7 | Wizard silent defaults, selection unclear | Fixed | The body step says "We filled in typical numbers. Change them to yours…". Selected cards get a ✓. The Style step scrolls the selected style into view. |
| M8 | Unexplained numbers | Mostly | "workouts done this week (of 3 planned)". A one-point 1RM chart says "Only one workout so far. Log this exercise again to see a trend line." The Epley text is in plain words. (Log row expander unchanged.) |
| M9 | Tap targets < 44 px | Fixed (phone) | On phones every `.btn.sm`, style chip and summary row is now at least 44 px. Set ✓ boxes are 36 px. Tempo/effort "?" links get a 44 px hit area. Timer buttons are 48 px. |
| M10 | Rest timer covered the set rows | Fixed | On phones it's a slim full-width bar just above the tab bar, with 48 px +15s / Stop buttons. |
| L1 | Toasts narrow / covered | Fixed | Full width at the top on phones. |
| L2 | Settings share text | Fixed | See M6. |
| L3 | "Save only" unclear | Fixed | "Save only (keeps your current plan)". |
| L4 | Date formats | Not done | Low impact. |
| L5 | "Rest 90s" button | Fixed | "Start 90s rest timer". |
| L6 | Wizard error lingering | Checked | The error is cleared on each step change (`W.err=""` after render). I couldn't reproduce it on screen. |
| L7 | No-plan state two steps | Fixed | "Build my plan →" plus "Pick a style first". |

## Round 2 results (deployed at 1:33 AM EST)
- Netlify deploy 6b1cea881967ae0b513f4c3f, SW cache **7b22f1eb6a**. The live site returns 200 with the new code.
- Tests:
  - chromium 204/204 · webkit 204/204 · firefox 204/204
  - webkit-iphone 106/106 · chromium-pixel 106/106
  - deploy_test 14/14
- On the live site in iPhone emulation, the real Netlify badge is present, the layout makes room for it (70 px), and all 5 tabs can be tapped.
- **The badge itself is still shown** because it can't be turned off on Netlify's free plan. Evidence is in `NETLIFY-BADGE.md`. The options are a paid Netlify plan or moving to GitHub Pages.

## Core finisher (Jon's request, Dec 12 2026)
- Every workout day now ends with a **core finisher**: 2–3 core moves, about 5–8 minutes, with 30-second rests. It has its own heading on the Plan and Today screens ("Core finisher · ≈6 min · Anti-extension + Rotation / anti-rotation").
- **Categories rotate across the week** (day 1: anti-extension → rotation → flexion, day 2 starts with rotation, day 3 with flexion):
  - Anti-extension: forearm plank, dead bug, **landmine rollout (new)**
  - Rotation / anti-rotation: Pallof press, cable woodchop (high→low), cable lift (low→high), landmine rotation, side plank
  - Lower abs / flexion: hanging knee raise, **hanging straight-leg raise (new)**, kneeling cable crunch
- **Lighter on heavy squat/deadlift days** (any strength day whose main lift is a squat or hinge): 2 moves, 2 sets each, and no cable crunch (no loaded spinal flexion). The Plan and Today screens say "kept light today to spare your lower back after heavy legs". Yoga/mobility days get 2 bodyweight-only moves.
- Beginners get 2 sets and skip the straight-leg raise. A 3-move finisher that would run over 8 minutes drops to 2 moves.
- **Time budget:** the finisher counts toward the day's estimate. If the day runs over, accessory sets and accessory exercises are trimmed first, so main lifts and the finisher stay. Template "core" slots inside the main workout are replaced by the finisher, so abs aren't doubled up. Across all 6 styles × 3 levels × 2–6 days × 30/45/60 min, no day goes more than 5 minutes over budget.
- **Preference:** "Add a core finisher to every workout", on by default. It's a card in the onboarding Preferences step and a checkbox in Profile & preferences. Turning it off and choosing "Save & generate plan" removes the finisher.
- **Existing plans:** if the preference is on and the plan has no finisher, the Plan screen shows "New: core finisher" with an **Add core finisher** button. It adds the finisher to every day in place and keeps your edits and logs. Rebuilding the plan adds it too.
- Shared plan links/files keep the finisher.
- Two new library exercises, each with B52 setup, steps, cues, common mistakes, easier/harder options and safety notes: `lm_rollout` and `hanging_leg_raise`. The library now has 87 exercises. Both are on the art list (`figure-art/ART-LIST.md`).
- Tests: `tests/core_check.js` runs the engine over 540 profiles and checks 2–3 moves per day, 3.5–9 min, all three categories each week, no cable crunch on heavy-leg days, no doubled-up core, the time budget, the share round-trip and the default-on setting. The e2e suite (phone profiles) adds 7 checks: default on, Plan heading, Profile toggle, off + rebuild, the Add button for an existing plan, in-place update within budget, and Today log rows.

## Testy regression report (job 2): fixes
| # | Issue | Status | What changed |
|---|---|---|---|
| M1 | Negative or absurd logged sets saved, which wrecked totals | **Fixed** | Weight must be 0–1000 lb (0–454 kg), reps/seconds 0–600 and whole numbers, effort 1–10. A bad entry is rejected: the box goes back to its previous value, gets a dashed outline, and a message appears under the set grid ("Weight can't be negative.", "That's more than 600 reps/seconds…"). The inputs have min/max. Finish & save never stores an out-of-range value. **Repair:** on load, any old log set with an impossible weight/reps is zeroed (and RPE outside 1–10 cleared), so Log and Progress totals are correct again. |
| M2 | iPhone landscape leaves ~60 px of content | **Fixed** | In short landscape (height ≤ 450 px) the header is no longer sticky and scrolls away. On phones the 5 tabs become a slim 72 px rail down the left side, so the full height is content and the badge (bottom right) covers no tab. The rest timer sits flush at the bottom with its buttons kept left of the badge. |
| M3 | Zero-day plan imports and blanks Today; garbage asks "Replace?" first | **Fixed** | A new `validateShare()` runs before the prompt and inside `shareToPlan`. It rejects non-plans, empty `days`, more than 7 days, and days with no known exercises. Messages are friendly: "This plan has no workouts in it…", "That doesn't look like a B52 plan. Paste the whole link or code…". The Replace prompt now names the plan and its workout count, has a "Replace plan" button, and warns if the file comes from a newer app version (m12). |
| M4 | Scrolling dialogs under the badge | **Fixed** | Dialogs, their scrolling lists (Swap, Add exercise) and the confirm sheet get `var(--badge)` bottom padding, so the last row and button scroll clear. |
| m5 | Log volume in lb for kg profiles | **Fixed** | Shows kg volume when the profile uses kg. |
| m6 | Profile accepts age 5 | **Fixed** | Save checks age 13–95 and body weight, and clamps minutes to 20–120. |
| m7 | Raw browser errors on import | **Fixed** | All decode/inflate/atob/JSON errors map to one friendly message. |
| m8 | Bare "OK" confirms | **Fixed** | Every `ask()` now has a named button: Discard workout, Remove exercise, Replace workout, Replace plan, Delete workout log, Remove sample, Replace all data (destructive ones styled as danger). |
| m9 | Same-minute copies share a name | **Fixed** | Copy names include seconds ("copy Dec 12, 1:43:07 AM") and get a "#2" suffix if a copy with that name already exists. |
| m10 | Offline WebKit page errors | **Fixed** | The service worker no longer caches `/.netlify/*` (the badge script). Offline, it answers with an empty 204. Other offline misses get a 504 instead of `Response.error()`. |
| m11 | lb↔kg round trip drifts (165 → 164.9) | **Fixed** | Toggling the unit no longer re-reads the rounded display value into the stored weight. |
| m12 | Future-version JSON imports silently | **Fixed** | Warning added to the Replace prompt. |
| m13 | 22 px warm-up checkboxes | **Fixed** | On phones, checklist rows are 44 px tall with 26 px boxes. Set ✓ stays 36 px inside a 44 px cell. |
| m14 | "LOCKED" jargon | **Fixed** | The tag now reads "your pick" (with a tooltip) and is in the glossary. |

Deployed Dec 12 2026, about 2:35 AM ET. SW cache b52-planner-647a1a0ab0. Tests: desktop 612/612, phones 272/272, core_check 0 bad, deploy 14/14.

## Testy retest of build 647a1a0ab0: fixes (deployed, SW cache ca7ec672b0)
| # | Issue | Fix |
|---|---|---|
| m10 | Offline WebKit `TypeError: Response cannot have a body with the given status` | The service worker's offline reply for `/.netlify/` is now `new Response(null,{status:204})`. |
| N1 / M2 | Landscape: badge over the wizard Next and Plan Start/Continue buttons | In short landscape these rows get right padding equal to the measured badge width (`--badgew`), so the buttons end before the badge. |
| M4 | 320 px and landscape: My plans Switch/Delete buttons under the badge | Dialogs are capped at `100vh − 8vh − badge`, and their content scrolls inside them, so no dialog content can sit in the badge zone, at any scroll position. Confirm sheets get the same cap. |
| N2 | Finish saved unticked sets with 0 reps | Typing 0 reps is rejected with "Reps can't be 0…", and Finish never saves a set with 0 reps. |
| N3 | Core off + "Save only" left the finisher in the plan | "Save only" now applies the core setting directly: it removes the finisher (toast "Saved. Core finisher removed from every workout") or adds it back. Shared plans are left as they are. |
| (a) | Dashed border of the effort/tempo "?" button drew a fake strikethrough on the next line | The underline is now `text-decoration: underline dashed` on the text. The 44 px hit area is unchanged. |
| (b) | Anchored headings hidden under the sticky header | `html{scroll-padding-top}` plus `scroll-margin-top` on `.corehead`, `.card`, day articles and h2/h3, using the measured header height (`--header-h`). Both are 8px in landscape. |
Tests: 904/904 end-to-end (5 new phone checks) and 14/14 deploy. Art untouched.

## Testy round 2 (build ca7ec672b0): fixes (deployed, SW cache cd371cb534)
| # | Issue | Fix |
|---|---|---|
| R2-1 | Landscape: badge over "Change day / date", Effort fields, More rows | In short landscape, `main` gets right padding of `var(--badgew)` (the measured badge width) and bottom padding of `var(--badge)`. All content stays left of the badge at every scroll position. The badge stays visible (no hiding). |
| R2-2 | Tempo/effort "?" hit boxes overlapped the next line (only ~34 px tappable, ~19 px at 320 px) | On phones the buttons are `inline-flex`, min 44×44 px, with no negative margin. Each line is its own 44 px target. Measured: 44 px box, fully tappable, at 320 px, iPhone 13 and landscape. |
| R2-3 | Offline deep path logs errors for `/some/manifest.webmanifest` and `/some/sw.js` | The page works out the app's folder from the controlling service worker's URL (or from the path), and points the manifest link and SW registration there. Paths stay relative, so a GitHub Pages subpath like `/repo/` works. The SW answers offline misses of `manifest.webmanifest`/`sw.js` with the cached root file, and other misses with an empty 204. |
Check script: `tools/round2_check.py [live-url]`. Tests: 904/904 e2e, 14/14 deploy, core check 0 bad. Art untouched.

## Testy round 3 (build cd371cb534): fixes (deployed, SW cache fbabc640e8)
| # | Issue | Fix |
|---|---|---|
| R3-1 | Landscape: blanket right padding squeezed Plan text | Removed `main` right padding. New `badgeInset()` runs on scroll, resize, render and every 0.7 s. In short landscape it adds right padding only to blocks that are in the badge's vertical band at that moment (cards, exercise rows, day bar, More rows...), so everything else is full width. In short landscape the Plan Swap/Edit/↑/↓/✕ buttons now wrap under the exercise text, as on phones. `round2_check.py`: no control under the badge in landscape, 320 px or iPhone, locally and live. |
| R3-2 | Wrapped tempo/effort line started with "·" | Each "·" is now grouped with the item before it (`<span class="nb">`, nowrap), so a wrapped line starts with tempo or effort. The 44 px targets are unchanged (still fully tappable). |

## Testy round 4 (build fbabc640e8): fixes (deployed, SW cache 4c6fe77112)
- R4-1: the inset list now uses `section:not(.tab)`, so whole tabs are no longer narrowed. The inset uses margin-right (padding didn't shrink buttons). It now also re-runs on DOM changes (MutationObserver), so rows revealed by switching tabs get inset right away. `round2_check.py`: no control under the badge in landscape, 320 px or iPhone, locally and live.
- R4-2: the "·" separators between the sets, tempo and effort items are replaced by spacing. No line starts or ends with "·" at 320 px, Pixel 7 or iPhone, in WebKit and Chromium.

## Testy round 5 (build 4c6fe77112): fixes (deployed, SW cache 3af2953b78)
- R5-1: `badgeInset()` no longer toggles the class to measure. It adds the current margin back to get the un-inset position, and writes the class or `--nl-inset` only when the value changes. The MutationObserver ignores mutations that only add or remove `nl-inset` or `--nl-inset`. After content changes it re-checks over the next 3 frames, so rows are inset right after a tab switch. Idle landscape: 0 class/style mutations in 5 s on Today, Plan and More, locally and live.
- R5-2: `.day` is out of the inset list. The day header (`.day-h`), the day body children (`.day-b>*`, including `.ex` rows) and other inner blocks are inset instead.

## Testy round 6 (build 3af2953b78): fix (deployed, SW cache 228668d890)
- R6-1: an inset candidate taller than 90% of the viewport is never inset as a whole. Its child blocks are used instead, recursing up to 4 levels while those are too tall too. With "How to" expanded in landscape, the exercise cards (1400–1740 px tall) stay full width (638 px), and only the inner blocks level with the badge are inset. No badge overlaps, and 0 idle mutations in 5 s, locally and live. Check: `tools/round6_check.py [live-url]`.

## Testy round 7 (build 228668d890): fix (deployed, SW cache 081a33857c)
- R7-1: in portrait (or with no badge), every `.nl-inset` element is cleared, including the inner child blocks. In landscape, hidden 0×0 elements that still carry an inset lose it. New check `tools/round7_check.py [live-url]`: landscape with How-to expanded → switch tabs → rotate to portrait → re-expand gives 0 `.nl-inset` elements and 0 px margins, with 0 idle mutations, locally and live.

## Camera rep counting (Jon's request, Dec 12 2026; deployed 11:54 AM ET, SW cache b52-planner-112f6660f6)
- **Camera button on every set** of a trackable exercise (Today, new "Cam" column, 44 px). It opens a full-screen camera view:
  - front camera by default, with **Flip** for the rear one;
  - a skeleton overlay (the only colour on screen), a huge rep counter, the target reps and "Set 2 of 4";
  - a setup hint, such as "Prop phone 6–8 ft away, side view, whole body in frame";
  - the privacy line "Video stays on your phone; nothing is recorded or uploaded."
- **Counting:** joint-angle cycles with smoothing, hysteresis and a debounce. Counting pauses when the body leaves the frame. Each rep is spoken (Sound on / Counts only / Muted) and gives a short vibration where the phone supports it.
- **Form tips (tips, not guarantees):** squat and lunge depth, knees caving (front view), torso lean, hinge past flat back, swinging or heaving, partial range, lockout, push-up body line, raising too high, and reps that are too fast. Shown briefly on screen and spoken if the sound is on, at most one every 4 s.
- **Auto-logging:**
  - Target reached plus 1.5 s still (or stepping away) opens a "Set done" sheet. Fix the count with − / +, then tap Save set, or it auto-saves after 4 s if you don't touch it. **Done** opens the same sheet any time.
  - Saving writes through the normal reps box and ✓, so it uses the same validation, progress count and rest timer as logging by hand.
  - 0 reps is refused with the existing message.
  - The camera then shows the rest countdown and "Next: set 3 of 4" (or the next exercise), and starts counting again when the rest ends or you tap **Start now**.
- **Coverage:** 51 exercises get full counting plus tips, 21 get counting only, and 15 have no camera button (lying bench, calf raise, shrug, planks, alternating cardio moves). The full mapping is in `CAMERA.md`.
- **Permission and privacy:**
  - The camera is only asked for on tap. If it's denied, a friendly message and **Log by hand** appear.
  - All camera tracks stop on close, when the tab is hidden (**Resume camera** when you come back) and on page unload.
- **The offline single file** shows "Camera rep counting works in the installed app." instead of the buttons.
- **MediaPipe Pose Landmarker (lite):**
  - Self-hosted in `deploy/cam/` with relative paths, so it's ready for a GitHub Pages subpath.
  - Loaded only on the first camera tap (about 21 MB). Normal app load fetches none of it.
  - Kept in its own SW cache (`b52-cam-49710a6518`), which survives app updates and works offline after the first use.
- **Tests:**
  - `tests/cam_check.js` (synthetic landmarks: squat, RDL, press, row, curl, pulldown and lunge, with noise, glitches, threshold jitter, 15 fps and dropouts): 74/74.
  - `tools/cam_shots.py` (fake camera plus the real model, the full flow): 40/40 locally, 37/37 live.
  - `tools/cam_badge_check.py`: no control under the badge in landscape, 320 px or iPhone, and 0 idle mutations, locally and live.
  - `tools/cam_webkit_load.py`: the model initialises in iPhone WebKit.
  - Existing suite: e2e 903/904 (the 1 failure is the known Firefox harness "Navigated away from page" error; a Firefox rerun passed 204/204), phones 292/292 after the last CSS tweak, deploy 14/14, syntax ES2017 OK, engine and core checks 0 bad.
  - round2, round5, round6 and round7 checks are clean.
- **Screenshots:** `screenshots/camera/`.
