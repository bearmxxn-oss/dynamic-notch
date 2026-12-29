# Dynamic Notch — briefing for the next AI

You are picking up a Windows mod that already exists, already works, and is already used
daily by the person who asked you to read this. The code is a **single 47,010-line C++ file**
plus **one 1,200-line JavaScript extension**. Read this before touching anything: most of the
conventions here are deliberate and several of them were learned by breaking things.

Written for `dynamic-1.7.91.txt` + `quick-queue.js` (extension 3.4).

> **What is actually in this repository, as of 2026-12-29.** The mod is
> `mods/dynamic-notch.wh.cpp`, 1.7.91, byte for byte — only the name differs from the `.txt`
> this document was written against. The extension is `extensions/quick-queue.js` and it is
> **3.4**, 1,197 lines, which is what §9 describes. Both arrived as `.txt` and were renamed;
> their bytes are unchanged. The `VERSION` constant in the extension and the `@version` line in
> the mod are the authority over any sentence here. Paths in this document are relative to the
> repository root.

---

## 1. What the thing is

A pill at the top of the screen that opens on hover: music with cover art and controls,
synced lyrics, weather, calendar, CPU/RAM/GPU/disk/network, files dropped onto it, alerts,
a volume mixer, and a Siri-like assistant. It is painted with Direct2D rather than assembled
from Win32 controls, so it rounds its own corners and animates on its own clock. When nothing
moves it draws nothing at all and reads 0% in Task Manager — that is the whole technical
argument for it, and it is the thing to protect.

Two halves:

| Half | What it is | Where |
| :--- | :--- | :--- |
| The mod | Windhawk **tool mod**: its own process, no injection, Direct2D overlay window | `dynamic-1.7.91.txt` |
| The extension | Spicetify extension inside Spotify: one queue button per row, **plus** the bridge to the mod | `quick-queue.js` |

The extension exists because a mod cannot read Spotify's queue and cannot read lyrics; an
extension living inside the client can. It polls a loopback socket the mod listens on.

---

## 2. The files you were given

| File | What it is |
| :--- | :--- |
| `dynamic-1.7.91.txt` | the mod source, complete and compiling. Despite `.txt`, this is the `.wh.cpp`. |
| `quick-queue.js` | extension 3.4, ready to drop in `%APPDATA%\spicetify\Extensions\` |
| `CHANGELOG.md` | every version since 1.7.9, newest first. The style is the point. |
| `CODE-GUIDE.md` | the architecture, the file format, the conventions, the line map |
| `siri-instruction.md` | how the voice/typed commands are meant to be phrased |
| `spicetify/README.md` | the extension's own manual, including the search/tie-break rules |

---

## 3. The rules that are not negotiable

These come from the user, in their words, over a long series of rounds:

1. **The extension is the button and nothing else.** No settings screen, no menu, no extra
   UI. The one exception, explicitly granted: whatever Siri needs — the bridge, the queue,
   playlists and likes, the lyrics.
2. **A failed action is a console line, never a red toast over Spotify.** No error
   notifications, ever. `console.log("[quick-queue]", ...)`.
3. **"Put my liked songs on" means play them**, as a collection context — not queue them.
4. **The island stays centred on the middle of the screen.** A horizontal offset is a bug,
   not a preference.
5. **The default accent colour is white**, not the Windows device accent. Windows is
   something the user opts into.
6. **Text in this codebase is English prose** — comments explain *why*, in full sentences,
   and they are not decoration. Match that register or the diff will look foreign.
7. **Nothing is claimed that was not done.** If a tag could not be sent, say so; if a bridge
   answered nothing, say so. There is no "it should work".

Things the user has explicitly **refused** and that should not be proposed again:

- editing a previous message by duplicating it;
- editing the assistant's own past replies;
- media-card hit boxes implemented through the island (see §6, task 58);
- an extension with settings screens or toasts.

---

## 4. Map of the source

Line numbers are for `dynamic-1.7.91.txt` (all 47,010 lines are CRLF, no BOM).

| Lines | What lives there |
| :--- | :--- |
| 1–10 | `// ==WindhawkMod==` metadata: id, version, `@include windhawk.exe`, `@compilerOptions` |
| 12–90 | `// ==WindhawkModReadme==` — the text Windhawk shows in its own app |
| 92–1008 | `// ==WindhawkModSettings==` — 9 YAML groups, ~180 settings |
| 1020–1100 | includes (Win32, D2D, DWrite, WIC, WASAPI, PDH, WinHTTP, WinSock, setupapi) |
| 1308 | media dashboard hit-test geometry (`MediaContentPoint`, the text boxes) |
| 1603 | `struct Settings` — the typed mirror of the YAML |
| 16816 | `class Renderer` — the whole painter |
| 17648 | `EnsureBrushes` — accent resolution, theme, contrast correction |
| 1855–1970 | `MediaSnapshot`, `ClipboardSnapshot`, `SystemSnapshot`… one per module |
| 1971 | `struct Activity` — what a pill currently *is* (kind, width, height, gap) |
| 2337 | `struct SharedState` — the state every module writes and the renderer reads |
| 2354 | `struct SpringValue` — the animation primitive |
| 2522 | the Siri block starts (chat, orb, previews, D2D history) |
| 3418 | dashboard tab loop |
| 3458 | localization |
| 5034 | `LoadSettings()` — reads every setting once, builds `Settings next`, swaps it in |
| 6779 | `GetAnchorWorkRect()` |
| 6841 | `PositionOverlayWindow(hwnd, w, h, biasX)` — the centring math |
| 9338 | synced lyrics; 9546 the hand-written JSON reader |
| 10185 | Spicy Lyrics source |
| 11559 | volume mixer (WASAPI sessions); 12058 output devices |
| 14059 | the island's own context menu |
| 32839 | Siri engine; 34358 Drive sync; 35625 Gemini REST + SSE |
| 37322 | "a track by name" — Spotify search and URI launch |
| 37618 | **the bridge to the Spicetify extension** |
| 38247 | `SiriBridgeThreadProc` — the loopback server |
| 39212+ | the system prompt sent to the model (French and English variants) |
| 45013 | `RenderThreadProc` — window creation, D2D init, the frame loop |
| 46707 | `StartThreads()` — all eight worker threads |
| 46804 | `WhTool_ModInit` / `WhTool_ModSettingsChanged` / `WhTool_ModUninit` |
| 46856–47010 | the Windhawk tool-mod template (`Wh_ModInit` and the launcher hook) |

---

## 5. How to make a change without breaking the mod

1. **Never edit the file in place from a script that could write to the wrong path.** This
   has happened: a patch wrote into the previous version's file, duplicating a YAML key and
   leaving a stray CR. Always write to a **new** filename, `assert` the counts before
   writing, then verify (see the checklist in `CODE-GUIDE.md` §10).
2. **Keep CRLF.** Every line in the mod file ends `\r\n`. A patch that inserts `\n` produces
   a file that still compiles and looks fine in an editor and diff, but shows as a whole-file
   change in git. Count lone LFs after any edit: the answer must be 0.
3. **One version, one changelog section.** `// @version` and the `## x.y.z` heading in
   `CHANGELOG.md` must agree; the release workflow refuses a tag that disagrees.
4. **A new setting is four edits**, not one: the YAML entry (with `$name` and
   `$description`), the `Settings` field with its default, the read in `LoadSettings` with a
   `Clamp`/sanity check, and the use. Never call `Wh_GetIntSetting` from the draw path.
5. **Geometry is shared between drawing and hit-testing.** If a rectangle is drawn one way
   and tested another, clicks land beside the thing. Produce the rect once, store it, use it
   for both — this is exactly how the prompt-caret bug (1.7.90) happened.
6. **Do not lock while drawing.** The renderer takes a copy of `Settings` and of
   `SharedState` through the mutex, then draws from the copy.
7. **Measure before patching a formula.** See §7: the centring formula was correct and a
   blind "recentre properly" patch would have broken the two-pill case.

### Compiling and verifying

There is no build in the Linux workspace — Windhawk compiles the file. What *can* be checked
here, and should be on every change:

```bash
python3 - <<'PY'
import io, yaml
s = io.open('dynamic-1.7.9x.txt', encoding='utf-8', newline='').read()
# 1. no stray LF
print('lone LF', sum(1 for i, c in enumerate(s) if c == '\n' and s[i-1] != '\r'))   # must be 0
# 2. the settings block still parses, with 9 groups
m = s.index('// ==WindhawkModSettings=='); i = s.index('/*', m); j = s.index('*/', i)
print('groups', len(yaml.safe_load(s[i+2:j])))                                       # must be 9
# 3. braces balanced in the code half
code = s[j:]
print('braces', code.count('{') - code.count('}'), 'parens', code.count('(') - code.count(')'))
# 4. the version line exists exactly once
print('version lines', s.count('// @version'))
PY
```

Then `node --check quick-queue.js` for the extension, and a `vm`-based harness for any
behaviour change in it (fake `Spicetify`, real code — see §9).

---

## 6. Open work

- **Horizontal offset of the island (open, instrumented, waiting on the user).** The formula
  in `PositionOverlayWindow` is `work.left + (work.right - work.left - width) / 2`, then
  `+= offsetX`, plus `pairBiasX` only when a second pill exists. A `Wh_Log` now prints the
  delta, the bias, `offsetX`, the work rect, the width and the position on every change.
  **Two questions are still unanswered**: is one pill or two on screen when it drifts, and
  what is *Horizontal offset* set to in the Windhawk settings. Do not patch the centring
  until one of those is answered.
- **Hit boxes for the three texts of the media card (task 58, never started).** The rejected
  approach was routing them through the island; the geometry structs are already in place at
  line 1308.
- **Drag-to-select in the Siri prompt (not started).** Click-to-place-caret was fixed in
  1.7.90 (`g_siriDraftTextBox`); selecting by dragging was never asked for as a repair, only
  mentioned as a possible feature.

## 7. Recently closed — do not "fix" these again

- **1.7.90 — clicking in the prompt put the caret ~8 characters off.** The text starts at
  `pillRect.left + 62.0f` (past the "+" button) but the click was converted from
  `g_siriInputBox.left`. Fixed with `g_siriDraftTextBox`, captured after layout and used by
  both conversion paths, with the old origin as a fallback.
- **1.7.91 — accent colour.** `AccentColorMode` is now the first entry of the `Themes`
  group (the order of the YAML is the order of the page), defaults to `custom` + `#ffffff`,
  and the reader maps everything that is not `system`/`auto` to `Custom`.
- **Extension 3.4 — "starlight" was the wrong song.** Two exact name matches were a tie and
  the tie fell to Spotify's order. The extension now indexes Liked Songs (title, artist,
  newest 1000, hourly, in the background, local only) and uses it as a tie-break, while an
  artist the user *names* still wins. See `CODE-GUIDE.md` §8.
- Regressions that must not come back: sound with two pills, no grey square behind the
  island, volume hold, full Thinking scroll, the island staying open after a menu choice,
  `SPOTIFY_ARTIST:` / `SPOTIFY_ALBUM:`, `1:40` meaning seek, the queue button only on track
  rows, and a button identity that does not change between passes.

## 8. Dead ends — do not retry

- Recomputing the centring without knowing whether `offsetX` or `pairBiasX` is responsible.
- Naming a helper `collectTracks` in the extension: the name is taken (`collectQueueTracks`).
- Making `[data-encore-id]` or `role="row"` a **single** condition for the row-button anchor:
  each one excludes a different view (search results / the tick).
- A write budget as the fix for button flicker: the real causes were an anchor that changed
  every pass and our own `<button>` becoming the anchor.
- Trusting a fake-DOM harness without checking it: two harnesses were wrong before the code
  was (`matches()` and `closest()` ignoring `.class` selectors).
- Multi-line patch anchors with LF against a CRLF file — use a helper that inserts `\r\n`.

## 9. The extension in one paragraph

`quick-queue.js` is one IIFE, ~1,200 lines, no build step, no dependencies. It (a) injects a
button into each track row, anchored to the like button of the actions cell, moving the
wrapper instead of rebuilding it; (b) takes commands from the mod over `127.0.0.1` ports 8842–8845
-- a held `/next?wait=1` when the mod advertises `"hold": true`, the old 800 ms poll otherwise --
and posts the result back; (c) pushes the timed lyrics and the player
state to the mod; (d) resolves a spoken title into a track — search through
`Spicetify.CosmosAsync`, then collect **every** track in the reply, then score by name, and
now by what the user has liked. Verb list: `play`, `queue`, `queskip`, `liked`, `lyrics`.
Console handle: `window.__quickQueue`.

## 10. Vocabulary

- **island / pill / notch** — the overlay itself; a *pill* is one island instance, and two
  can sit side by side (media + volume, for instance), which is why the centring has a pair
  bias at all.
- **activity** — what a pill currently is: kind, width, height, gap height.
- **primary / secondary** — the two activities of the two pills.
- **bridge** — the loopback socket between the mod and the extension.
- **taste index** — the liked-songs index the extension keeps to break search ties.
- **`q` / `qs`** — the user's own shorthand: queue / queue-and-skip. The model is told to put
  the bare title in the tag, and the extension strips the prefix anyway.
- **tag** — the `<<CMD:SPOTIFY_QUEUE_SKIP:Get Lucky>>` form the model emits and the mod
  parses.

---

## 11. Tone

The changelog and the readme are written in plain, dry English, no marketing, no emoji, no
"amazing". A version entry says what was broken, why, what changed, and what it costs. Keep
that. If something is not verified, the text says it is not verified.
