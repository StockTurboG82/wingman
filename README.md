# ▲ WINGMAN

**Your self-improvement copilot.** Habits, missions, journal, goals, charisma, fitness, mind, style, money, weekly debriefs — one cockpit for the man you're building. Earn XP, climb the ranks (Recruit → Maverick), collect medals.

Installable PWA. Vanilla HTML/CSS/JS, zero dependencies, fully offline, all data stays on your device in `localStorage`.

## Run locally

```
npx http-server . -p 8199 -c-1
```
or
```
python -m http.server 8199
```

Then open http://localhost:8199.

## Deploy (GitHub Pages)

1. Push this repo to GitHub.
2. Settings → Pages → deploy from the `main` branch, root folder.
3. Open the Pages URL on your phone → **Add to Home Screen** (iPhone: Share → Add to Home Screen; Android: ⋮ → Install app).

**On every deploy:** bump the `CACHE` version in [sw.js](sw.js) (`wingman-v1` → `wingman-v2` …) so installed devices pick up the update.

## Data

Everything lives in `localStorage` on the device. Settings → Data has **Export** (JSON backup) and **Import** (restore on a new device).

## Architecture

[CONTRACT.md](CONTRACT.md) is the binding spec: global APIs, store schemas, XP economy, achievement registry, CSS catalog. `js/core.js` is the engine; `js/data-*.js` are content banks; each feature is a self-registering module in `js/mod/`.
