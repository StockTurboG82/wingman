# WINGMAN — Architecture Contract

**Wingman** is a self-improvement PWA for men — a "virtual wingman" covering discipline, fitness, mindset, charisma, style, and money. Vanilla HTML/CSS/JS, zero dependencies, offline-first, all data in `localStorage`. Deployed to GitHub Pages (all paths RELATIVE). Aviation theme: the user has a *callsign*, earns *XP* toward *ranks*, completes *missions*, does a weekly *debrief*.

This file is the **binding spec**. Every module file must follow it exactly. Do not invent global APIs, store keys, or CSS classes that are not documented here (module-internal helpers and inline styles for one-off tweaks are fine).

## File map

```
Wingman/
  index.html          (shell; script tags already reference every file below)
  manifest.json
  sw.js
  css/style.css       (full design system — see CSS catalog)
  js/core.js          (Store, UI, Gamify, Charts, Bus, App, date helpers)
  js/data-core.js     (DATA: QUOTES, PEP_TALKS, JOURNAL_PROMPTS, CONVO_STARTERS, TIPS)
  js/data-game.js     (DATA: DAILY_CHALLENGES, PROGRAMS, ACHIEVEMENTS)
  js/mod/dashboard.js habits.js missions.js journal.js goals.js social.js
         fitness.js mind.js style.js finance.js debrief.js stats.js settings.js
  icons/icon-512.png icon-192.png icon-180.png
```

**Each builder writes ONLY its assigned file.** Every file is a plain classic script (no ES modules, no `import`/`export`). Wrap each module in an IIFE to avoid leaking globals.

## Hard rules

1. **XSS**: any user-entered string interpolated into an HTML string MUST go through `esc()`. Prefer building inputs' values via `.value =` / `.textContent =`.
2. **Dates**: NEVER use `toISOString()` for day keys (UTC shifts the day). Use `todayKey()`, `dateKey(d)`, `addDays(key, n)`, `weekKey()`, `fmtShort(key)` from core.
3. **Empty states**: every list view needs a friendly `.empty` state with a call to action.
4. **Destructive actions** (delete, reset, quit program): `await UI.confirm(...)` first.
5. **Mobile-first**: primary target is a ~390px phone screen in standalone PWA mode.
6. **Resilience**: read stores with fallbacks (`Store.get(key, [])`). Never assume another module has run. Guard `DATA.X || []`.
7. **Re-render**: after any state change, re-render your view (call your own render with the container, or `App.rerender()`).
8. Award XP exactly per the **XP economy** table; unlock achievements per the **registry**.

## Global APIs (defined in js/core.js — these exist, use them)

### Store
```js
Store.get(key, fallback)        // JSON-parsed, returns fallback if missing/corrupt
Store.set(key, value)           // JSON-stringified; emits Bus 'store:'+key
Store.remove(key)
Store.exportAll()               // -> JSON string of all app keys
Store.importAll(jsonString)     // replaces app keys; caller should reload after
```

### Dates
```js
todayKey()            // 'YYYY-MM-DD' in LOCAL time
dateKey(dateObj)      // Date -> 'YYYY-MM-DD' local
keyToDate(key)        // 'YYYY-MM-DD' -> Date (local midnight)
addDays(key, n)       // 'YYYY-MM-DD' +/- n days -> key
weekKey(dateObj?)     // ISO week id, e.g. '2026-W28' (weeks start Monday)
fmtShort(key)         // 'Jul 7'
fmtLong(key)          // 'Mon, Jul 7'
computeStreak(dateKeySet)  // Set or array of 'YYYY-MM-DD'; consecutive days ending
                           // today (or yesterday if today not yet done) -> int
uid()                 // short unique id string
esc(str)              // HTML-escape
```

### UI
```js
UI.html(str)                    // HTML string -> first Element
UI.toast(msg, type?)            // type: 'info' (default) | 'success' | 'xp'
UI.confirm(message, {danger?, okLabel?}) // -> Promise<boolean>
UI.modal({title, content, actions?})
  // content: Element or trusted HTML string
  // actions: [{label, class?: 'btn-primary'|'btn-danger'|'btn-ghost', onClick(close){}}]
  // returns {close, el}; backdrop click / X closes. No actions -> just an X.
```

### Gamify
```js
Gamify.addXP(amount, reason)    // toasts '+N XP — reason', handles rank-up ceremony
Gamify.unlock(achievementId)    // no-op if already earned; toasts + awards its XP
Gamify.has(achievementId)       // -> bool
Gamify.state()                  // {xp, ach: {id: dateKey}, log: [{d, a, r}]} (log = recent XP events)
Gamify.rank()                   // {name, icon, min, next: {name, min}|null, progress: 0..1}
Gamify.xpOnDay(dateKey)         // total XP earned that day (from log)
```

### Charts (canvas, DPR-aware; call after canvas is in the DOM)
```js
Charts.line(canvas, points, opts?)  // points: [{label, value}]; opts: {color='#f0a626', height=160}
Charts.bars(canvas, points, opts?)  // same shape
```

### Bus & App
```js
Bus.on(event, fn); Bus.emit(event, payload)   // core emits 'xp' after any XP change
App.registerModule(mod); App.navigate(moduleId); App.rerender()
```

### Module registration (bottom of your file)
```js
App.registerModule({
  id: 'habits',            // exact id from the module table below
  title: 'Habits',
  icon: '💪',              // emoji, shown in nav
  order: 2,
  primary: true,           // true = bottom tab bar (only the 4 marked below); others live in 'More'
  render(container) { /* build DOM into container; called every time the tab is shown */ },
  onInit() { /* optional; once at startup, after DOM ready */ }
});
```

## Module table (ids, order, primary — fixed)

| id | title | icon | order | primary |
|----|-------|------|-------|---------|
| dashboard | Briefing | 🧭 | 1 | yes |
| habits | Habits | 💪 | 2 | yes |
| missions | Missions | 🎯 | 3 | yes |
| journal | Journal | 📓 | 4 | yes |
| goals | Goals | 🏁 | 5 | no |
| social | Charisma | 🗣️ | 6 | no |
| fitness | Body | ⚖️ | 7 | no |
| mind | Mind | 🧠 | 8 | no |
| style | Style | 🧥 | 9 | no |
| finance | Money | 💰 | 10 | no |
| debrief | Debrief | 🛬 | 11 | no |
| stats | Stats | 📈 | 12 | no |
| settings | Settings | ⚙️ | 13 | no |

## Store key registry (exact schemas — cross-module reads depend on these)

```js
'profile'        // {name, callsign, createdAt: dateKey}   (dashboard creates via onboarding)
'settings'       // {units: 'lb'|'kg', reminder: {enabled: bool, time: 'HH:MM'}}
'gamify'         // owned by core — never write directly, use Gamify.*

'habits.list'    // [{id, name, icon, category: 'Body'|'Mind'|'Discipline'|'Social'|'Career',
                 //   days: [0..6]|null,   // null = every day; numbers = JS getDay() values
                 //   createdAt: dateKey, archived: bool}]
'habits.log'     // { 'YYYY-MM-DD': [habitId, ...] }   // ids completed that day

'goals.list'     // [{id, title, why, category, deadline: dateKey|null,
                 //   milestones: [{id, text, done: bool}], createdAt, completedAt: dateKey|null}]

'missions.state' // {date: dateKey, missionId, done: bool, rerolled: bool,
                 //   history: {'YYYY-MM-DD': {id, done}},      // past daily missions
                 //   programs: {[programId]: {startedAt: dateKey,
                 //     days: {[dayIndex0Based]: {[taskIndex]: bool}}, completedAt: dateKey|null}}}

'journal.entries'// { 'YYYY-MM-DD': {mood: 1..5, wins: string, gratitude: string,
                 //   improve: string, tomorrow: string, free: string, xpAwarded: bool} }

'social.ladder'  // {counts: {[stepIndex]: int}}        // completions per ladder step
'social.log'     // [{id, date: dateKey, type: 'compliment'|'conversation'|'approach'|'event'|'date'|'network',
                 //   note, rating: 1..5}]

'fitness.weight' // [{date: dateKey, value: number}]    // stored in the user's current unit
'fitness.goalWeight' // number|null
'fitness.prs'    // [{id, lift, history: [{date: dateKey, value: number}]}]
'fitness.measure'// [{date: dateKey, chest, waist, arms, shoulders, thighs}] // numbers, any may be null

'mind.sessions'  // [{date: dateKey, minutes}]          // meditation
'mind.books'     // [{id, title, author, status: 'want'|'reading'|'finished',
                 //   startedAt, finishedAt, rating: 1..5|null}]

'style.routines' // { 'YYYY-MM-DD': {am: bool, pm: bool} }
'style.items'    // {am: [string], pm: [string]}        // customizable routine item names
'style.haircut'  // {last: dateKey|null, cadenceWeeks: number}
'style.wardrobe' // {[itemName]: bool}                  // curated essentials checked off
'style.fragrances' // [{id, name, season: 'summer'|'winter'|'all'}]

'finance.goals'  // [{id, name, target: number, saved: number, completedAt: dateKey|null}]
'finance.noSpend'// { 'YYYY-MM-DD': true }
'finance.networth'// [{date: dateKey, amount: number}]

'debrief.weeks'  // { '2026-W28': {win, lesson, drop, double, priority, grade: 'A'..'F', savedAt: dateKey} }
```

### Internal keys / fields (module-private; other modules must NOT read these)

```js
'habits.bonus'      // { 'YYYY-MM-DD': true }        perfect-day bonus guard (habits)
'habits.xp'         // { 'YYYY-MM-DD': [habitId] }   per-day habit XP guard (habits)
'finance.nsAwarded' // { 'YYYY-MM-DD': true }        no-spend XP guard (finance)
// 'missions.state'.catPref: 'social'|... — category preference (missions)
// 'missions.state'.programs[id].days[dayIdx].__done: true — day-complete XP guard (missions)
// 'settings'.lastReminderFired: dateKey (settings)
// 'style.routines'[date].amXp/pmXp: bool — routine XP guards (style)
// goals.list[].milestones[].xpAwarded: bool — milestone XP guard (goals)
// journal.entries[date].xpAwarded: bool — journal XP guard (journal)
```

Money and weights display: no currency conversion, `$` prefix, `toLocaleString()`. Weight unit from `settings.units` (default `'lb'`).

## DATA shapes (js/data-core.js and js/data-game.js set `window.DATA`)

Each data file MUST start with `window.DATA = Object.assign(window.DATA || {}, {...})`.

```js
DATA.QUOTES          // [{text, author}]                       ≥100
DATA.PEP_TALKS       // [string] 2–4 sentence direct wingman pep talks    ≥25
DATA.JOURNAL_PROMPTS // [string]                               ≥40
DATA.CONVO_STARTERS  // [{context, text}] context: 'gym'|'work'|'party'|'date'|'anywhere'|'online'  ≥50
DATA.TIPS            // [{category, text}] category: 'body-language'|'style'|'grooming'|'dating'|'social'|'texting'|'confidence'|'finance'  ≥60

DATA.DAILY_CHALLENGES// [{id, text, category: 'social'|'discipline'|'body'|'mind'|'style'|'finance', xp: 25}]  ≥70
DATA.PROGRAMS        // [{id, name, tagline, days: [{title, tasks: [string]}], xpPerDay: 30, badge}]
                     //   ≥4 programs incl. a 30-day discipline protocol, a 14-day social
                     //   momentum plan, a 7-day reset, a 21-day morning routine
DATA.ACHIEVEMENTS    // [{id, name, desc, icon, xp}] — MUST include every id in the registry below
```

## Achievement ID registry (who unlocks what)

- **core (already implemented)**: `xp-1k`, `xp-5k`, `xp-25k`, `rank-wingman`, `rank-ace`
- **habits**: `habit-first`, `habit-perfect-day`, `habit-streak-7`, `habit-streak-30`, `habit-streak-100`, `habit-500`
- **missions**: `mission-first`, `mission-25`, `mission-100`, `program-first`, `program-3`
- **journal**: `journal-first`, `journal-streak-7`, `journal-streak-30`, `journal-50`
- **goals**: `goal-first-complete`, `goal-5-complete`, `milestone-25`
- **social**: `social-first`, `social-50`, `ladder-half`, `ladder-complete`
- **fitness**: `weight-10`, `pr-first`, `pr-10`
- **mind**: `med-first`, `med-300`, `med-streak-7`, `book-first`, `book-10`
- **style**: `routine-streak-14`, `wardrobe-half`
- **finance**: `nospend-streak-7`, `nospend-30`, `savings-first`
- **debrief**: `debrief-first`, `debrief-streak-4`, `debrief-12`

`data-game.js` defines name/desc/icon/xp for ALL of these (xp: 50 typical, 100–250 for big ones). Modules call `Gamify.unlock(id)` at the right moment (idempotent, safe to call repeatedly).

## XP economy (award exactly this)

| Action | XP |
|---|---|
| Habit checked | 10 (+25 bonus when ALL scheduled habits done that day) |
| Daily mission complete | 25 (or the mission's own xp) |
| Program day complete | 30 |
| Journal entry saved (once/day) | 15 |
| Meditation | 1/min (cap 30) |
| Reading session logged | 10; book finished | 100 |
| Weight logged | 5; new PR | 50 |
| Social interaction logged | 10; ladder step completed | 25 |
| Goal milestone | 20; goal completed | 150 |
| No-spend day | 10 |
| AM or PM routine done | 5 each |
| Weekly debrief saved | 75 |

## CSS catalog (classes that exist in css/style.css — use these)

- **Layout**: `.stack` (vertical, gap 12) · `.row` (flex, gap 8, center) · `.row-between` · `.grid2` `.grid3` · `.h-scroll` (horizontal scroll row) · `.mt-1 .mt-2 .mt-3 .mb-1 .mb-2` · `.w-100` · `.right` (margin-left auto) · `.center`
- **Cards**: `.card` · `.card-title` · `.card-sub` (muted small) · `.clickable` (hover/active affordance)
- **Text**: `.section-title` (uppercase small gold label) · `.muted` · `.small` · `.big-num` (large stat number) · `.gold` `.green` `.red`
- **Buttons**: `.btn` (base, always include) + `.btn-primary` (gold) / `.btn-ghost` / `.btn-danger` / `.btn-sm` / `.btn-block` · `.chip` + `.chip.active` (selectable pills) · `.fab` (fixed ⊕ button above tab bar)
- **Forms**: `.field` (wrapper) · `.label` · `.input` · `.select` · `.textarea` · `.checkbox-row`
- **Progress**: `.progress` > `.progress-fill` (set `style="width:NN%"`); add `.green` to `.progress-fill` for green
- **Lists**: `.list-item` · `.list-item-title` · `.list-item-sub`
- **Badges**: `.badge` · `.badge-gold` · `.badge-green` · `.badge-red` · `.pill` (tiny label)
- **Check circles**: `.check` (tappable circle) + `.check.done` (gold, shows ✓)
- **Day/heat cells**: `.week-grid` (7-col grid) · `.day-cell` + `.done` `.miss` `.today` · `.heat-row` · `.heat-cell` + `.l0`–`.l4`
- **Stats**: `.stats-row` (grid of stat cards) · `.stat-card` > `.stat-value` + `.stat-label`
- **Subtabs**: `.subtabs` > `.subtab` + `.subtab.active` (in-module tab switcher)
- **Quotes**: `.quote` > `.quote-text` + `.quote-author`
- **Empty**: `.empty` > `.empty-icon` + text
- **Misc**: `.divider` · `.mood-row` (mood emoji picker row) > `.mood` + `.mood.active`

Palette (CSS vars, already set): `--bg #0d0f14`, `--surface #151922`, `--surface2 #1c212e`, `--border #262c3b`, `--text #e8eaf0`, `--muted #8b93a7`, `--gold #f0a626`, `--green #3ecf8e`, `--red #ff5d5d`, `--blue #4da3ff`.

## Voice & content guidelines

Direct, motivating, brotherly — a wingman, not a drill sergeant and not a bro-cliché machine. Ethical and classy: charisma content is about genuine confidence, warmth, and social courage (compliments, conversation, hosting, networking, honest dating) — never manipulative. Short punchy copy. Second person ("You're 2 days from losing that streak.").
