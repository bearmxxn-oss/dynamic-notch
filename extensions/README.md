# The Spicetify extension

`quick-queue.js` lives here: one IIFE, no build step, no dependencies, no settings screen and
no toast. It does two things — injects one queue button into each track row, and serves the mod
over the loopback bridge (verbs `play`, `queue`, `queskip`, `liked`, `lyrics`).

Install:

```powershell
Copy-Item .\extensions\quick-queue.js "$env:APPDATA\spicetify\Extensions\"
spicetify config extensions quick-queue.js
spicetify apply
```

## Which version is in the tree

**3.3**, 1,046 lines. Not 3.4.

The changelog's "Extension 3.4" section and `docs/AI-README.md` §9 describe 3.4, which adds the
Liked Songs taste index: an index of up to 1,000 liked tracks rebuilt hourly, the `+240` /
`+24…+80` / `+40` tie-break weights, the reason in the pick log, and the `__quickQueue.taste()`
and `rebuildTaste()` handles. **None of that is in this file.** What is here is the 3.3 scorer:
`scoreTrack` (exact `+100`, request-contains-name `+55`, name-contains-request `+80`, shared word
`+12`, artist word `+18`), the `MIN_SCORE = 12` floor, and a pick log that reads
`search picked … of N candidate(s)` without naming the library.

Until the 3.4 file is dropped in here, the repository is one version behind what the documents
describe. The version constant in the file is the authority: `VERSION = "3.3"`.

## Verified, and how

- `node --check extensions/quick-queue.js` — parses.
- A one-off `vm` smoke test against a fake client (not the project's 13-case harness, which was
  not supplied): the module evaluates, registers its `load` listener, logs `waiting for
  PlayerAPI`, starts when `PlayerAPI` appears, logs `v3.3 ready`, exposes `window.__quickQueue`,
  and `strip("qs starlight")` returns `starlight`. No uncaught error.
- The wire format was read against the mod's own router (`mods/dynamic-notch.wh.cpp`, line
  38099): `GET /ping` must answer `app: "dynamic-notch"`, `GET /next` returns
  `{id, verb, target}`, `POST /result` takes `{id, ok, message}`, `POST /state` and
  `POST /lyrics` take the bodies this file sends. All four routes and all five verbs match.

## Not verified

Nothing here has run inside a real Spotify client. The row button, the React-fibre URI read and
every `Spicetify.*` call remain guesses at surfaces this machine cannot see — the same position
the changelog records for 3.0 through 3.4.

## Leftovers worth knowing about

`rawKeyHandler`, `contextItem`, `topbarButton`, `settingsItem`, `PLUS_ICON`, `lastPointer` and
`ID_RE` are each declared and never read — the remains of the hotkey, the right-click entry, the
top-bar button and the profile-menu settings that 3.0 removed, along with their section headers.
They are inert, and they were left alone: removing them is a change, not an import.
