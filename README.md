# B52 EVO Workout Planner

A workout planner for the **Major Fitness B52 EVO** all-in-one Smith machine (Smith, power rack, dual 170 lb 2:1 cable stacks with Multi-Angle Flex Arms, multi-grip pull-up bar and 360° landmine).

**It's one file:** `B52-EVO-Workout-Planner.html`. It needs no installs or internet, and it has no account.

## How to open it

**The one thing that matters:** it's a web app. It needs a real browser (Safari, Chrome, Edge or Firefox).

> **iPhone and iPad can't run a loose HTML file.** If you open `B52-EVO-Workout-Planner.html` from a chat, Mail, Messages or the Files app, iOS shows it in a preview (Quick Look) that doesn't run JavaScript, and Safari can't reliably open local files. You'll see a box saying "On iPhone/iPad this preview can't run the app. Open the hosted link instead, or open this file on a computer in Chrome/Safari."
> **On a phone, use a hosted link.** See "Put it on your phone" below. It takes about two minutes and it's free.

### Mac / PC

1. **Double-click** `B52-EVO-Workout-Planner.html`. It opens in your default browser.
2. If you get a plain preview (spacebar or Quick Look on a Mac), close it. Right-click the file → **Open With → Safari** (or Chrome).
3. Optional local server, if your browser is strict about local files:

```bash
cd /path/to/folder-with-the-file
python3 -m http.server 8000
# then open http://localhost:8000/B52-EVO-Workout-Planner.html
```

### Android

Host it as below, or open the file from your Files app with Chrome.

## Put it on your phone (hosted, installable, works offline)

The folder `deploy/` (also zipped as `B52-Planner-deploy.zip`) is ready to upload. It holds:

| File | What it is |
|---|---|
| `index.html` | the whole app (the same app as the single file) |
| `manifest.webmanifest` | makes it installable: name, black theme, standalone (no browser bars) |
| `sw.js` | service worker: after your first visit the app is saved on the phone and works with no signal |
| `icons/` | monochrome "B52" icons (home screen, Android, maskable) |
| `_headers`, `.nojekyll` | small hosting hints (Netlify, GitHub Pages) |

### Option A: Netlify Drop (easiest)

1. On a computer, go to <https://app.netlify.com/drop>.
2. **Drag the whole `deploy` folder** onto the page (unzip `B52-Planner-deploy.zip` first if you have the zip). You get a link like `https://something-random.netlify.app` right away.
3. **Sign in (free) and claim the site.** A Drop made without an account is temporary and its link expires. Signing in keeps it.
4. Text or email yourself the link. Open it **in Safari** on the iPhone.

To update later, drop the new folder onto the same site in Netlify (Deploys → drag and drop).

### Option B: GitHub Pages

1. Make a new public repository on GitHub, for example `b52-planner`.
2. Upload the **contents** of `deploy/` (so `index.html` is at the top level), including the `icons` folder. Commit.
3. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save.**
4. After a minute your app is at `https://YOUR-NAME.github.io/b52-planner/`. Open it in Safari on the iPhone.

### Add to Home Screen (iPhone / iPad)

1. Open the hosted link in **Safari** (not inside Messages, Mail or another app's browser).
2. Wait for the page to finish loading once. That's what saves it for offline use.
3. Tap **Share** (the square with the arrow) → scroll → **Add to Home Screen** → **Add**.
4. Open it from the new **B52 Planner** icon. It runs full screen, with no Safari bars, and works offline.

Notes:

- **Your data lives on the phone**, in that browser or home-screen app. The Safari tab and the home-screen app can keep **separate** data on iOS. Pick one and stick with it, or move data with **Settings → Export all → Import backup**.
- iOS can clear a web app's data if you don't use it for a long time (about a month and more). Export a backup now and then.
- Android Chrome: menu → **Install app** (or **Add to Home screen**).
- Updating: when you upload a new version, open the app online once, then close and reopen it to get the new version.

## First run: set up your profile

The app does not load sample data. On first run it walks you through a one-question-per-screen setup:

1. a short safety note (tick to continue);
2. your name;
3. age, sex, body weight (lb or kg toggle) and optional height;
4. fitness level;
5. goals (pick one or more);
6. days per week and minutes per session;
7. **workout style**, shown as cards with a one-line description of each;
8. preferences: intensity, cardio on/off, flexibility on/off, and optional favorite and excluded exercises;
9. a summary, then **Build my plan**.

Enter or Escape work from the keyboard. If you only want to look around, tap the small **Explore with sample data** link. You can remove the sample data in Settings any time.

## Change your style any time

On the **Plan** and **Today** tabs there's a style bar with all six styles. Tap one and the app asks you to confirm, then regenerates the plan from your current profile.

- Your **logs, history and progress are kept**. Only the plan changes.
- Custom edits to the old plan won't carry over to the new one. The confirm box says so.
- "Keep the old plan under My plans" is ticked by default. The plan you leave (edits and all) is saved, and you can switch back to it later from **My plans** (up to 8 saved plans per profile; you can also delete them or save a copy of the active plan).
- There's no "carry this week's edits into the new style" option. Old plans are saved whole, so nothing is lost.
- **Profile** lets you edit every preference at any time (level, goals, days, minutes, intensity, cardio, flexibility, favorites, exclusions) and regenerate.

## What "tempo 3-1-1" means
Tempo is how many **seconds** each part of a rep takes, always in this order: **lower – pause – lift**.

- **3-1-1**: lower for 3 seconds, hold 1 second at the bottom, lift in 1 second.
- **2-0-1**: lower for 2 seconds, no pause, lift in 1 second.
- **2-0-X**: lower for 2 seconds, no pause, then lift fast (X = as fast as you can with control).

"Lower" is the part where the weight comes down (bending your knees in a squat, letting the bar come to your chest). In the app, tap any **tempo** value (it has a small **?**) to see this explanation.

## Deleting a plan
Open **My plans** (Plan tab) or tap **Delete plan** on the Plan tab. Any plan can be deleted, including the active one, and the app always asks first with its own confirm box. If you delete the active plan, your most recent saved plan becomes active. If there isn't one, you'll see the "build a plan" screen. Your workout logs are always kept.

## If the app "doesn't do anything"

The app is built to fail loudly instead of silently:

- It uses only JavaScript that Safari 12 / iOS 12 and later can parse. A build check enforces this. (The first version used two newer syntax features. An older Safari rejects the whole script when it hits one, and then nothing runs.)
- If the page can't run its script at all (a preview, JavaScript off, or a very old browser), a static message explains why. It says: "On iPhone/iPad this preview can't run the app. Open the hosted link instead, or open this file on a computer in Chrome/Safari." `<noscript>` covers "JavaScript off".
- If starting up hits an error, the message shows the reason, plus a **Reset saved data and reload** button.
- If the browser blocks localStorage (Private mode, some previews), the app falls back to memory and shows a banner saying data won't be saved. Use **Settings → Export all** to keep it.
- Hosted copies also have a service worker, so a saved home-screen app keeps working offline.
- Sharing codes use a compressed format only where the browser supports it, and a plain format otherwise.

## What's inside

- **Profiles:** name, age, sex, body weight (lb or kg), optional height, level, goals (pick more than one), minutes per session and 2–6 days a week. You can keep several profiles and switch between them. Each profile can keep several saved plans.
- **Six styles**, each "inspired by" an approach (not affiliated):
  - Circuit Confusion (P90X-inspired)
  - Progressive Volume (Caroline Girvan-inspired)
  - Bodybuilding split (auto, full body, PPL, upper/lower or bro)
  - HIIT / Metabolic
  - Strength (RPE-based)
  - Functional / Athletic

  You can also set intensity, turn cardio and flexibility on or off, and favorite or exclude exercises.
- **85 exercises.** Each one has:
  - B52-specific setup notes (Smith hook and spotter-arm heights, flex-arm and pulley positions, attachments)
  - numbered how-to steps and a safety line
  - cues, common mistakes, and easier and harder variations
  - an animated figure (start, end and loop, with play/pause)
  - a "Watch demo" YouTube search (needs internet)
- **Plan generator:**
  - a 4–6 week block with a deload week at the end
  - a warm-up and cooldown matched to each day
  - sets, reps, rest, tempo and RPE/RIR
  - conservative starting weights (Smith bar plus plates per side; cable pin and the ≈½ load you feel at the handle)
  - time estimates that fit your session length
  - weekly exercise rotation for the styles that use "muscle confusion"
- **Getting around:** on a phone, the bottom bar has **Today · Plan · Log · Progress · More**. Profile, the exercise library, Machine & safety, Settings, My plans, sharing, "How this app works" and "What the words mean" are all under **More**. Tap any word with a small **?** (effort/RPE, tempo, deload, 1RM) to see what it means.
- **Editing:** swap an exercise (same movement pattern), edit sets, reps, rest and RPE, add, remove or reorder exercises, reorder days, or regenerate.
- **Today:** checkboxes plus weight, reps and RPE for every set. There's a rest and interval timer with a WebAudio beep, an expandable "How to" panel, session notes, and progressive-overload tips (add 5 lb to the Smith, move to the next cable pin, or add reps).
- **Camera rep counting (installed/hosted app only):** tap the camera button on a set, prop the phone 6–8 ft away, and the app counts your reps out loud, gives simple form tips, logs the set, ticks it and moves you to the next one. Video stays on your phone; nothing is recorded or uploaded. 51 exercises get counting plus tips, 21 get counting only, and 15 (like lying bench press and planks) have no camera. Details are in `CAMERA.md`.
- **Progress:** history, estimated 1RM trends (Epley), weekly sets per muscle group and a body-weight log. The charts are plain inline SVG.
- **Machine & Safety:** the specs this app uses, marked confirmed or assumed, with sources, plus the load math and safety rules.
- **Data:** everything is saved in your browser's localStorage. Use **Settings → Export all (JSON)** to back it up and **Import backup** to restore it.
- **Print:** Plan → **More options** → **Print week** prints a clean black-and-white weekly plan.
- **Sample data (optional):** a clearly labeled demo profile with two weeks of example logs. Load it from the "Explore with sample data" link on the first screen or in Settings. Remove it in Settings.

## How to share this app

1. **Send a link (best, and the only way that works on iPhone).** Host the `deploy/` folder (see "Put it on your phone") and text the link. Friends open it in Safari or Chrome and can Add to Home Screen.
2. **Or send the file to computer users.** Email or AirDrop `B52-EVO-Workout-Planner.html`. On a Mac or PC they double-click it. Don't send the loose file to iPhone users: iOS previews it without running it.
3. **Share a plan, not your data.** Plan → **Share plan** gives you three options:
   - a small `.json` file;
   - a share code;
   - a link, when the app is hosted (`…/index.html#plan=…`). Opening the link offers to import the plan.

   The other person can also paste the code or load the file through Plan → **Import plan**. Your name, body stats, logs and body weight are never included. This is separate from the full backup in Settings.
4. Each person's data stays in their own browser. Nothing is uploaded anywhere.

## Machine specs (from Major Fitness unless noted)

| Item | Value | Status |
|---|---|---|
| Smith bar | 39.55 lb (ignoring friction); no counterbalance listed | confirmed |
| Smith hook positions | 11, 3.94 in apart, 25.55–77.95 in | confirmed |
| Smith bar capacity | 400 lb (some retailers list 500 lb) | confirmed, sources conflict |
| Cable ratio | 2:1 (pin 100 ≈ 50 lb at the handle); can't be converted to 1:1 | confirmed |
| Stacks | 2 × 170 lb, 17 plates each → about 10 lb per pin hole | confirmed; plate size inferred |
| Cable capacity | 400 lb per side | confirmed |
| Flex arms | 5 horizontal + 4 vertical positions | confirmed |
| Pull-up bar | multi-grip, 600 lb | confirmed |
| J-hooks / safety arms | 1,500 lb each | confirmed |
| Dip bars | included, 1,100 lb | confirmed |
| Included | flex arms, sandwich J-hooks, safety spotter arms, plate holder, 360° landmine, adjustable foot plate, lat bar, straight bar, 2 stirrups, T-bar, band pegs, dip bars | confirmed |
| Olympic bar, plates, bench, rope, ankle strap | not listed as included; the app assumes plates and a bench and offers alternatives for rope and ankle-strap moves | assumed |

Sources: Major Fitness Help Center, "Product information of B52evo"; Major Fitness B52 series comparison and weight-stack pages; retailer spec sheets (Fitness Factory, FitnessZone, Fitness Exchange). Check your own manual.

## Safety

This app gives general fitness information. It isn't medical advice. Check with your doctor before you start. Start light, always set the Smith safety spotter arms, return cables slowly (the 2:1 cable can snap back), and stop if you feel pain.

This app is not affiliated with or endorsed by Major Fitness, Beachbody/P90X or Caroline Girvan.

## For developers

- Source files are in `src/`: `lib.js` (exercise library), `fig.js` (parametric figure renderer), `app1.js` (specs, styles, safe storage and engine), `app2.js` (UI), `wiz.js` (onboarding wizard, style switcher, My plans, banners), `camcore.js` (camera rep counter, no DOM) and `cam.js` (camera view), `app3.js` (events and init), `head.html` (CSS) and `body.html`. The MediaPipe pose files are in `vendor/mediapipe/` and `build.py` copies them to `deploy/cam/`.
- Camera tests: `node tests/cam_check.js` (synthetic landmarks) and `python3 tools/cam_shots.py [url]` (fake camera, screenshots in `screenshots/camera/`).
- To rebuild, run `python3 build.py`. It writes the single file, the `deploy/` folder (index.html, manifest, `sw.js`, icons; cache name is a hash of the app, so each build refreshes offline copies) and `B52-Planner-deploy.zip`. Icons are drawn with Pillow. The fonts are cached in `src/fonts.css`; delete that file to re-subset them, which needs fontTools.
- Tests (in `tests/`):
  - `cd tests && npm install acorn && node syntax_check.js` checks the built file's syntax against the ES5 early script and the ES2017 main script.
  - `python3 tests/deploy_test.py` serves `deploy/` and checks the manifest, icons, service worker, an offline reload (data survives) and an iPhone WebKit load.
  - `node tests/engine_check.js` runs the plan engine across every style, level and day count.
  - `tests/e2e_test.py` is the Playwright end-to-end suite. It runs on Chromium, Firefox, WebKit, an iPhone 13 WebKit profile and a Pixel Chromium profile, each from `file://` and `http://`. It covers the wizard, the style switcher, all tabs, editing, logging, sharing and persistence. It also covers resilience: localStorage blocked or throwing in three ways, JavaScript off, an injected script error, corrupt saved data and the reset button. Run `python3 tests/e2e_test.py [engine ...]`; add `SHOTS=1` to write screenshots to `screenshots/`. Setup: `pip install playwright && playwright install chromium firefox webkit` (on Linux also `playwright install-deps webkit`).
- Fonts: Switzer (Fontshare, ITF Free Font License) and IBM Plex Mono (SIL OFL 1.1), embedded as base64 Latin subsets.

## Core finisher
Every workout ends with 2–3 core moves (about 5–8 min). The types rotate through the week: anti-extension (plank, dead bug, landmine rollout), rotation/anti-rotation (Pallof press, cable woodchop, landmine rotation, side plank) and lower abs (hanging knee/leg raise, cable crunch). On heavy squat or deadlift days the finisher is lighter, with fewer sets and no cable crunch. To turn it on or off, use **Profile & preferences → "Add a core finisher to every workout"**, then **Save & generate plan**. An older plan without the finisher shows an **Add core finisher** button on the Plan screen.
