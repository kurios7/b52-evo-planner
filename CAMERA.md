# Camera rep counting (B52 EVO Workout Planner)

Jon asked (Dec 12 2026): "can you have so the app utilizes the camera and counter reps and watches your form and that automatically checks off your reps and where you're at in the workout set".

## What it does
- On **Today**, every set of a trackable exercise has a camera button (last column, 44 px). Tap it, prop the phone up, and do the set.
- Full-screen camera view: front camera by default (**Flip** switches to the rear one), a skeleton drawn over a greyscale video, a huge rep counter, the target ("of 8–10 reps"), and "Set 2 of 4".
- A setup hint for each movement, such as "Prop phone 6–8 ft away, side view, whole body in frame".
- If the needed joints aren't visible, counting **pauses** ("Paused. Step back so your whole body is in frame."). If you're gone for more than 1 second, the counter re-arms. A half rep done while you're out of frame is never counted.
- Each rep is said aloud (speechSynthesis), with a short vibration on phones that support it (Android, not iPhone). **Sound** cycles through: Sound on (counts + tips) → Counts only → Muted. The choice is saved.
- Form tips show on screen for about 3 s. When the sound is on, they're also spoken. They're rate-limited: at most one every 4 s, and the same tip at most every 12 s. **They're tips, not a guarantee of safe form.**
- **Auto-logging:**
  - When you reach the target reps and then hold still for 1.5 s (or step out of frame), a "Set done" sheet opens. If you reach the low end of a rep range and hold still for 4 s, it opens too.
  - Fix the count with − / + and tap **Save set**. If you don't touch it, it saves itself after 4 s; touching − or + stops that.
  - **Done** opens the same sheet at any time, without the auto-save.
  - Saving goes through the normal logging inputs. The reps box gets the number, then the set's ✓ is ticked. So it uses the same validation, the same progress count ("5/18 sets") and the same rest timer as logging by hand. 0 reps is refused with the existing message: "Reps can't be 0. Type how many you did, or clear the box."
  - The camera then moves on. It shows a rest screen with the rest-timer countdown and "Next: set 3 of 4". Counting starts again by itself when the rest ends, or right away if you tap **Start now**. The next set can be the next exercise.
  - If the next exercise can't be tracked, it says to log that one by hand. After the last set, it says "All sets ticked".
- **Privacy:** "Video stays on your phone; nothing is recorded or uploaded." The camera permission is only asked for when you tap the camera button. If it's denied, you get a friendly message and a **Log by hand** button.
- **When the camera stops:** every camera track stops when you close the view, when the app goes to the background (tab hidden, then **Resume camera** when you come back), or when the page unloads.
- **The offline single file** (`B52-EVO-Workout-Planner.html`) has no camera buttons. Trackable exercises show "Camera rep counting works in the installed app." instead.

## How it works
- **Pose model:**
  - MediaPipe Tasks Vision **Pose Landmarker, lite model**. It runs on the phone (GPU delegate, with CPU as the fallback), at the video frame rate.
  - Version: `@mediapipe/tasks-vision` 1.4.0 (Apache-2.0). We use `vision_bundle.js`, the classic-script build, so the app's ES2017 script doesn't need `import()`.
  - Files: `vision_wasm_internal.js/.wasm` and `pose_landmarker_lite.task`.
- **Self-hosted, relative paths:**
  - The files live in `vendor/mediapipe/`, and `build.py` copies them to `deploy/cam/`.
  - Every URL is resolved against the service worker's scope (or the page folder), so a GitHub Pages `/repo-name/` subpath works.
- **Lazy loading:**
  - Nothing camera-related downloads on normal app load. That's checked by `tools/cam_shots.py`.
  - The first camera tap loads about 21 MB (the 14.8 MB wasm, the 5.8 MB model and the JS).
- **Service worker:**
  - Camera files are served cache-first from their own cache, `b52-cam-<hash of the camera files>`, and filled on first use.
  - After the model loads, the page asks the SW (`cache-cam` message) to make sure all four files are saved.
  - That cache survives app updates. It only changes when the MediaPipe files change, so app updates don't re-download 21 MB.
  - The app cache name (`b52-planner-<hash>`) now also includes the camera-file hash.
- **Rep counting** (`src/camcore.js`, no DOM):
  - Each movement pattern follows one 2D joint angle (or a ratio): knee (hip–knee–ankle), hip (shoulder–hip–knee), elbow (shoulder–elbow–wrist), shoulder (hip–shoulder–elbow), wrist gap ÷ shoulder width, wrist height ÷ torso, or body height.
  - **Smoothing:** EMA (α 0.45). A single-frame jump (over 55°) is ignored unless it lasts 3 frames.
  - **Hysteresis:** separate *enter* and *exit* thresholds. The rep must leave the rest zone for 2 frames, then come back past *exit*. Jitter around one threshold can't make a rep.
  - **Debounce:** there's a minimum time between reps (400–1200 ms, set per pattern).
  - **Side choice:** it uses the better-visible side, and only switches when the other side is clearly better. Lunges and single-leg RDLs use the smaller angle of the two sides.
  - Joints need visibility ≥ 0.5.
- **Form tips** (full-mode patterns only, judged when each rep ends):
  - **Range:** depth for squats and lunges, hinge depth, pull height, curl top, press lockout. The thresholds are under "good rep" in the table below.
  - **Lockout between reps:** "Stand all the way up", "Straighten your arms".
  - **Knees caving:** front view only. Squat patterns, when facing the phone: knee gap under 70% of the ankle gap.
  - **Torso lean:** squat over 60° from vertical, lunge over 35°.
  - **Torso swing/heave:** compared with the torso angle at rest. Rows 20°, curls 12°, presses 15°.
  - **Back:** the hinge goes past horizontal (shoulders well below the hips). In 2D this is the stand-in for back rounding.
  - **Push-up body line:** shoulder–hip–ankle under 155°.
  - **Too far:** lateral raise above 110°, upright row elbows above 100° ("Higher can pinch the shoulder").
  - **Tempo too fast:** a rep shorter than 0.7–1.0 s.
- **UI:** `src/cam.js` (the overlay, camera, loop, drawing, speech and saving) and the CSS in `src/head.html`.
  - The UI is black and white. Only the skeleton is coloured (cyan bones, yellow joints).
  - The overlay sits outside `main`, so the badge-inset logic is unaffected.
  - Its controls clear the Netlify badge using the same `--badge` / `--badgew` values, in portrait and landscape.

## Exercise mapping (87 exercises: 51 full, 21 count only, 15 no camera)
"Full" means counting plus form tips. "Count only" means it counts reps but gives no tips, because a propped phone can't judge the form well enough. Thresholds are 2D angles in degrees, or ratios.

| Pattern | Mode | Signal | Best view | Exercises |
|---|---|---|---|---|
| Squat (squat) | Full | knee, rest high, enter 122 / exit 155, good rep 105 | side | Smith Back Squat, Smith Front Squat, Smith Sumo Squat, Barbell Back Squat (rack), Cable Goblet Squat, Landmine Goblet Squat, Bodyweight Squat |
| Lunge / split squat (lunge) | Full | knee, rest high, enter 125 / exit 155, good rep 105 | side | Smith Split Squat, Smith Reverse Lunge, Smith Bulgarian Split Squat, Cable Reverse Lunge, Landmine Reverse Lunge, Walking / Alternating Lunge |
| Hinge (RDL) (hinge) | Full | hip, rest high, enter 138 / exit 160, good rep 115 | side | Smith Romanian Deadlift, Smith Good Morning, Cable Pull-Through, Cable Romanian Deadlift, Landmine Single-Leg RDL |
| Hip extension (hipext) | Full | hip, rest low, enter 155 / exit 135, good rep 168 | side | Smith Hip Thrust, Rack Pull (knee height) |
| Overhead press (press) | Full | elbow, rest low, enter 140 / exit 105, good rep 160 | side | Smith Seated Overhead Press, Smith Z-Press (floor seated), Standing Cable Shoulder Press, Landmine Press (single-arm) |
| Chest press (chestpress) | Full | elbow, rest low, enter 140 / exit 100, good rep 160 | side | Standing Cable Chest Press, Single-Arm Cable Press |
| Push-up / dip (pushup) | Full | elbow, rest high, enter 115 / exit 150, good rep 95 | side | Smith Incline Push-Up, Dips (dip bars), Push-Up |
| Row (row) | Full | elbow, rest high, enter 120 / exit 145, good rep 95 | side | Smith Bent-Over Row, Seated Cable Row, Single-Arm Cable Row, Landmine Row, Landmine Meadows Row |
| Pulldown / pull-up (vpull) | Full | elbow, rest high, enter 110 / exit 145, good rep 90 | side | Lat Pulldown (kneeling), Single-Arm Lat Pulldown (flex arm), Wide Pull-Up, Chin-Up, Neutral-Grip Pull-Up |
| Curl (curl) | Full | elbow, rest high, enter 100 / exit 140, good rep 65 | side | Cable Biceps Curl, Cable Hammer Curl, Bayesian Cable Curl |
| Triceps extension (ext) | Full | elbow, rest low, enter 130 / exit 100, good rep 155 | side | Triceps Pushdown, Overhead Cable Triceps Extension |
| Raise (raise) | Full | shoulder, rest low, enter 55 / exit 35, good rep 75 | front | Cable Lateral Raise |
| Upright row (uprow) | Full | shoulder, rest low, enter 50 / exit 30, good rep 70 | front | Smith Upright Row (wide), Cable Upright Row |
| Y-raise (yraise) | Full | shoulder, rest low, enter 90 / exit 50, good rep 120 | front | Cable Y-Raise |
| Straight-arm pulldown (straightarm) | Full | shoulder, rest high, enter 90 / exit 125, good rep 45 | side | Straight-Arm Pulldown |
| Hanging raise (hangraise) | Full | hip, rest high, enter 125 / exit 155, good rep 100 | side | Hanging Knee Raise, Hanging Straight-Leg Raise |
| Fly (fly) | Count only | wristGap, rest high, enter 1.6 / exit 2.1 | front | High-to-Low Cable Fly, Mid Cable Fly (flex arms), Low-to-High Cable Fly |
| Pull-apart / rear-delt fly (spread) | Count only | wristGap, rest low, enter 2 / exit 1.4 | front | Band Pull-Apart, Cable Rear-Delt Fly |
| Elbow bend (elbowflex) | Count only | elbow, rest high, enter 110 / exit 145 | side | Smith Inverted Row, Face Pull, High Cable Curl (double) |
| Press out (elbowext) | Count only | elbow, rest low, enter 140 / exit 100 | side | Smith Incline Press, Pallof Press, Pull-Up Negative |
| Chop (high to low) (chopdown) | Count only | wristHeight, rest high, enter 0.45 / exit 0.9 | front | Cable Woodchop (high to low) |
| Lift (low to high) (chopup) | Count only | wristHeight, rest low, enter 0.6 / exit 0.2 | front | Cable Lift (low to high) |
| Crunch (crunch) | Count only | hip, rest high, enter 75 / exit 92 | side | Kneeling Cable Crunch |
| Hip extension (floor) (hipopen) | Count only | hip, rest low, enter 150 / exit 128 | side | Landmine Rollout (kneeling), Glute Bridge |
| Squat pattern (kneebend) | Count only | knee, rest high, enter 125 / exit 155 | side | Cable Squat-to-Row, Landmine Thruster, Squat Jump |
| Burpee (burpee) | Count only | bodyHeight, rest high, enter 0.45 / exit 0.8 | side | Burpee |
| Jumping jack (jack) | Count only | shoulder, rest low, enter 110 / exit 50 | front | Jumping Jacks |

**No camera button (15):** Smith Flat Bench Press and Smith Close-Grip Bench (lying on a bench, so the bar and uprights hide the arms), Smith Standing Calf Raise and Smith Shrug (the movement is too small for the lite model to pick up reliably), Cable Glute Kickback (hip extension past straight can't be measured in 2D), Cable Suitcase March, Cable Punch (alternating), Landmine Rotation (rainbow), Mountain Climber, Skater Hops and High Knees (alternating or side-to-side moves with no clean single-angle cycle), plus Forearm Plank, Side Plank, Dead Hang and Dead Bug (holds or floor moves, logged by time).

## Tests
- `node tests/cam_check.js`: the synthetic landmark test, with no camera. It builds side-view skeletons from joint-angle curves and checks 7 patterns: squat, RDL, overhead press, row, curl, pulldown and lunge. For each one:
  - 8 clean reps count as 8.
  - 10 reps with ±5° noise and 1-frame glitches count as 10.
  - 6 reps with ±7° jitter hovering at the threshold count as 6 (no double count).
  - 12 quick reps count as 12.
  - Reps at 15 fps count correctly.
  - Leaving the frame at the bottom: that rep isn't counted.
  - Leaving the frame between reps: counting resumes.
  - Stillness at the end is detected.

  It also checks the debounce on a glitch burst, that quarter-squats count as 0, each form tip, that count-only moves give no tips, the tip rate limit, and the library mapping.
- `python3 tools/cam_shots.py [live-url]`: Chromium with a fake camera (`--use-fake-device-for-media-stream`).
  - It loads the real model from `deploy/cam` and drives the counter with simulated landmarks through the `window.__b52CamFeed` test hook.
  - It checks the auto-finish sheet, adjusting the count, saving into the set, the rest timer, the next set, the 0-rep refusal, badge clearance in portrait and landscape, flip, sound, track stop on close and on a hidden tab, the SW cache, offline reuse, camera denied, and the single-file note.
  - Screenshots go to `screenshots/camera/`.

## Limits
- Tracking uses a single 2D camera. It catches the obvious things (depth, lockout, swinging, speed) but can't see back rounding, bar path, grip or anything hidden by the machine. **It can't replace a coach's eye.**
- Thresholds are general defaults, not tuned per person. Very long or short limbs, baggy clothes, poor light or a busy background can cost reps or produce a wrong tip. Use − / + or edit the number before saving.
- Alternating lunges count each leg as one rep.
- The first camera use needs a connection to download about 21 MB. After that it works offline.
- iPhone has no vibration API, so you get the spoken count only. iOS needs the ringer/volume up for speech.
- The camera view uses the phone's front or rear camera at 640×480. Older phones may run at 10–15 fps; the counter is tested at 15 fps.
