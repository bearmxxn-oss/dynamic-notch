# How the code works — Dynamic Notch

Two documents exist for a reason: `AI-README.md` says *what to do and what not to touch*;
this one says *how the machinery is built*. Both describe `dynamic-1.7.91.txt` (47,010 lines,
CRLF, no BOM) and `quick-queue.js` (extension 3.4).

---

## 1. What a Windhawk mod file actually is

A Windhawk mod is a **single** `.wh.cpp` file. There is no project, no other source file, no
`#include` of your own headers — everything lives in the one translation unit, which Windhawk
compiles with MSVC inside its own engine. Three specially-marked comment blocks at the top are
not comments to the compiler, they are the mod's identity, its app page and its settings page:

```
1–10     // ==WindhawkMod==          metadata
12–90    // ==WindhawkModReadme==    the readme Windhawk shows in-app (markdown, in a /* */ block)
92–1008  // ==WindhawkModSettings==  the settings page (YAML, in a /* */ block)
```

### 1.1 The metadata block

```c
// @id              dynamic-notch
// @name            Dynamic Notch
// @description     A living, breathing pill overlay for Windows: ...
// @version         1.7.91
// @author          mxxnbear
// @github          https://github.com/mxxnbear
// @include         windhawk.exe
// @compilerOptions -lole32 -loleaut32 -lshcore -ld2d1 -ldwrite -ldwmapi -lgdi32 -luser32 ...
// @license         MIT
```

What each line does here:

- **`@id`** is the identity the catalog and the settings store key off. It must never change:
  the per-mod settings live under `HKCU\SOFTWARE\Windhawk\Engine\Mods\<id>\Settings`.
- **`@version`** is the single source of truth for the version. Nothing else in the file
  carries it. A release tag must match it.
- **`@github`** must name the account that opens pull requests to `ramensoftware/windhawk-mods`
  — the catalog rejects a PR from anyone else.
- **`@include windhawk.exe`** is not "attach to Explorer". This is a **tool mod**: Windhawk
  injects into its own `windhawk.exe`, and the mod then relaunches itself as a dedicated
  process. See §2.
- **`@compilerOptions`** is the linker line. Direct2D, DirectWrite, WIC, DWM, shell, Winsock,
  WinHTTP, PDH, setupapi, bcrypt are all linked here — a new dependency means a new `-l`.
- **`@license`** is required-ish: mods without one are submitted under MIT anyway.

### 1.2 The settings block

YAML, a list of **groups**; each group is a mapping whose key is the group name and which
also carries a `$name` label for the page. Inside a group, each setting is a mapping with a
default value as its first key:

```yaml
- Themes:
  - AccentColorMode: custom
    $name: Accent color mode
    $description: How the glowing accent color is chosen. Custom hex is the default ...
    $options:
      - custom: Custom hex (default)
      - auto: Auto, from album art
      - system: System (Device Accent)
  - PillOpacity: 100
    $name: Pill transparency
    $description: 35 to 100. Lower values make the island more see-through.
```

Facts that matter:

- **`$name` and `$description` are the UI.** A setting without them shows as a bare key.
- **The order of the block is the order of the page.** That is the whole trick used in
  1.7.91 to make the accent colour reachable: `AccentColorMode` was moved to the first line
  of `Themes`. Nothing else changed.
- **The default in the YAML is the value an existing install keeps.** Changing a default only
  affects installs that never touched the setting — so compiled defaults in `struct Settings`
  were changed to match, or an absent value would still fall back to the old behaviour.
- **A setting is read as `Group.Key`**: `Wh_GetIntSetting(L"Themes.PillOpacity")`.
- Control types: a `$type` key turns a key into a dropdown, a checkbox list, a text field or a
  slider. This mod uses dropdowns (`$options`) and plain values, and reads numbers with
  `Clamp`.

The nine groups: **Gemini** (32 keys), **Appearance** (16), **Themes** (29), **Animations**
(13), **Modules** (28), **Lyrics** (13), **Indicators** (10), **Behavior** (6), **Shortcuts**
(18). Roughly 180 settings in total.

### 1.3 The three storage APIs, and when each is used

| API | Scope | Used here for |
| :--- | :--- | :--- |
| `Wh_GetIntSetting` / `Wh_GetStringSetting` | what the user typed on the settings page | every setting, read **only** in `LoadSettings` |
| `Wh_GetIntValue` / `Wh_SetIntValue` | per-mod storage that survives a settings reload, invisible in the UI | `ManuallyHidden`, `SiriQuickMode`, and ~90 other runtime remembers |
| `Wh_GetStringValue` / `Wh_SetStringValue` | same, strings | the Drive token blobs, remembered mixer choices |

`Wh_Log` writes to Windhawk's mod log (and DebugView). This file has 107 `Wh_Log` calls and
they are the debugging story: the position instrument in 1.7.90 is one of them.

Counted usage in this file: 70 × `Wh_GetIntSetting`, 37 × `Wh_GetIntValue`, 92 ×
`Wh_SetIntValue`, 16 × `Wh_SetStringValue`, 3 × `Wh_GetStringValue`, 1 ×
`Wh_GetStringSetting` (wrapped in `GetStringSettingCopy`, which frees it).

---

## 2. The tool-mod pattern: two processes, one of them idle

A mod that draws its own window does not need to hook anything. Windhawk's answer is the
**tool mod** pattern, and this file implements the template verbatim at the end:

```
windhawk.exe (injected copy)
  Wh_ModInit          -> detects it is the launcher, sets g_isToolModProcessLauncher = true,
                         returns TRUE without doing anything
  Wh_ModAfterInit     -> relaunches windhawk.exe with:  ... -tool-mod "dynamic-notch"
                         (through CreateProcessInternalW, so no window flashes)

windhawk.exe -tool-mod "dynamic-notch"   (the real mod)
  Wh_ModInit          -> takes the mutex "windhawk-tool-mod_dynamic-notch", hooks the
                         process entry point with Wh_SetFunctionHook so the process never
                         runs its own main, then calls WhTool_ModInit
  WhTool_ModInit      -> LoadSettings(); StartThreads(); log "Dynamic Notch initialized."
  WhTool_ModSettingsChanged -> LoadSettings() again, in place
  WhTool_ModUninit    -> WM_CLOSE the window, StopThreads(), log "unloaded"
```

Consequences worth knowing before editing:

- **`Wh_SetFunctionHook` is the only hook in the entire file**, and it exists to keep the
  tool-mod process from running `windhawk.exe`'s own entry point. There is no hooking of
  Explorer, of DWM, or of any app. Everything the mod does, it does with normal Win32.
- **The mod runs in its own process**, so a crash is a crashed island, not a crashed desktop.
  It also means it can be a normal GUI app: own threads, own COM apartments, own window.
- **`WhTool_ModSettingsChanged` is called on the same thread** as init, and `LoadSettings` is
  written to be safe to call at any time (it builds a fresh `Settings` and swaps it under a
  mutex).

---

## 3. Threads and the state model

`StartThreads()` (line 46707) starts eight Win32 threads, each with a `*ThreadProc`:

| Thread | Job | Wakes on |
| :--- | :--- | :--- |
| Render | window, D2D, the frame loop | its own timing, window messages |
| Media | what is playing, via WinRT `GlobalSystemMediaTransportControls` | `g_mediaWakeEvent` or a poll |
| System sampler | CPU, RAM, GPU, disk, network (PDH + `GetSystemTimes` + `GetIfTable2`) | `g_systemWakeEvent` or a poll |
| Weather | wttr.in + Open-Meteo | its own interval |
| Keyboard | `WH_KEYBOARD_LL` install, hotkeys, Caps Lock | hook callbacks + a backstop tick |
| Mouse | `WH_MOUSE_LL`, hover and click-through decisions | hook callbacks + `WM_APP_MOUSE_WAKE` |
| Notifications | WinRT `UserNotificationListener` (behind `DYNAMIC_ISLAND_HAS_USER_NOTIFICATION_LISTENER`) | listener callbacks |
| Downloads | `ReadDirectoryChangesW` on the Downloads folder | overlapped I/O |

Plus, outside `StartThreads`: the **Siri bridge** server (`CreateThread`, line 38345), and
`std::thread`s for the Gemini request, the Drive sync, the history index and the file previews.

### The shared state

```c
struct SharedState {            // line 2337
    MediaSnapshot media;
    ClipboardSnapshot clipboard;
    NotificationSnapshot notification;
    VolumeSnapshot volume;
    CapsLockSnapshot capsLock;
    TimerSnapshot timer;
    DeviceSnapshot device;
    DoNotDisturbSnapshot doNotDisturb;
    BatterySnapshot battery;
    ProgressSnapshot progress;
    SystemSnapshot system;
    WeatherSnapshot weather;
    bool muted;
    std::vector<FileTrayItem> fileTrayItems;
};
```

- `g_stateMutex` guards `g_state`; producers lock, write, unlock. The renderer **copies** what
  it needs and draws from the copy — never draws under the lock.
- `g_settingsMutex` guards `g_settings`, the same way.
- `g_layoutDirty` is an `std::atomic<bool>`: "something changed size, recompute the layout".
  Any module that can change the island's dimensions sets it. Forgetting to is the classic
  bug that shows as a pill that is the right size one frame late.
- `g_stopEvent` is the shutdown signal; every blocking wait is
  `MsgWaitForMultipleObjects(1, &g_stopEvent, FALSE, timeout, QS_ALLINPUT)` so window
  messages still arrive while parked.

### SpringValue: the animation primitive

```c
struct SpringValue {            // line 2354
    float value, velocity, target;
    void Reset(float v) { value = target = v; }
};
```

Every moving thing — width, height, nudge, hover, page rubber, volume steps, dots — is a
spring stepped per frame. "Settled" means `|value - target| < eps && |velocity| < eps`, and
that predicate is what lets the loop park (§4). There is no tween list and no animation
queue: the springs are members of the loop, and the loop is the clock.

---

## 4. The window, and why it costs nothing when idle

`RenderThreadProc` (line 45013) does, in order:

1. `CoInitializeEx(APARTMENTTHREADED)` — WinRT and shell calls need it.
2. Register a window class and create the overlay:

```c
CreateWindowExW(
    WS_EX_LAYERED | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TRANSPARENT,
    kWindowClass, L"Dynamic Notch", WS_POPUP, 0, 0, 520, 140, ...);
```

`LAYERED` for per-pixel alpha, `TOPMOST` to stay above, `TOOLWINDOW` to stay out of Alt-Tab
and the taskbar, `NOACTIVATE` so clicking it never steals focus from the game or the editor,
`TRANSPARENT` so it is click-through by default. The mouse thread re-enables hit-testing over
the island's own geometry — that is why hover works while clicks still fall through everywhere
else.

3. `ChangeWindowMessageFilterEx` for `SHELLHOOK`, `TaskbarCreated`, `WM_COPYDATA`: the window
   is not elevated, but it wants those messages from the shell.
4. `EnableBlurBehind` + `ApplyBackdropMaterial` (Mica/Acrylic behind the pill), then
   `ShowWindow(SW_SHOWNOACTIVATE)`.
5. `Renderer renderer; renderer.Initialize(hwnd)` — D2D factory, DWrite factory, a
   `DCRenderTarget` with `B8G8R8A8` premultiplied alpha and `GDI_COMPATIBLE`, then a backing
   bitmap.
6. Restore `ManuallyHidden` from `Wh_GetIntValue`, honour it.
7. The frame loop.

### Presentation

Drawing goes into a memory DC, then the whole thing is handed to the compositor in one call:

```c
UpdateLayeredWindow(hwnd_, nullptr, &dst, &size, dc_, &src, 0, &blend, ULW_ALPHA)
```

There are two of these: line 15163 for the glass window (the separate panel the menu and the
Siri chat open into) and line 17117 for the island itself. Nothing is invalidated and nothing
is repainted by Windows — the mod owns every pixel it puts on screen.

### The idle story

The loop is a fixed-target scheduler (`nextFrameTarget`), and it refuses to run when nothing
can move:

- If the island is hidden and every spring has settled, it calls `MsgWaitForMultipleObjects`
  with `INFINITE` — **the process blocks in the kernel and burns zero CPU** until a hotkey, a
  settings change or a window message wakes it.
- `timeBeginPeriod(1)` is requested **only while animating** and released when parked. It used
  to be taken for the process's whole life, which is a real power cost on a laptop.
- The renderer takes a `tickOnly` flag: a frame that only advances a clock does not
  rebuild geometry, brushes or text.

This is the property the user cares about most ("read 0% in Task Manager"), so any change that
makes a frame run while nothing moves is a regression even if the picture looks identical.

---

## 5. Settings: one door in, one shape out

`LoadSettings()` (line 5034) is ~1,100 lines and does exactly one thing: read every setting
once, into a local draft.

```c
void LoadSettings() {
    Settings next;                                  // a fresh, defaulted draft
    ...
    next.position = Position::TopCenter;            // string -> enum
    next.sizeScale *= GetPrimaryMonitorDpiScale();  // AutoDpiScale
    next.pillOpacity = Clamp(...);                  // numbers are clamped, never trusted
    ...
    { std::lock_guard lock(g_settingsMutex); g_settings = std::move(next); }
    g_layoutDirty = true;
    if (g_hwnd) PostMessageW(g_hwnd, WM_APP_MOUSE_WAKE, 0, 0);
    if (cityChanged && g_settingsChangedEvent) SetEvent(g_settingsChangedEvent);
    if (capsLockChanged) NotifyKeyboardThreadSettingChanged();
}
```

Points of style that are worth copying:

- **One draft, one swap.** Nothing half-applied is ever visible.
- **Deltas are computed before the swap** (`cityChanged`, `hotkeySettingChanged`,
  `backdropChanged`, `capsLockChanged`) so only the subsystems that must react are woken.
  Every one of those `!=` comparisons is the difference between "the setting works" and "the
  setting works after a restart".
- **Migrations.** When a default changes and old installs must follow, the code detects the
  old value and rewrites it, logging once: `Wh_Log(L"Shortcuts: defaults migrated; ...")`.
- **Everything downstream reads `g_settings`**, a copy of it, or `Settings` passed by
  reference into the renderer. `Wh_Get*Setting` appears exactly zero times after line 6000.

---

## 6. Layout, centring, and the offset that is not a formula bug

```c
RECT GetAnchorWorkRect();                                  // line 6779, work area of the target monitor
void PositionOverlayWindow(HWND hwnd, int width, int height, int biasX = 0) {   // 6841
    RECT work = GetAnchorWorkRect();
    int x = work.left + (work.right - work.left - width) / 2;   // dead centre
    ...
    x += settings.offsetX;                                       // the user's Horizontal offset
    x += biasX;                                                  // pair bias, when there are two pills
}
```

- `biasX` is `(InterPillGap(...) + secondary->width) * 0.5` and is applied **only** in the
  top-centre and bottom-centre cases, **only** when a secondary activity exists. Without it,
  two pills would be centred on the seam instead of on the pair.
- `flushTop = notchStyle || borderMergedMode` decides whether the window is allowed to hang
  past the top edge (a real notch) or has to sit inside the work area.
- `y += ResolveOffsetY(height)` — vertical offset, with a separate value for the expanded
  state when `SeparateExpandedOffsetY` is on (`#83`).
- DPI: `sizeScale` is multiplied by the monitor scale when `AutoDpiScale` is on, and the
  window is positioned in physical pixels from a work rect already in physical pixels.

**The lesson from 1.7.90/91:** a horizontal drift was reported. The formula is correct; the
only inputs that can move the island off centre are `offsetX` (a user setting) and `biasX` (a
pair of pills). The right move was to instrument and ask which one applies — a `Wh_Log` line
now prints the delta, the bias, `offsetX`, the work rect, the width and the position, once per
distinct value. Patching the centring blindly would have broken the two-pill case, which is
correct today.

---

## 7. What is on the island: activities, modules, and the order of the drawing

`struct Activity` (line 1971) is the answer to "what is a pill right now":

```c
struct Activity {
    IslandKind kind = IslandKind::Idle;
    float width = 120.0f, height = 36.0f;
    float gapHeight = 0.0f;    // size used for pairing; 0 means "use height"
};
```

The loop asks the modules what they want to be, gets a primary and an optional secondary
activity, springs the window towards those dimensions, and calls
`Renderer::Render(state, settings, primary, secondary, width, height, nudge, hover, pinned,
now, tickOnly, pageRubber)`.

Modules, each with its own `*Snapshot` in `SharedState`: **Media** (art, title, artist,
progress scrubber, shuffle/repeat), **Lyrics** (word-level where timings exist, line-level
otherwise), **Calendar**, **Weather**, **Hardware** (CPU/RAM/GPU/disk/network bars, amber at
75%, red at 90%), **File tray** (paths only, nothing copied), **Focus timer**, **Alerts**
(download finished, battery, DND, Caps Lock, clipboard, missed notifications), **Progress
ring**, **Privacy dots** (camera/mic), **Volume mixer**, **Device picker**, **Idle** (clock,
date, page dots).

The `Renderer` (line 16816) is one class with 453 method declarations: `EnsureTextFormats`,
`EnsureBrushes`, `DrawIslandShape`, `DrawTextRow`, `DrawGlyph`, plus one method per module.
Two things it does carefully:

- **Geometry caches are pruned at the frame boundary** (`cornerGeomCache_`, `notchGeomCache_`)
  so nothing can be freed while it is being drawn with. The caches exist because building a
  superellipse per corner per frame is expensive; 600 entries is the ceiling.
- **Brushes belong to the target that made them.** `Initialize` clears `brushCache_` after
  creating a target; `EnsureBrushes` (line 17648) resolves the accent for the frame:
  `AccentMode::Custom` → `settings.customAccent`, `System` → `GetSystemAccentColor()`,
  `Auto` + cover art → `sampledAccent`, then a contrast correction so white text stays
  readable on whatever colour came out.

---

## 8. Hit-testing: one geometry, two consumers

Every clickable thing has its rectangles computed once, in a function that both the drawing
code and the mouse code call. Examples: `MediaContentPoint` (line 1308) for the media card,
`VolumeUiHit` (4165) for the mixer, `SiriTextHitTarget` / `SiriImageHitTarget` (2718) for the
chat, `SiriRectBox` (2602) for the prompt.

The rule, learned the hard way in 1.7.90: **if the origin used to convert a click differs from
the origin used to place the text, the click is off by exactly that difference.** The Siri
prompt's text starts at `pillRect.left + 62.0f` (past the "+" button) while the click was
converted from `g_siriInputBox.left` — 62 px, about eight characters. The fix was to capture
`g_siriDraftTextBox` after the layout pass, reset it at the top of each frame, and use it in
both conversion paths.

---

## 9. Bridges: the two places where the mod talks to something else

### 9.1 The Spicetify extension (line 37618)

The mod listens on the **loopback interface only**; the extension polls. An extension inside
Spotify cannot open a socket to listen and cannot read files, but it can fetch.

```
ports      8842, 8843, 8844, 8845  (first free one wins)
hand over  extension -> GET /next?wait=1, held open up to 10 s (3.8)
           or GET /next, every 800 ms, on a mod without the hold
answer     extension -> POST /result  { id, ok, message }
verbs      play | queue | queskip | liked | lyrics
timeouts   alive 6.0 s, ack 2.5 s, hold 10.0 s, unread command dropped after 25 s
state      extension -> POST /state  (playing track, position) ; GET /ping  (+ "hold": true)
```

Why it exists: queueing needs a *user* authorisation. The client-credentials route the mod
uses for search has none, so "add this to my queue" is impossible from the mod alone. The
extension is already signed in as the user. **No token crosses the socket — only a verb and a
target string.**

Request/answer around it: `SiriBridgeRun(verb, target, &ok)` queues the command and waits for
the answer, so the model's reply can truthfully say "queued" or "the extension is not there".

**Why a held request (1.7.98 / 3.8).** A poll interval is a floor on latency: a command queued
just after a request waited out the remaining 800 ms, and the answer paid the same tax on the way
back. A held `/next?wait=1` removes the floor. The wait is a `std::condition_variable` signalled by
`SiriBridgePost` and by `POST /result`, so nothing spins: the held request wakes zero times until
there is something to say, and `SiriBridgeWaitFor` no longer asks every 50 ms either.

It runs on its own thread because the accept loop is single-threaded and `/result` arrives on the
same socket: holding inside the loop would block the very answer the hold is waiting for. For the
same reason `SiriBridgeHoldNext` owns its socket from the moment it is handed over, and
`SiriBridgeStop` notifies the condition variable so held requests do not sit out their ten seconds
while the mod is going away.

### 9.2 Siri

- **Gemini** over WinHTTP: REST + SSE streaming, multimodal attachments (images, files),
  a worker thread, and a voice meter. Key and model come from the `Gemini` settings group.
- **Tags**: the model is told to answer with `<<CMD:...>>` markers, which the mod parses and
  turns into actions — `SPOTIFY_PLAY`, `SPOTIFY_QUEUE`, `SPOTIFY_QUEUE_SKIP`, `SPOTIFY_ARTIST`,
  `SPOTIFY_ALBUM`, `SPOTIFY_LIKED`, `SPOTIFY_LYRIC`, `SPOTIFY_PEAK`, `SEEK`, `SEEK_REL`,
  `CLOSE`, `LAUNCH`. The prompt text lives at lines 39212+ (French) and 39233 (English).
- **Google Drive sync**: OAuth2 with a PKCE loopback, tokens encrypted with DPAPI, Drive v3
  REST. Optional; nothing else depends on it.
- **History** is indexed on its own thread and saved on shutdown.

### 9.3 Lyrics

Four sources in the user's chosen order: Spicy Lyrics, LRCLIB, Musixmatch, NetEase, with a
millisecond offset setting. The line timings come from the extension when it has them
(`{ uri, synced, lines:[{t, text}] }`), which is what makes "go back to that line" a seek and
not a guess.

Note the JSON handling throughout Siri: **a hand-written reader**, numbers read digit by digit,
no `sscanf`, no `strtod`, and a `\u` unescaper that emits UTF-8 two bytes at a time. It is
deliberate: the file stays free of `<charconv>`-era surprises and locale behaviour.

---

## 10. The extension: 1,200 lines, no build step

`quick-queue.js` is one IIFE. What it does, in the order it matters:

1. **The row button.** Finds the like button of the actions cell, inserts a wrapper before it,
   reuses *that button's* classes so it looks native, and reads the track URI from the React
   fibre (the URI is not in the DOM). Rows are virtualised: a wrapper holding the right URI is
   **moved**, never rebuilt — rebuilding is a visible flash. A write budget (6 writes / 2 s
   per row) exists as a backstop, not as the fix.
2. **The bridge client.** Discovers the port over 8842–8845 via `/ping`, then holds `/next?wait=1`
   open (10 s, re-armed at once) when the mod says `"hold": true`; otherwise polls `/next` every
   800 ms. Every failure is a `console.log`, never a toast.
3. **Lyrics and state push**: on `songchange`, send the timed lines and the player state.
4. **Resolving a spoken title into a track** — the piece that changed in 3.4:
   - search through `Spicetify.CosmosAsync` (`/v1/search?type=track&limit=10`), then
     `SearchAPI.requestSearch` in two shapes, then any GraphQL definition whose name mentions
     search;
   - collect **every** track in the reply, whatever the shape (`collectTracks`, capped at 200,
     depth 10);
   - score by name: exact `+100`, request-contains-name `+55`, name-contains-request `+80`,
     shared words `+12` each, an artist word in the request `+18` and `+240` more if a
     non-trivial word matched, and `MIN_SCORE = 12` below which nothing is picked at all;
   - **taste index (3.4)**: eight seconds after start, read up to 1,000 newest Liked Songs via
     `LibraryAPI.getTracks` or `/me/tracks`, keep `title|artist` pairs, titles, and an artist
     counter; rebuild hourly. Tie-break weights: liked pair `+240`, liked artist `+24…+80`,
     liked title alone `+40`. The library can only lift a candidate that already passed
     `MIN_SCORE`, so an unknown title still resolves to nothing.
   - the pick is logged with its reason: `search picked Starlight - Muse of 10 candidate(s),
     in liked songs`.

Why scoring instead of "take the first result": Spotify always answers something. Taking the
first is how "instant crush" used to queue a track nobody asked for.

---

## 11. Where this code is fragile, and why

- **The row button reads the DOM**, which Spotify changes without notice. The mitigations are
  structural (anchor on the like button's classes, move don't rebuild, no test-ids in the
  primary path) — not cosmetic.
- **`Spicetify.*` internals are not an API.** Every call is tried in several shapes and its
  failure is logged, never fatal.
- **WinRT surfaces** (media, notifications, privacy) differ by Windows build;
  `DYNAMIC_ISLAND_HAS_USER_NOTIFICATION_LISTENER` and the `#if` guards exist for that.
- **D2D caches** live across frames; a `TARGET_LOST` or a device reset must not hand out a
  stale brush. `brushCache_.clear()` on init is the rule, not an accident.
- **Anything read from the settings in the draw path** is a bug: it would take the settings
  mutex 60 times a second.
- **A frame that runs while nothing moves** is a power regression, and the user measures it.

---

## 12. Checklist before handing a new version back

```
[ ] version bumped in exactly one place (// @version) and matching the CHANGELOG heading
[ ] lone LF count == 0 in the mod file                    (CRLF preserved)
[ ] YAML settings block parses, 9 groups
[ ] braces and parens balanced in the code half
[ ] no Wh_Get*Setting call added outside LoadSettings
[ ] new setting: YAML + Settings field + read with clamp + use  (all four)
[ ] geometry used by a click is the same one used to draw
[ ] extension: node --check, and a vm harness for any behaviour change
[ ] no toast, no dialog, no new UI in the extension
[ ] the changelog entry says what was broken, why, and what it costs
```
