# The Memory Booth — *Carry the moment.*

An immersive 3D website for **The Memory Booth**, a student-run photo booth that turns your favorite photo with friends into a personalized acrylic photo keychain, made on the spot, for **$5**.

Opening the site *is* the product: the visitor can take one photo with their own camera (optional, and it never leaves the device). The photo prints from a retro instant camera, gets assembled into a realistic acrylic keychain, becomes five keychains, and each one clips onto an everyday object. Then the brand is revealed in an orbit of those objects.

---

## Quick start

Requires **Node.js 20+** (22 recommended).

```bash
npm install          # install dependencies
npm run dev          # development server → http://localhost:5173
npm run build        # type-check + production build → dist/
npm run preview      # serve the production build → http://localhost:4173
```

### Tests

```bash
npm test                         # unit tests (state machine, camera service) — Vitest
npx playwright install chromium  # one-time browser download for E2E tests
npm run build && npm run test:e2e   # end-to-end tests against the production build
```

`PW_CHROMIUM_PATH=/path/to/chrome` optionally points Playwright at a specific Chromium binary.

---

## Deploying to Vercel

1. Go to **vercel.com/new** and import this GitHub repo.
2. Vercel detects **Vite** automatically. If not, set build command `npm run build` and output directory `dist`.
3. Deploy. Every push to `main` redeploys automatically.

Vercel serves over HTTPS, which browsers require for camera access. The build uses relative asset paths (`base: './'`), so it also works on any other static host, including a GitHub Pages sub-path.

---

## What's inside

| Area | What it does |
|---|---|
| **Opening booth** (`src/components/intro`) | Consent screen ("Smile, you're on camera!") → explicit "Take my photo" → video-only `getUserMedia` → waits for real frames → 3-2-1 → "Say cheese!" → one soft flash → exactly one frame captured to canvas → every track stopped. Includes a waiting state, cancel, retake, "Continue without camera", "Use a photo from my device" and a "Skip intro" button on every screen. |
| **State machine** (`src/state/introMachine.ts`) | Pure, unit-tested transitions: `initializing → welcome → awaitingPermission → cameraReady → countdown → capturing → photoReady → printing → assembly → duplication → attachment → reveal → complete`, plus `cameraUnavailable` and `skipped`. Invalid or late events are ignored, so double clicks, Strict Mode and stale permission prompts are harmless. |
| **Camera service** (`src/lib/camera.ts`) | Ticketed requests: a permission that resolves after the visitor cancelled or skipped is stopped immediately. Handles denied, missing, busy, blocked, unsupported and insecure-context cases with friendly copy. |
| **Shared photo** (`src/state/photoStore.ts`) | One in-memory "instant print" canvas → one `CanvasTexture` → one material used by the print, all five keychains, the hero orbit, the lifestyle scenes, the studio and the final CTA. Replacing or clearing the photo updates every instance. |
| **3D stage** (`src/three/Stage.tsx`, `director.ts`) | One persistent full-screen WebGL canvas behind the page. A Director computes every pose as a **pure function** of the intro clock and scroll position, so skipping, replaying, scrolling backward, resizing and tab switches can't desynchronise anything. It stops rendering whenever nothing is on screen. |
| **Models** (`src/three/*.ts`) | All procedural, no external model files: beveled acrylic plates with a drilled hanging tab, a 2-turn split ring, chain links and jump ring, six original charms, a retro instant camera with a print slot, plus a backpack with real zipper teeth, car keys with fob, handbag with D-ring, pencil pouch and a display stand. |
| **Hero orbit** | A layout solver measures the actual hero text in the DOM and solves a 3D "saddle" orbit: objects swing forward beside the text and recede above and below it, so they never cross the title or buttons (verified by test at several viewport sizes). |
| **Scroll story** (`src/components/sections`) | Story → How it works (camera → print → assembly → backpack, scrubbed in both directions) → Customization studio → Everywhere you go (bag, keys, tote, pouch) → Memories wall → About → Final CTA. Uses native scroll with CSS `position: sticky`, so there is no scroll hijacking. |
| **Studio** (`src/three/CustomizerCanvas.tsx`) | Drag or arrow keys to spin, front/back toggle, six charms with detach/snap animation, real metal-material changes, photo treatments, retake, replace from file, reset, and "Save my preview", which renders a PNG on the device. |
| **Fallbacks** | No WebGL 2 (or `?nowebgl`) → CSS keychains that still use the visitor's photo. `prefers-reduced-motion` (or `?reducedmotion`) → immediate reveal, no swinging or orbit. |

### Brand

* Colors: Buttercream `#FFF3D4`, Vintage pink `#EF728F`, Warm black `#1E1A17` (+ blush, ivory, butter, muted gold).
* Type: **Fredoka** (brand typeface from the identity sheet) for UI and body. **Fraunces** (soft, "wonky" axes) as the editorial display face, echoing the retro flared logo. **Caveat** only for handwritten print captions. All are self-hosted via Fontsource (SIL Open Font License), with no external font requests.
* The supplied transparent logo is used as-is (`src/assets/memory-booth-logo.png`).

---

## Editing content

### Team, blog, contact (needed for the class rubric — see `RUBRIC-COMPLIANCE.md`)

* **Meet the Team:** add entries to `team` in `src/config/content.ts` (`name`, `role`, `bio`, `funFact`, `photo`). Put photos in `public/team/` and use paths like `'team/eesha.jpg'`.
* **Brand Journey Blog:** add ≥5 entries to `blog` (`title`, `date: '2026-12-01'`, `body: ['paragraph', …]`, `image`, `author`). Images go in `public/blog/`.
* **Contact:** set `contact.email` and `social.instagram` / `social.tiktok` in `src/config/site.ts`.

Each section and its nav tab appear automatically once its data exists.

* **Event details:** `src/config/site.ts`. `marketDay.date`, `location` and `link` are `null` because they weren't confirmed in the materials, and anything left `null` stays off the public site. Fill one in and it appears.
* **Contact / social:** `contact` in the same file (empty, so nothing is shown).
* **Copy:** each section lives in `src/components/sections/*.tsx`.
* **Memories wall:** original illustrations are drawn in code (`src/lib/illustrations.ts`). No student photos from the pitch deck are published.

---

## Privacy

* Camera access is optional, requested **only** after "Take my photo", **video only** (never the microphone).
* Exactly one frame is captured, and every camera track is stopped immediately after capture, cancel, skip, errors, tab hide, or page close.
* The photo stays in this tab's memory (canvas + `blob:` URL). It is **never uploaded, never sent to analytics, never stored** in localStorage, IndexedDB or cookies, and it disappears on refresh or close. No face detection or biometric analysis of any kind.
* "Clear my photo" (footer, floating "Your memory" menu, studio) removes it from every scene.
* The site makes no third-party requests at all (fonts, models and textures are local).

---

## Camera notes

* Browsers allow cameras only on **HTTPS** or `http://localhost`. `npm run dev` / `npm run preview` on localhost work, and GitHub Pages is HTTPS.
* Embedded previews (iframes in some editors or chat tools) often block camera permission. The site detects this and continues with the booth photo. Open the deployed URL directly to use the camera.
* On phones the front camera is requested (`facingMode: user`) and the preview is mirrored like a mirror; the captured photo matches what was on screen.

### Manual webcam check (real hardware)

Automated tests use Chromium's **simulated** camera. To verify a real webcam:

1. `npm run build && npm run preview`, then open `http://localhost:4173` in Chrome, Safari and Firefox (and on a phone via the deployed HTTPS URL).
2. Click **Take my photo**. The browser prompt should ask for the **camera only**.
3. Confirm the live preview is mirrored, the countdown starts only once you see yourself, and one photo is taken after "Say cheese!".
4. Right after the flash, the browser's camera indicator (address bar / OS light) should turn **off**.
5. Watch the print emerge with your photo, then check all five keychains in the orbit show the same photo, not stretched or mirrored text-wise.
6. Repeat with **Block** on the permission prompt: you should get a friendly message and the booth photo.
7. Start again, click **Take my photo**, and **Skip intro** while the prompt is open. Allow afterwards: the camera light must not stay on.
8. In the studio press **Retake photo**, then **Remove my photo**. The booth photo should return everywhere.

---

## Test coverage

**Unit (Vitest, 14 tests):** every state-machine path (camera, no camera, failures, skip from every state, replay, retake, duplicate/out-of-order events), and the camera service (video-only constraints, insecure/unsupported refusal, late grant stopped, single active stream, error mapping).

**End-to-end (Playwright, 25 tests, production build, Chromium with simulated camera, desktop 1440×900 and mobile 390×844):**

| # | Scenario | Result |
|---|---|---|
| 1, 8–11 | Grant → frames → countdown → one capture (non-blank pixels) → tracks stopped → print uses the photo → 5 keychains share **one** material + texture | ✅ (simulated camera) |
| 2 | Permission denied → message → booth photo cinematic | ✅ |
| 3 | Continue without camera (getUserMedia never called) | ✅ |
| 4 | No camera device / no `mediaDevices` → fallback, auto-continues | ✅ |
| 5–6 | Pending permission → cancel → late grant is stopped | ✅ |
| 7 | Delayed frames → no countdown until a real frame | ✅ |
| 12 | Tracks stop on skip and on cancel | ✅ |
| 13 | All five objects attached and visible after the intro | ✅ |
| 14 | Hero orbit clears title/tagline/CTAs at 1440×900, 1280×720, 1920×1080, 1024×768, mobile | ✅ |
| 15 | Skip during printing, assembly, duplication, attachment, reveal | ✅ |
| 16 | Replay intro (single timeline) | ✅ |
| 17, 28 | Nav links reach sections; no broken in-page links | ✅ |
| 18 | Scroll through every section forwards and backwards, no errors | ✅ |
| 19 | Charm geometry + metal material + photo treatment change; preview PNG downloads | ✅ |
| 20–21 | Replace photo (file) updates everything; clear removes it everywhere incl. private preview | ✅ |
| 22 | Mobile: booth, cinematic, menu, scroll, no horizontal overflow | ✅ |
| 23 | Resize re-solves the composition, no errors | ✅ |
| 24 | Reduced motion: immediate reveal | ✅ |
| 25 | No-WebGL CSS fallback with personal photo | ✅ |
| 26 | Network: only same-origin GETs, no request bodies, nothing persisted | ✅ |
| 27, 29 | No 4xx/5xx assets, no console errors | ✅ |
| 30 | Production build | ✅ |
| 31 | Build served from a GitHub Pages-style sub-path `/weirdmemorybooth/` | ✅ (local simulation) |

### Known limitations

* **Not tested on a physical webcam or real GPU.** All rendering checks ran in headless Chromium with SwiftShader (software WebGL), which is much slower than real devices, so the cinematic was inspected by seeking its timeline. Frame-rate on real laptops and phones hasn't been measured; adaptive DPR (`PerformanceMonitor`) is in place.
* Automated tests ran in **Chromium only**. Safari and Firefox should work (standard APIs, WebGL 2) but use the manual checklist above.
* Charm shapes and the gold, rose-gold and gunmetal finishes are **illustrative concepts**, labeled as such in the studio. The source materials only confirm charms in general and a silver ring.
* Optional sound effects were not implemented.
* The window-level hooks `__mbIntro`, `__mbPhoto`, `__mbStageInfo`, `__mbOrbit` and `__mbSeek` exist for automated QA. They expose state metadata only, never image data.

---

## Project structure

```
src/
  App.tsx                 page shell, lazy 3D stage, WebGL fallback switch
  config/site.ts          price, tagline, event + contact config (null = hidden)
  state/                  introMachine (pure), introStore, boothStore, photoStore, sceneStore, layout
  lib/                    camera service, photo/print canvas, illustrations, easing, env
  three/                  Stage, Director, keychain, charms, instantCamera, objects, materials, Studio, CustomizerCanvas
  components/             intro (booth + controller), sections, nav, footer, memory pill, CSS fallback
  styles/                 global, booth, sections
tests/unit                Vitest
tests/e2e                 Playwright
```

## Credits & licenses

* Logo and brand: The Memory Booth (supplied).
* Fonts: Fredoka, Fraunces, Caveat, SIL Open Font License 1.1, via Fontsource.
* 3D models, textures and illustrations: created procedurally in this project's code.
* Libraries: React, Three.js, React Three Fiber, Drei, GSAP, Zustand, Vite (see `package.json`).
