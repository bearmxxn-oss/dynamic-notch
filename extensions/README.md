# The Spicetify extension

`quick-queue.js` — **3.12**, one IIFE, no build step, no dependencies, no settings screen and no
toast. It does two things: injects one queue button into each track row, and
serves the mod over the loopback bridge (verbs `play`, `queue`, `queskip`, `queuealbum`, `liked`,
`lyrics`).

Install:

```powershell
Copy-Item .\extensions\quick-queue.js "$env:APPDATA\spicetify\Extensions\"
spicetify config extensions quick-queue.js
spicetify apply
```

The `VERSION` constant in the file is the authority on what is in it. It says `3.12`, which is
the version `CHANGELOG.md` describes. The scoring half is still the one 3.4 wrote down in
`docs/AI-README.md` §9, plus the tie rule 3.6 adds below.

## What 3.12 changed

The shorthand the user actually types still went to the track search, so `qs random access
memories` answered "nothing found" even with 3.11 installed. When the track search finds nothing and
the verb is `queue` or `queskip`, the same text is now retried as an album: `queueAlbumTracks` fills
the queue in album order, and `qs` skips onto the first track once the queue holds it (the wait
moved out of `queueThenSkip` into `skipWhenQueued`, shared by both). The fallback runs only on
"nothing found", so "q get lucky" is untouched. Measured through the real bridge in jsdom: 13
tracks + one skip for `qs random access memories`, exactly one track for `q get lucky`, and
"nothing found for \"zzzqqq\"" when neither search has an answer.

## What 3.11 changed

A new verb, not new behaviour for what already worked. `queuealbum` answers "put the whole album
on": the album is searched (`type=album`), scored on title and artist exactly like a track — the
arithmetic moved into `scoreNameAndArtist`, which `scoreTrack` now calls and then adds the library
tie-break to — and its own track list is read with `AlbumAPI.getAlbum` (falling back to
`getAlbumTracks` only when that answer carries no list) so every track goes into the queue in album
order. Two albums on an identical score by different artists queue nothing and answer
`ambiguous album: …`. Measured in jsdom with the real bridge loop: 13 tracks in album order, the
Drumless edition and a cover band's same-name album rejected in favour of the exact match, and
"q get lucky" still choosing "Get Lucky - Daft Punk" over the radio edit.

## What 3.10 changed

Cost, not behaviour. `processRow` asked `queuedUris()` -- which builds a fresh `Set` from the
player's entire queue -- whether the row's track was already queued, so the whole queue was mapped
again for every row of every frame. On a 200-row view over a 500-track queue that is 402,000 uri
copies per render. The set is now built once in `flushRows()` and passed in; the console handle
still calls `processRow(row)` bare, and then it builds its own, as before. Measured in jsdom on
both files: 804 Sets fed with 402,000 elements became 4 Sets fed with 2,000, with the same 200
buttons and the same queued mark on a recycled row.

## What 3.9 changed


Cost, not behaviour. The `MutationObserver` used to do its work inside its own callback: a
`closest()` for every node Spotify added, then a `querySelectorAll(ROW_SELECTOR)` over the whole
mutation target whenever that node was not itself a row -- so a list built one row at a time
rescanned the list on every append. It now collects nodes in a `Set` and does the looking once per
animation frame, which also folds the repeats together. Measured in jsdom, 200 rows appended one
by one, same file otherwise: 202 row-list rescans touching 40,401 elements became 2 rescans
touching 201, with the same 200 buttons, the same recycled row rebuilt, and a row added afterwards
still picked up. Past 400 collected nodes a single `candidateRows()` query replaces the walk.
The liked-songs pages are read with a 120 ms beat between them rather than ten at once.

## What 3.8 changed


The bridge client stopped asking every 800 ms. On a mod whose `/ping` answers `"hold": true`, it
requests `/next?wait=1` and the mod keeps that request open until it has a command, so a command is
handed over in a few milliseconds instead of waiting out a poll interval -- and an idle bridge costs
one request every ten seconds instead of 1,250 an hour. An empty hold re-arms immediately; a held
request that comes back in under 500 ms with nothing in it means the mod is not really holding, and
the client falls back to the 800 ms interval instead of spinning. On an older mod nothing changes:
no flag in `/ping`, no `wait=1`, the same poll as 3.7.

## What 3.7 changed


One line. `reportLyrics` posted the timed lines to the mod and moved on without waiting, so the
answer it sent right after could overtake the lines: the mod then read an empty buffer and
reported "no lyrics" about a track it had just been handed 54 lines for. The POST is awaited now,
and a push that fails is logged instead of disappearing.

## What 3.6 changed

Three things.

**Where the button goes.** It is the first child of the row's actions cell now -- the left edge
of the cell, which is the left of the tick. 3.5 recognised the tick and the "more" menu by what
they call themselves, and that is what made the side vary from row to row: where the label
matched, the button went left; where it did not, it fell through to the last button and stayed on
the right. Nothing is asked of a label any more: the trailing button is the "more" menu by
position, its left neighbour is the anchor, and when there is no neighbour the left edge of the
cell is. Every pass re-asserts it, so a tick that appears on hover and pushes the button to the
right is repaired by the next pass instead of staying there.

**A tie between artists is a question.** The scorer still picks a best candidate, and it now also
returns the rivals: different artists on exactly the same score, up to three. `queue` and
`queskip` answer with that list and queue nothing. Naming the artist in the request settles it,
because a named artist is +240 in the score.

**The index reports itself.** `/state` carries `tasteLiked`, `tasteArtists` and `tasteSource`, so
the mod log can print `Quick queue: 42 liked track(s), 12 artist(s), source liked songs`. That
index decides every tie and has no screen of its own.

## What 3.5 changed

One thing, in the row: **which side of the tick the queue button appears on**.

The trailing cell of a row holds the tick, then the "more" menu. The button used to be inserted
before *the last button in the row*, which is the "more" menu — so it landed between the tick and
the "&#8943;", on the hovered row the duration stopped lining up with the durations below it. It
is inserted before the tick now, inside the same cell and on its left, with the gap on its own
right so nothing to the right moves.

What decides the anchor, in order: a button carrying `aria-checked`; a button whose label says
like/save; the element immediately before the "more" menu. The rightmost candidate wins, because
a row in selection mode also carries an `aria-checked` checkbox in the index cell and taking the
first match threw the button to the far left of the row.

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
- The placement, on a real DOM (jsdom) rather than a hand-rolled fake, across five row shapes: a
  playlist row with a select-mode checkbox, a tick that is a plain `<button>`, a search result
  with a like button and no "more" menu, a row whose tick is a marked `<div>` (the reported
  shape), and a row with only the "more" menu.

  ```
  PASS  playlist row, select-mode checkbox   [queue] tick more   duration untouched
  PASS  tick is a plain button               [queue] tick more   duration untouched
  PASS  search result, like button only      [queue] tick        duration untouched
  PASS  tick is a marked div (reported)      [queue] tick more   duration untouched
  PASS  only the more menu                   [queue] more        duration untouched
  ```

  Each row is also processed twice: the second pass does not move the button. **Run against
  3.4, the same harness fails two of the five** — `tick [queue] more` on the reported shape, and
  `[queue] cb` in the index cell when a select-mode checkbox is present — which is the proof that
  the harness can fail before it is believed.
- The scorer is unchanged: the same three searches answer what they answered in 3.4 (`starlight`
  → Muse, `starlight superman` → the Superman Lovers, nonsense → nothing).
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

Nothing here has run inside a real Spotify client. The row's shape in Spotify's build is
inferred from a screenshot, not read out of the DOM — so 3.5's four rules are what the button
falls back through, not a claim about which one fires in your build. The React-fibre URI read,
the shape of `LibraryAPI.getTracks`' reply and every `Spicetify.*` call remain guesses at
surfaces this machine cannot see. In particular, how the liked collection is paged is
*supposed*, not observed.

## Two things left alone on purpose

- `rawKeyHandler`, `contextItem`, `topbarButton`, `settingsItem`, `PLUS_ICON`, `lastPointer` and
  `ID_RE` are each declared and never read — the remains of the hotkey, the right-click entry,
  the top-bar button and the profile-menu settings that 3.0 removed, along with their section
  headers. They are inert, and they are in the shipped 3.4 as well.
- The reason string in the pick log has three cases but two answers: `affinity >= 240` reports
  `in liked songs` and everything else above zero reports `liked artist`, so a liked *title*
  under another artist (`+40`) is logged as `liked artist`. The score is right; the word is
  loose. Fixing it is a change to the extension, not a description of it.
