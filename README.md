# Dynamic Notch

A pill at the top of the screen that opens on hover: the track you are playing with its cover
art and controls, synced lyrics, the weather, the calendar, CPU/RAM/GPU/disk/network, the files
you drop on it, alerts, a volume mixer, and a Siri-like assistant. It is painted with Direct2D
rather than assembled from Win32 controls, so it rounds its own corners and animates on its own
clock. When nothing on it moves it draws nothing at all and reads 0% in Task Manager — that is
the whole technical argument for it, and the property every change has to protect.

It is a Windhawk **tool mod**: its own process, no injection into Explorer, a layered Direct2D
window. The queue button inside Spotify and the bridge the mod needs come from a separate
Spicetify extension.

## What is in the repository

| Path | What it is |
| :--- | :--- |
| `mods/dynamic-notch.wh.cpp` | the mod, 47,373 lines, `@version 1.7.101`, every line CRLF |
| `extensions/quick-queue.js` | the Spicetify extension, **3.12** — see `extensions/README.md` |
| `CHANGELOG.md` | every version since 1.7.9, newest first |
| `docs/CODE-GUIDE.md` | how the machinery is built: tool-mod pattern, threads, state, layout, bridges |
| `docs/AI-README.md` | what to do and what not to touch, the line map, the open work |
| `docs/NOTES.md` | the project's logbook, in French — decisions, dead ends, session journal |
| `tools/prompt-tag-check.py` | fails when the French and English Siri prompts stop documenting the same tags |

The file is named `.wh.cpp` on purpose: it is the file Windhawk compiles. It arrived as
`dynamic-1.7.91.txt`, which is the 1.7.91 state byte for byte; the copy here has moved on
since, so the two differ by every change made after that version.

## State

- **Extension 3.12** — `qs random access memories` now works: when the track search finds nothing,
  the same text is retried as an album, its tracks go into the queue in album order, and `qs` skips
  onto the first one. A real title is never second-guessed, because the fallback only runs on
  "nothing found". No mod line changed, so no new mod version.
- **Mod 1.7.101 + extension 3.11** — "put the whole album on" finally has a tag of its own:
  `SPOTIFY_QUEUE_ALBUM` searches albums instead of tracks, reads the release's track list and
  fills the queue in album order, through the same bridge. Both prompts document it, the direct
  local path skips the model for it, and the verdict line speaks of albums.
- **Mod 1.7.100** — three per-frame costs that were being paid for nothing: the system accent was
  re-queried (a `GetProcAddress` and a DWM round-trip) on every painted frame, the backing DIB of
  the island was re-created whenever the frame moved by a pixel, and the artwork clip layer was
  allocated per draw. The accent is cached for a second, the surface only ever grows, the layer is
  a member.
- **Mod 1.7.99** — the Windows volume-OSD sweep keeps its 10 ms pace only for the first 300 ms
  where a flash could be seen and drops to 60 ms after that (200 wake-ups per volume change
  become 58), and a per-second foreground-window query nothing ever read is gone.
- **Mod 1.7.98** — the bridge stopped waiting out a poll interval: the extension holds its
  request open and the mod answers it the moment a command is queued, so a command lands in
  milliseconds instead of up to 800 ms — and an idle bridge sends one request every ten
  seconds instead of 1,250, because the wait is a condition variable and not a loop.
- **Mod 1.7.97** — the constant clang warned about is used again: the late queue verdict
  takes its eight seconds from `kBridgeQueueAckSeconds` instead of a literal, so the build is
  quiet and the number lives in one place.
- **Mod 1.7.96** — asking for a track no longer blocks the reply: the queue command is handed
  to the extension and its verdict arrives as a message of its own, so the island never waits
  on a search and a command that worked can no longer be reported as timed out.
- **Mod 1.7.95** — the lyrics race that made the island deny lyrics it had just been sent is
  closed, the peak lands on the final chorus instead of the first, and a spent web-search
  quota no longer ends the answer.
- **Mod 1.7.94** — the Siri prompt is rewritten: both languages document the same 26 command
  tags (the French copy was missing three that work), one tag per line with its trigger
  phrases, and no tone of its own -- the register comes from the custom instructions.
- **Mod 1.7.93** — a queued track gets eight seconds to be confirmed instead of two and a half,
  and a late answer no longer claims nothing happened; the mod log reports the liked-songs index
  the tie-breaking depends on.
- **Extension 3.10** — the set of queued uris is built once per frame instead of once per row:
  on a 200-row view over a 500-track queue, 804 Sets fed with 402,000 elements become 4 Sets fed
  with 2,000, for the same buttons and the same queued marks.
- **Extension 3.9** — the row observer only collects what changed and looks at it once per
  frame, instead of running a `closest()` and a row query per added node: on a 200-row flood
  that is 2 row-list rescans touching 201 elements, down from 202 rescans touching 40,401, with
  the same buttons built. The liked-songs index also breathes 120 ms between its ten pages.
- **Extension 3.8** — asks the mod once and waits for the answer instead of asking every 800 ms,
  on a mod that says it holds (`/ping` → `"hold": true`); an older mod is polled exactly as
  before, and a hold that answers too fast falls back to the plain interval instead of spinning.
- **Extension 3.6** — the queue button is pinned to the left edge of the row's actions cell
  (the side no longer varies with what the "···" button calls itself, and a button pushed right
  by a hover-time tick is brought back), and a search whose top score is shared by different
  artists asks which one instead of queueing the first.
- **Mod 1.7.92** — the artist line under the title shows the whole cast instead of the lead
  name. Spotify publishes only the first artist in Windows' media session; the Spicetify
  extension has been sending the full list on every song change since 3.x and nothing read
  it. The lyrics keep asking their sources with the session's own artist string.
- **Mod 1.7.91** — the accent colour settings are the first two entries of `Themes` and default
  to custom `#ffffff`, not the Windows device accent.
- **Extension 3.5** — the queue button sat on the left of the tick, which is where 3.6 pins it.
  The 3.4 scoring is untouched: Liked Songs break search ties (a liked pair `+240`, a liked
  artist `+24…+80`, a liked title `+40`), while an artist you name still wins by whole words.
- **Open, blocking:** the island's horizontal offset. Instrumented in 1.7.90, waiting on two
  answers: is one pill or two on screen when it drifts, and what is *Horizontal offset* set to.
  The centring formula is correct; do not patch it blind.
- **Open, not started:** hit boxes for the three texts of the media card (task 58),
  drag-to-select in the Siri prompt.

## Building and installing

There is no build in this repository. Windhawk compiles the single `.wh.cpp` in its own engine,
so the loop is: paste the file into a new mod in Windhawk, compile, and read the mod log.

```powershell
# install Windhawk, then: Mods -> + -> Create new mod -> paste mods/dynamic-notch.wh.cpp
# the extension, then:
Copy-Item .\extensions\quick-queue.js "$env:APPDATA\spicetify\Extensions\"
spicetify apply
```

Distribution goes through a pull request that adds this file to the
`ramensoftware/windhawk-mods` catalog. Two things must agree or the release is refused: the
`// @version` line and the top `## ` heading of `CHANGELOG.md`, and `// @github` must name the
account that opens the pull request.

## Checking a change

What can be verified without Windows is worth verifying every time:

```bash
python3 - <<'PY'
import io, yaml
s = io.open('mods/dynamic-notch.wh.cpp', encoding='utf-8', newline='').read()
print('lone LF', sum(1 for i, c in enumerate(s) if c == '\n' and s[i-1] != '\r'))   # must be 0
m = s.index('// ==WindhawkModSettings=='); i = s.index('/*', m); j = s.index('*/', i)
print('groups', len(yaml.safe_load(s[i+2:j])))                                      # must be 9
code = s[j:]
print('braces', code.count('{') - code.count('}'), 'parens', code.count('(') - code.count(')'))
print('version lines', s.count('// @version'))                                      # must be 1
PY
```

For the extension: `node --check extensions/quick-queue.js`, plus a `vm` harness against a fake
`Spicetify` for any behaviour change. Nothing in this repository compiles the C++.

The import of 3.4 was checked with `node --check` and a `vm` run against a fake client that
reproduces the case 3.4 exists for: with Spotify listing the Superman Lovers first and the Muse
track in the liked set, `search("starlight")` picks Muse, `search("starlight superman")` picks the
Superman Lovers, and an unknown title still answers nothing. **Not** against a real client, and
not with the project's 13-case harness, which was not supplied. The 3.5 placement was checked
on a real DOM (jsdom) across five row shapes, and the same harness was run against 3.4 first to
watch it fail.

## Licence

MIT — see [`LICENSE`](LICENSE). The `@license` line in the mod metadata says the same.
