# The Spicetify extension

`quick-queue.js` — **3.4**, 1,197 lines — one IIFE, no build step, no dependencies, no settings
screen and no toast. It does two things: injects one queue button into each track row, and
serves the mod over the loopback bridge (verbs `play`, `queue`, `queskip`, `liked`, `lyrics`).

Install:

```powershell
Copy-Item .\extensions\quick-queue.js "$env:APPDATA\spicetify\Extensions\"
spicetify config extensions quick-queue.js
spicetify apply
```

The `VERSION` constant in the file is the authority on what is in it. It says `3.4`, which is
the version `CHANGELOG.md` and `docs/AI-README.md` §9 describe.

## What 3.4 added over 3.3

The Liked Songs taste index, 154 lines and one reason: `qs starlight` was queueing the Superman
Lovers because two exact name matches were a tie and the tie fell to Spotify's order.

- Up to ten pages of 100 liked tracks, title and artist only, read through
  `LibraryAPI.getTracks` with `/me/tracks` as the second route; rebuilt hourly, first attempt
  eight seconds after start. Nothing leaves the client and there is no new permission.
- Weights: a liked pair `+240`, a liked artist `+24 + 4 × count` capped at `+80`, a liked title
  under another artist `+40`.
- The library can only lift a candidate that already passed `MIN_SCORE`, so an unknown title
  still answers "nothing found".
- An artist the user *names* now matches whole words (`muse` no longer matches `museum`) and is
  worth `+240`, which outranks the library: `starlight muse` is Muse.
- The pick log names its reason, and `__quickQueue.taste()` / `rebuildTaste()` expose the index.

## Verified, and how

- `node --check extensions/quick-queue.js` — parses.
- A `vm` check against a fake client (not the project's 13-case harness, which was never
  supplied) reproduces the case the changelog claims 3.4 fixes, with Spotify's reply listing
  the Superman Lovers first and the Muse track in the liked set:

  ```
  taste index                  : {"tracks":3,"artists":2,"source":"liked songs"}
  search 'starlight'           : Muse                (log: picked … in liked songs)
  search 'starlight superman'  : The Superman Lovers (naming the artist outranks the library)
  search of nonsense           : null                ("nothing found", the library does not rescue it)
  ```

  The module also logs `v3.4 ready`, exposes `window.__quickQueue`, and throws nothing.
- The wire format was read on both sides: `GET /ping` must answer `app: "dynamic-notch"`,
  `GET /next` returns `{id, verb, target}`, `POST /result` takes `{id, ok, message}`,
  `POST /state` and `POST /lyrics` take the bodies this file sends. All four routes and all five
  verbs match the mod's router at `mods/dynamic-notch.wh.cpp` line 38099.

## Not verified

Nothing here has run inside a real Spotify client. The row button, the React-fibre URI read,
the shape of `LibraryAPI.getTracks` on a real build and every `Spicetify.*` call remain guesses
at surfaces this machine cannot see — the same position the changelog records for 3.0 through
3.4. In particular, how the liked collection is paged is *supposed*, not observed.

## Two things left alone on purpose

- `rawKeyHandler`, `contextItem`, `topbarButton`, `settingsItem`, `PLUS_ICON`, `lastPointer` and
  `ID_RE` are each declared and never read — the remains of the hotkey, the right-click entry,
  the top-bar button and the profile-menu settings that 3.0 removed, along with their section
  headers. They are inert, and they are in the shipped 3.4 as well.
- The reason string in the pick log has three cases but two answers: `affinity >= 240` reports
  `in liked songs` and everything else above zero reports `liked artist`, so a liked *title*
  under another artist (`+40`) is logged as `liked artist`. The score is right; the word is
  loose. Fixing it is a change to the extension, not a description of it.
