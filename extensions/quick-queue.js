// Quick Queue for Spotify (Dynamic Notch companion)
// One button in every track row, next to the like tick: click to queue, click again to
// remove, shift-click or right-click to play next. Nothing to configure, no menu, no key.
//
// It also serves the mod: the queue, the Liked Songs and the lyrics of the playing track
// go through the loopback bridge, because an extension can read and the mod cannot.
//
// Install:
//   1. copy this file to  %APPDATA%\spicetify\Extensions\quick-queue.js
//   2. spicetify config extensions quick-queue.js
//   3. spicetify apply

(function QuickQueue() {
    "use strict";

    const TAG = "[quick-queue]";
    const VERSION = "3.12";
    const log = (...args) => console.log(TAG, ...args);

    // ── the queue itself ────────────────────────────────────────────────────
    // PlayerAPI.addToQueue takes ContextTrack objects, not bare strings. The
    // metadata field is optional and the client fills it in from the URI.
    async function addToQueue(uris) {
        const tracks = [...new Set(uris)].filter((u) => typeof u === "string" && u.startsWith("spotify:"));
        if (!tracks.length) return 0;
        try {
            if (typeof Spicetify.Platform?.PlayerAPI?.addToQueue === "function") {
                await Spicetify.Platform.PlayerAPI.addToQueue(tracks.map((uri) => ({ uri })));
            } else if (typeof Spicetify.addToQueue === "function") {
                // older builds expose the same call as a plain helper
                await Spicetify.addToQueue(tracks);
            } else {
                throw new Error("no addToQueue on this build");
            }
            return tracks.length;
        } catch (err) {
            // A button that cannot queue says so in the console, not in a red toast over
            // the app.
            log("addToQueue failed", err);
            return 0;
        }
    }

    // ── finding the tracks the pointer or the selection points at ───────────
    // This is the fragile half of the extension: it reads the list's DOM, and the
    // DOM is what broke every earlier version of this idea. It deliberately knows
    // nothing about test ids or class names -- only two durable facts: a row may
    // carry `data-uri`, and a track is always reachable through an `a[href]` that
    // says `/track/<id>`. Everything else is geometry, taken from the pointer.
    // The right-click entry never uses any of this -- Spicetify hands it the URIs.
    const ID_RE = /\/track\/([A-Za-z0-9]{22})/;



    // The element under the pointer, then its ancestors: rows are the containers
    // that carry the URI, and the pointer normally lands on a <span> inside them.

    // Selection: Ctrl/Shift marks rows `aria-selected`. Read only inside the row,
    // never from its ancestors, or one row would report the whole list.

    // The bare `:hover` selector only matches elements that carry the attribute
    // themselves, which is exactly why the first attempt failed on the queue page:
    // the pointer sits on a child, and the row never matched. Hit-testing the last
    // known pointer position walks the ancestor chain instead, so any row shape works.
    let pointer = null;
    document.addEventListener(
        "pointermove",
        (event) => {
            pointer = { x: event.clientX, y: event.clientY };
        },
        true
    );



    // ── the key ─────────────────────────────────────────────────────────────


    let rawKeyHandler = null;

    // ── right-click entry ───────────────────────────────────────────────────
    // Spicetify's own context menu API, which passes the URIs straight in: no DOM,
    // no assumptions about class names.
    let contextItem = null;

    // ── settings, in the profile menu ───────────────────────────────────────


    // ── the button ──────────────────────────────────────────────────────────
    // The top bar is the one surface this extension can put a control on without
    // guessing at a list's markup: it adds whatever the pointer or the selection
    // points at, which is the same target the key uses.
    const PLUS_ICON =
        '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">' +
        '<path d="M8 1.5a1 1 0 0 1 1 1V7h4.5a1 1 0 1 1 0 2H9v4.5a1 1 0 1 1-2 0V9H2.5a1 1 0 1 1 0-2H7V2.5a1 1 0 0 1 1-1z"/>' +
        "</svg>";

    let topbarButton = null;

    let settingsItem = null;
    // ── inspecting a row ───────────────────────────────────────────────────
    // The button is placed from what the DOM says, and the DOM is not the same in every
    // view. When it does not appear somewhere, this is what says why: hover the row, open
    // the profile menu, read what is actually there.
    let lastPointer = { x: 0, y: 0 };




    // ── the button on the row ──────────────────────────────────────────────
    // Taken from the original QuickQueue (OhItsTom), because it solved the two problems
    // that matter and this is not the place to invent a third answer:
    //
    //   * the row's URI is not in the DOM -- no data-uri, no href -- so it is read from the
    //     React fiber attached to the row;
    //   * the row is a grid of cells, and the button belongs in the actions cell, before the
    //     like button, reusing that button's own classes so it looks native.
    //
    // A MutationObserver keeps rows up to date: they are virtualised, recycled for other
    // tracks, and filled in after insertion, so a row is re-checked on every change and the
    // work is batched to one pass per frame.
    const WRAPPER_CLASS = "dynamic-notch-queue-control";
    const ICON_ADD =
        '<path d="M16 15H2v-1.5h14V15zm0-4.5H2V9h14v1.5zm-8.034-6A5.484 5.484 0 0 1 7.187 6H13.5a2.5 2.5 0 0 0 0-5H7.966c.159.474.255.978.278 1.5H13.5a1 1 0 1 1 0 2H7.966zM2 2V0h1.5v2h2v1.5h-2v2H2v-2H0V2h2z"></path>';
    const ICON_QUEUED =
        '<path d="M5.25 3v-.917C5.25.933 6.183 0 7.333 0h1.334c1.15 0 2.083.933 2.083 2.083V3h4.75v1.5h-.972l-1.257 9.544A2.25 2.25 0 0 1 11.041 16H4.96a2.25 2.25 0 0 1-2.23-1.956L1.472 4.5H.5V3h4.75zm1.5-.917V3h2.5v-.917a.583.583 0 0 0-.583-.583H7.333a.583.583 0 0 0-.583.583zM2.986 4.5l1.23 9.348a.75.75 0 0 0 .744.652h6.08a.75.75 0 0 0 .744-.652L13.015 4.5H2.985z"></path>';

    const isTrackUri = (uri) =>
        typeof uri === "string" && /^spotify:(track|episode|local):/.test(uri);
    // Things that are not a track but have one under them: queueing them means resolving
    // their contents first.
    const isCollectionUri = (uri) =>
        typeof uri === "string" &&
        (/^spotify:(playlist|album):/.test(uri) || /^spotify:user:[^:]+:collection$/.test(uri));
    const isQueueableUri = (uri) => isTrackUri(uri) || isCollectionUri(uri);

    function uriFromProps(props) {
        if (!props || typeof props !== "object") return null;
        const candidates = [props.uri, props.item?.uri, props.track?.uri, props.value?.item?.uri, props.value?.uri];
        return candidates.find(isQueueableUri) || null;
    }

    // Any spotify: uri, whatever its type. A row for a playlist, an artist or an album is
    // not a track row, and walking further up its fibre would hand back the first track of
    // whatever list contains it -- which is how buttons ended up on rows that are not tracks.
    function foreignUriFromProps(props) {
        if (!props || typeof props !== "object") return null;
        const candidates = [props.uri, props.item?.uri, props.track?.uri];
        return candidates.find((u) => typeof u === "string" && u.startsWith("spotify:")) || null;
    }

    function findUriDeep(obj, seen) {
        if (!obj || typeof obj !== "object" || seen.has(obj)) return null;
        seen.add(obj);
        const direct = uriFromProps(obj);
        if (direct) return direct;
        const children = obj.children || obj.props?.children;
        if (children) {
            for (const child of Array.isArray(children) ? children : [children]) {
                const found = findUriDeep(child?.props || child, seen);
                if (found) return found;
            }
        }
        if (obj.props && obj.props !== obj) return findUriDeep(obj.props, seen);
        return null;
    }

    // Row class names are hashed and change between releases, so the URI comes from the
    // fibre React keeps on the element rather than from any attribute.
    function rowUriOf(row) {
        const elements = [row, row.firstElementChild, row.firstElementChild?.firstElementChild].filter(Boolean);
        const fiberOf = (element) => {
            const key = Object.keys(element).find((k) => k.startsWith("__reactFiber$"));
            return key ? element[key] : null;
        };
        for (const element of elements) {
            let fiber = fiberOf(element);
            for (let depth = 0; fiber && depth < 12; depth++, fiber = fiber.return) {
                const props = [fiber.memoizedProps, fiber.pendingProps];
                for (const candidate of props) {
                    const uri = uriFromProps(candidate);
                    // A track belongs to a row; a playlist or an album can also be the whole
                    // page. Only trust one found close to the row, or every list on the page
                    // grows a button that queues its container.
                    if (uri && (isTrackUri(uri) || depth <= 2)) return uri;
                    // This element belongs to another kind of item: stop here rather than
                    // borrowing a track from an ancestor.
                    if (foreignUriFromProps(candidate)) return null;
                }
            }
        }
        for (const element of elements) {
            const props = fiberOf(element)?.memoizedProps;
            const uri = props && findUriDeep({ props }, new WeakSet());
            if (uri) return uri;
        }
        return null;
    }

    // What the client currently holds, from the queue the player keeps, so the button can
    // show whether the track is already there.
    function queuedUris() {
        try {
            const state = Spicetify.Platform?.PlayerAPI?._queue?._queueState;
            const list = state?.queued || [];
            return new Set(list.map((item) => item.uri));
        } catch (err) {
            return new Set();
        }
    }

    // Pulls track uris out of whatever shape an API answers with. Bounded: six levels and a
    // cap of MAX_COLLECTION tracks, so a huge playlist cannot lock the client up.
    const MAX_COLLECTION = 500;
    function collectQueueTracks(value, out, depth) {
        if (!value || typeof value !== "object" || depth > 6 || out.length >= MAX_COLLECTION) return out;
        if (typeof value.uri === "string" && isTrackUri(value.uri)) {
            out.push(value.uri);
            return out;
        }
        if (Array.isArray(value)) {
            for (const entry of value) collectQueueTracks(entry, out, depth + 1);
            return out;
        }
        for (const key of ["items", "tracks", "contents", "rows", "list", "data"]) {
            if (key in value) collectQueueTracks(value[key], out, depth + 1);
        }
        return out;
    }

    // What the row is worth as a queue entry: a playlist, an album or Liked Songs has to be
    // turned into tracks first, since addToQueue only takes tracks.
    async function tracksOf(uri) {
        const P = Spicetify.Platform || {};
        const out = [];
        const page = async (fetchPage) => {
            for (let offset = 0; offset < MAX_COLLECTION; offset += 100) {
                const chunk = await fetchPage(offset, 100);
                const items = chunk?.items || chunk?.contents?.items || chunk?.tracks?.items || [];
                if (!items.length) break;
                collectQueueTracks(items, out, 0);
                if (items.length < 100) break;
            }
        };
        try {
            if (/^spotify:user:[^:]+:collection$/.test(uri)) {
                if (P.LibraryAPI?.getTracks) {
                    await page((offset, limit) => P.LibraryAPI.getTracks({ offset, limit, uri }));
                }
            } else if (uri.startsWith("spotify:album:")) {
                if (P.AlbumAPI?.getAlbum) collectQueueTracks(await P.AlbumAPI.getAlbum(uri), out, 0);
                // Some builds answer getAlbum without the track list on it; the tracks have a
                // call of their own, and it is only asked for when the first answer was empty.
                if (!out.length && P.AlbumAPI?.getAlbumTracks) {
                    collectQueueTracks(await P.AlbumAPI.getAlbumTracks(uri), out, 0);
                }
            } else {
                // PlaylistAPI.getContents is the call the client itself pages through
                if (P.PlaylistAPI?.getContents) {
                    await page((offset, limit) => P.PlaylistAPI.getContents(uri, { offset, limit }));
                }
                if (!out.length && P.PlaylistAPI?.getPlaylist) {
                    collectQueueTracks(await P.PlaylistAPI.getPlaylist(uri), out, 0);
                }
            }
        } catch (err) {
            log("could not read " + uri, err);
        }
        return out;
    }

    // Liked Songs is a collection, and what "met mes likés" asks for is playback, not a
    // queue. The client can start a collection as a context, which is better than queuing the
    // tracks: next and previous then walk the collection instead of a copy of it.
    function collectionUri() {
        const candidates = [
            Spicetify.Platform?.Session?.username,
            Spicetify.Platform?.Session?.user?.username,
            Spicetify.Platform?.UserAPI?._user?.username,
            Spicetify.Platform?.UserAPI?._user?.data?.username,
        ];
        const name = candidates.find((value) => typeof value === "string" && value.length > 0);
        return name ? `spotify:user:${name}:collection` : "";
    }

    async function playLiked() {
        const uri = collectionUri();
        if (uri && typeof Spicetify.Player?.playUri === "function") {
            try {
                await Spicetify.Player.playUri(uri);
                return { ok: true, message: "playing liked songs, as a collection" };
            } catch (err) {
                log("the collection is not playable as a context", err);
            }
        }
        // Fallback: put them in the queue and skip onto the first one -- the same wait as
        // `qs`, so the skip happens once the queue really holds them.
        const tracks = await tracksOf("spotify:user:me:collection");
        if (!tracks.length) return { ok: false, message: "the liked songs came back empty" };
        await addToQueue(tracks);
        const deadline = Date.now() + 1500;
        while (Date.now() < deadline) {
            if ((await queueHeadUri()) === tracks[0]) break;
            await sleep(50);
        }
        await skipToNext();
        return { ok: true, message: `playing ${tracks.length} liked tracks from the queue` };
    }

    async function queueUri(uri) {
        if (isTrackUri(uri)) return addToQueue([uri]);
        const tracks = await tracksOf(uri);
        if (!tracks.length) {
            log("nothing to queue in " + uri);
            return 0;
        }
        // addToQueue already announces the count
        return addToQueue(tracks);
    }

    async function addNext(uri) {
        try {
            const queue = await Spicetify.Platform.PlayerAPI.getQueue();
            const first = queue && queue.queued && queue.queued[0];
            if (!first) return addToQueue([uri]);
            await Spicetify.Platform.PlayerAPI.insertIntoQueue([{ uri }], {
                before: { uri: first.uri, uid: first.uid },
            });
            log("queued next");
            return 1;
        } catch (err) {
            log("play next failed, falling back to the end of the queue", err);
            return addToQueue([uri]);
        }
    }

    function paintButton(button, queued) {
        button.setAttribute("aria-checked", String(queued));
        button.title = queued ? "Remove from queue" : "Add to queue (shift-click: play next)";
        const svg = button.querySelector("svg");
        if (!svg) return;
        svg.setAttribute("class", queued ? "Svg-img-icon-small-textBrightAccent" : "Svg-img-icon-small");
        svg.style.fill = queued ? "var(--text-bright-accent)" : "var(--text-subdued)";
        svg.innerHTML = queued ? ICON_QUEUED : ICON_ADD;
    }

    function sync(button) {
        const wrapper = button.parentElement;
        const queued = queuedUris().has(wrapper.dataset.uri);
        paintButton(button, queued);
        wrapper.dataset.queued = String(queued);
    }

    function buildButton(likesClassList, uri, queued) {
        const wrapper = document.createElement("div");
        wrapper.className = WRAPPER_CLASS;
        wrapper.style.display = "contents";
        const button = document.createElement("button");
        button.className = likesClassList ? `${likesClassList} ` : "";
        button.style.marginRight = "12px";
        button.style.background = "transparent";
        button.style.border = "0";
        button.style.cursor = "pointer";
        button.style.padding = "0";
        button.innerHTML =
            '<span style="display:flex"><svg role="img" height="16" width="16" viewBox="0 0 16 16" ' +
            'class="Svg-img-icon-small"></svg></span>';
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", async (event) => {
            event.preventDefault();
            event.stopPropagation();
            const queued = queuedUris().has(uri);
            if (!queued && event.shiftKey) {
                await addNext(uri);
            } else if (queued) {
                try {
                    await Spicetify.Platform.PlayerAPI.removeFromQueue([{ uri }]);
                    log("removed from queue");
                } catch (err) {
                    log("removeFromQueue failed", err);
                }
            } else {
                await queueUri(uri);
            }
            sync(button);
        });
        button.addEventListener("contextmenu", async (event) => {
            // Right-click: put it next, which is the gesture the original offered.
            event.preventDefault();
            event.stopPropagation();
            if (!queuedUris().has(uri)) await addNext(uri);
            sync(button);
        });
        wrapper.appendChild(button);
        const alreadyQueued = (queued || queuedUris()).has(uri);
        paintButton(button, alreadyQueued);
        wrapper.dataset.queued = String(alreadyQueued);
        return { wrapper, button };
    }

    // Idempotent: safe to run for the same row any number of times.
    // Counters, so a flicker can be named instead of guessed at: `__quickQueue.stats()`.
    const stats = { passes: 0, built: 0, moved: 0, repainted: 0, throttled: 0 };

    // The anchor is remembered per row. Picking it again on every pass is what made the queue
    // panel flicker: there the trailing button comes and goes, so `buttons[last]` was a
    // different element each time and the wrapper was moved back and forth with it -- without
    // anyone hovering anything.
    const anchors = new WeakMap();

    // A row cannot be written to more than a few times in a window. Nothing legitimate needs
    // more, and it makes a loop impossible instead of merely unlikely.
    const WRITE_BUDGET = 6;
    const WRITE_WINDOW_MS = 2000;
    const writes = new WeakMap();

    function allowedToWrite(row) {
        const now = Date.now();
        const entry = writes.get(row);
        if (!entry || now - entry.since > WRITE_WINDOW_MS) {
            writes.set(row, { count: 0, since: now });
            return true;
        }
        return entry.count < WRITE_BUDGET;
    }

    function noteWrite(row) {
        const entry = writes.get(row);
        if (entry) entry.count += 1;
        else writes.set(row, { count: 1, since: Date.now() });
    }

    // The trailing cell of a row, seen from the outside: the tick that says "in your library",
    // the queue button, then the "more" menu. The queue button belongs on the LEFT of the tick.
    // Put on its right it still lands inside that cell, but the cell then has to absorb its
    // width on the side the duration column is aligned to, and the time of the hovered row
    // stops lining up with the times below it -- which is exactly what happened.
    const MORE_LABEL_RE =
        /(^|\s)(more|options|more options|plus d'options|más opciones|weitere optionen)(\s|$)/i;
    const LIKE_LABEL_RE = /(like|liked|save|saved|aimer|enregistr|enregistré|guardar)/i;

    function labelOf(button) {
        const aria = (button.getAttribute && button.getAttribute("aria-label")) || "";
        return `${aria} ${button.title || ""}`.trim();
    }

    const isMoreButton = (button) => MORE_LABEL_RE.test(labelOf(button));

    // A duration is not the tick, and inserting before one would push the button into the
    // column before this one, which is the column whose alignment this whole function exists
    // to protect.
    const looksLikeTime = (node) => /^\s*\d+:\d{2}\s*$/.test(node.textContent || "");

    // What the queue button is inserted before, and therefore what decides which side of the
    // tick it appears on. The same row is a different DOM in a playlist, in a search result
    // and in the queue panel, so nothing here trusts a class name or a cell.
    function findQueueAnchor(row) {
        // Our own button lives in the row too. Left in the list it is picked as the anchor,
        // and then the wrapper is inserted into itself: it leaves the row and is rebuilt on
        // the next pass -- a flicker of our own making.
        const buttons = [...row.querySelectorAll("button")].filter(
            (b) => !b.closest(`.${WRAPPER_CLASS}`)
        );
        // The rightmost candidate wins: a row in select mode also carries a checkbox on the
        // far left, and that is not the tick the button belongs next to.
        const ticks = buttons.filter((b) => b.hasAttribute("aria-checked") && !isMoreButton(b));
        if (ticks.length) return ticks[ticks.length - 1];
        const named = buttons.filter((b) => LIKE_LABEL_RE.test(labelOf(b)));
        if (named.length) return named[named.length - 1];

        // Nothing in the row names itself. The last button of a track row is the "more"
        // menu, and the tick, when the view has one, is its neighbour in the same cell: that
        // neighbour is the anchor, so the queue button sits on the left of the tick instead
        // of on its right.
        //
        // Whether that last button calls itself "more" is no longer asked. Spotify renames it
        // between views, and asking was what put the button on the left in some rows and on
        // the right in others: the rows where the label did not match fell through to the
        // last button itself, which is the right-hand side of the tick.
        const last = buttons[buttons.length - 1];
        if (!last) return null;
        const cell = last.parentElement;
        if (!cell) return last;
        const neighbour = last.previousElementSibling;
        if (neighbour && neighbour.parentElement === cell && !looksLikeTime(neighbour)) {
            return neighbour;
        }
        // Nothing to sit before. The left edge of the cell is still the left of the tick --
        // and unlike the tick itself it does not come and go with hover, so the button does
        // not move when the pointer leaves.
        return cell.firstElementChild || last;
    }

    // `queued` is the set of uris already in the queue, built once per frame by the caller.
    // Rebuilding it here meant one Set over the whole queue *per row*: on a 500-track queue and
    // 200 rows that is 100,000 uri copies per frame, for an answer that cannot change inside a
    // frame. Called without it (the console handle does) it builds its own, as before.
    function processRow(row, queued) {
        stats.passes += 1;
        // The anchor has to exist in every view and stay put while hover comes and goes, so
        // it is remembered per row and only looked for again when it is really gone.
        let likeButton = anchors.get(row);
        if (!likeButton || !likeButton.isConnected || !row.contains(likeButton)) {
            likeButton = findQueueAnchor(row);
            if (likeButton) anchors.set(row, likeButton);
        }
        if (!likeButton || !likeButton.parentElement) return null;
        const anchorCell = likeButton.parentElement;
        // Same reason, one step later: an anchor inside a wrapper is not an anchor.
        if (anchorCell.closest?.(`.${WRAPPER_CLASS}`)) return null;
        const uri = rowUriOf(row);
        if (!uri) return null;

        // Virtualisation recycles rows: a wrapper holding another uri is rebuilt, a wrapper
        // holding the right one is only moved, never rebuilt -- rebuilding is a visible
        // flash, and moving it is enough even when the anchor ends up in another cell.
        let wrapper = row.querySelector(`.${WRAPPER_CLASS}`);
        if (wrapper && wrapper.dataset.uri !== uri) {
            wrapper.remove();
            wrapper = null;
        }
        if (!wrapper) {
            if (!allowedToWrite(row)) {
                stats.throttled += 1;
                return null;
            }
            const built = buildButton(likeButton.classList.value, uri, queued);
            built.wrapper.dataset.uri = uri;
            anchorCell.insertBefore(built.wrapper, likeButton);
            wrapper = built.wrapper;
            noteWrite(row);
            stats.built += 1;
        } else if (wrapper.parentElement !== anchorCell || wrapper.nextElementSibling !== likeButton) {
            if (!allowedToWrite(row)) {
                stats.throttled += 1;
                return wrapper;
            }
            anchorCell.insertBefore(wrapper, likeButton);
            noteWrite(row);
            stats.moved += 1;
        }
        const isQueued = (queued || queuedUris()).has(uri);
        // Only touch the button when its state actually changed, so repeated mutations do not
        // repaint it.
        if (wrapper.dataset.queued !== String(isQueued)) {
            paintButton(wrapper.firstElementChild, isQueued);
            wrapper.dataset.queued = String(queued);
            stats.repainted += 1;
        }
        return wrapper;
    }

    // Search results are not tracklists: they have no column header and no `role="row"`.
    // Everything that could hold one item is a candidate, and the anchor is found inside it.
    const ROW_SELECTOR =
        '[role="row"], [data-testid="tracklist-row"], [role="option"], [data-testid="search-track-row"]';

    function candidateRows() {
        return [...document.querySelectorAll(ROW_SELECTOR)].filter(
            // a candidate nested in another candidate is a cell, not a row
            (row) => !row.parentElement?.closest(ROW_SELECTOR)
        );
    }

    // Rows to process, and nodes to look at, both settled once per frame. The observer used
    // to do its work inside its own callback: for every node Spotify added, a closest() and,
    // when the node was not inside a row, a querySelectorAll over its whole subtree. A list
    // render adds thousands of nodes in one go, so that was thousands of tree walks in the
    // middle of the client's own rendering -- the extension's biggest cost by far, and it is
    // work whose answer is the same whether it is asked now or one frame later.
    const pendingRows = new Set();
    const pendingNodes = new Set();
    const PENDING_NODE_CAP = 400;
    let scanAll = false;
    let flushScheduled = false;

    function scheduleFlush() {
        if (flushScheduled) return;
        flushScheduled = true;
        requestAnimationFrame(flushRows);
    }

    function scheduleRow(row) {
        pendingRows.add(row);
        scheduleFlush();
    }

    // Collected, not inspected: the observer callback now does nothing but add to a Set.
    function scheduleNode(node) {
        if (pendingNodes.size >= PENDING_NODE_CAP) {
            scanAll = true;   // too many to walk one by one: one query for what is on screen
            return;
        }
        pendingNodes.add(node);
        scheduleFlush();
    }

    function flushRows() {
        flushScheduled = false;
        const nodes = [...pendingNodes];
        pendingNodes.clear();
        const all = scanAll;
        scanAll = false;
        if (all) candidateRows().forEach((row) => pendingRows.add(row));
        for (const node of nodes) {
            if (!node || !node.isConnected) continue;
            // Inserting or repainting our own button is not a reason to look at the row again:
            // feeding ourselves is how a loop starts.
            if (node.closest?.(`.${WRAPPER_CLASS}`) || node.classList?.contains(WRAPPER_CLASS)) {
                continue;
            }
            const parentRow = node.closest?.(ROW_SELECTOR);
            if (parentRow) pendingRows.add(parentRow);
            else node.querySelectorAll?.(ROW_SELECTOR).forEach((row) => pendingRows.add(row));
        }
        const rows = [...pendingRows];
        pendingRows.clear();
        if (!rows.length) return;
        const queued = queuedUris();   // one look at the queue for the whole frame
        for (const row of rows) if (row.isConnected) processRow(row, queued);
    }

    let rowObserver = null;
    function startRowButtons() {
        if (rowObserver) return;
        rowObserver = new MutationObserver((mutations) => {
            // Nothing is inspected here, only collected: no closest(), no querySelectorAll(),
            // no array built per mutation. flushRows() asks the questions, once a frame.
            for (const mutation of mutations) {
                if (mutation.target && mutation.target.nodeType === 1) scheduleNode(mutation.target);
                const added = mutation.addedNodes;
                for (let i = 0; i < added.length; i += 1) {
                    const node = added[i];
                    if (node && node.nodeType === 1) scheduleNode(node);
                }
            }
        });
        rowObserver.observe(document, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["aria-rowindex"],
        });
        candidateRows().forEach(scheduleRow);
        log("row buttons observing");
    }

    // ── the bridge to the mod ───────────────────────────────────────────────
    // An extension cannot listen on a socket, so the mod does: these calls go to
    // 127.0.0.1 and never leave the machine. Which port is a small discovery -- the mod
    // takes the first free one out of four -- and after that it is a plain poll for a
    // command, execute, answer.
    const BRIDGE_PORTS = [8842, 8843, 8844, 8845];
    const POLL_MS = 800;
    let bridgePort = null;
    let pollTimer = null;
    // A mod that answers `/ping` with `hold: true` will keep a `/next` request open until it has
    // a command for it. That is the whole of 3.8: a command is handed over in a few milliseconds
    // instead of waiting out a poll interval, and an idle bridge costs one request every ten
    // seconds instead of 1,250 an hour. On an older mod nothing changes -- the 800 ms poll runs
    // exactly as before.
    let holdSupported = false;

    const bridgeUrl = (path) => `http://127.0.0.1:${bridgePort}${path}`;

    async function discoverBridge() {
        for (const port of BRIDGE_PORTS) {
            try {
                const res = await fetch(`http://127.0.0.1:${port}/ping`, { cache: "no-store" });
                if (!res.ok) continue;
                const info = await res.json();
                if (info && info.app === "dynamic-notch") {
                    holdSupported = info.hold === true;
                    log("bridge found on port", port, "mod", info.version,
                        holdSupported ? "held /next" : "polling /next");
                    bridgePort = port;
                    return true;
                }
            } catch (err) {
                // nothing listening there: that is the normal answer for a closed port
            }
        }
        return false;
    }

    // Anything that looks like a track URI is used as is. Anything else has to be found,
    // and "found" is not "the first URI in the response": the reply carries a dozen tracks
    // in an order that is Spotify's business, so the names are compared and one is picked.
    const normalizeText = (value) =>
        String(value || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9 ]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();

    function artistNameOf(node) {
        if (!node || typeof node !== "object") return "";
        if (typeof node.subtitle === "string" && node.subtitle.trim()) return node.subtitle.trim();
        const list = node.artists || node.artistWithArtists || node.owner;
        if (Array.isArray(list)) {
            const names = list.map((a) => (a && (a.name || a.profile?.name)) || "").filter(Boolean);
            if (names.length) return names.join(", ");
        }
        if (list && typeof list === "object" && list.name) return list.name;
        if (typeof node.artist === "string") return node.artist;
        return "";
    }

    // ── what the user actually listens to ───────────────────────────────────
    // "starlight" is two different songs, and the scorer above has no way to choose between
    // them: an exact name match on both candidates is a tie, and a tie was broken by
    // whichever the API happened to list first. That is how the Superman Lovers beat Muse.
    //
    // What breaks it is the user's own library. A track they liked, or an artist that keeps
    // coming back in their liked songs, is almost always the one they meant. The index is
    // built once in the background, hourly, from Liked Songs -- title and artist, nothing
    // else -- and it never leaves the client: no request of our own, the paging goes
    // through the session the player already has.
    const TASTE_TTL_MS = 60 * 60 * 1000;
    const TASTE_PAGES = 10;              // the ten newest pages of 100, which is plenty
    const TASTE_PAGE_SIZE = 100;
    let taste = emptyTaste();

    function emptyTaste() {
        return {
            pairs: new Set(),            // "title|artist" of a liked track
            titles: new Set(),           // titles liked, whatever the artist
            artists: new Map(),          // artist -> how many liked tracks carry it
            size: 0,
            built: 0,
            source: "",
        };
    }

    function tasteRemember(index, entries) {
        for (const entry of entries) {
            const name = normalizeText(entry.name);
            if (!name) continue;
            index.titles.add(name);
            const artist = normalizeText(entry.artist);
            if (artist) {
                index.pairs.add(`${name}|${artist}`);
                for (const part of artist.split(",").map((piece) => piece.trim()).filter(Boolean)) {
                    index.artists.set(part, (index.artists.get(part) || 0) + 1);
                }
            }
            index.size += 1;
        }
    }

    // Two ways in, because the liked collection is not exposed the same way in every build:
    // LibraryAPI.getTracks is the client's own paging, /me/tracks through CosmosAsync is the
    // same thing over the session token. Both stay silent when they fail -- an empty index
    // only means the old behaviour, never a message on screen.
    async function likedPage(offset) {
        const P = Spicetify.Platform || {};
        try {
            if (P.LibraryAPI?.getTracks) {
                const chunk = await P.LibraryAPI.getTracks({
                    offset,
                    limit: TASTE_PAGE_SIZE,
                    uri: collectionUri(),
                });
                const items = chunk?.items || chunk?.contents?.items || chunk?.tracks?.items || [];
                if (items.length) return items;
            }
        } catch (err) {
            log("liked songs unreadable through LibraryAPI", err);
        }
        try {
            const chunk = await Spicetify.CosmosAsync?.get?.(
                `https://api.spotify.com/v1/me/tracks?limit=${TASTE_PAGE_SIZE}&offset=${offset}`
            );
            const items = chunk?.items || [];
            if (items.length) return items;
        } catch (err) {
            log("liked songs unreadable through /me/tracks", err);
        }
        return [];
    }

    async function buildTaste() {
        if (taste.built && Date.now() - taste.built < TASTE_TTL_MS) return taste;
        const started = Date.now();
        const index = emptyTaste();
        let read = 0;
        for (let page = 0; page < TASTE_PAGES; page += 1) {
            const items = await likedPage(page * TASTE_PAGE_SIZE);
            if (!items.length) break;
            // collectTracks already knows how to name a track whatever shape the page has.
            tasteRemember(index, collectTracks(items, 0, []));
            read += items.length;
            if (items.length < TASTE_PAGE_SIZE) break;
            // A beat between pages. Ten of them back to back happened to land eight seconds
            // after the client started, and again every hour: the same tracks, spread out,
            // look like nothing on screen.
            if (page + 1 < TASTE_PAGES) {
                await new Promise((resolve) => setTimeout(resolve, 120));
            }
        }
        // A failed read leaves the previous index alone rather than emptying it.
        if (index.size) taste = index;
        taste.built = Date.now();
        taste.source = index.size ? "liked songs" : taste.source || "unavailable";
        log(`taste: ${taste.size} liked track(s), ${taste.artists.size} artist(s), ${Date.now() - started} ms`);
        return taste;
    }

    // How much a candidate looks like something the user already chose once. Zero is the
    // normal answer and changes nothing.
    function affinityOf(track) {
        if (!taste.size || !track) return 0;
        const name = normalizeText(track.name);
        if (!name) return 0;
        const artist = normalizeText(track.artist);
        if (artist && taste.pairs.has(`${name}|${artist}`)) return 240;   // that very track
        let best = 0;
        for (const part of artist.split(",").map((piece) => piece.trim()).filter(Boolean)) {
            const count = taste.artists.get(part) || 0;
            if (count) best = Math.max(best, Math.min(80, 24 + count * 4));  // that artist, again and again
        }
        if (best) return best;
        if (taste.titles.has(name)) return 40;   // liked, under another spelling of the artist
        return 0;
    }

    // The index is worth having before the first command, not inside the first command:
    // building it during a search would add a second to every "qs". Eight seconds after the
    // client is up is early enough to be invisible, late enough not to fight the boot.
    function startTaste() {
        const refresh = () => {
            buildTaste().catch((err) => log("taste build failed", err));
        };
        setTimeout(refresh, 8000);
        setInterval(refresh, TASTE_TTL_MS);
    }

    // Walk anything -- GraphQL, REST, an object a build invents later -- and keep every
    // track it can name, rather than the first string that looks like a URI.
    function collectTracks(value, depth, out) {
        if (depth > 10 || value == null || out.length > 200) return out;
        if (Array.isArray(value)) {
            for (const item of value) collectTracks(item, depth + 1, out);
            return out;
        }
        if (typeof value !== "object") return out;
        const uri = value.uri || value.trackUri;
        if (typeof uri === "string" && uri.startsWith("spotify:track:")) {
            out.push({ uri, name: value.name || value.title || "", artist: artistNameOf(value) });
        }
        for (const key of Object.keys(value)) {
            const child = value[key];
            if (child && typeof child === "object") collectTracks(child, depth + 1, out);
        }
        return out;
    }

    // What the score is worth on the names alone: what was asked, against what the
    // candidate is called. Shared by tracks and albums -- an album is asked for by title and
    // artist exactly like a track, and only the library tie-break further down is
    // track-specific. Splitting it here is what makes the album search score the same way
    // instead of carrying a look-alike copy of this arithmetic.
    function scoreNameAndArtist(rawName, rawArtist, query) {
        const wanted = normalizeText(query);
        const name = normalizeText(rawName);
        const artist = normalizeText(rawArtist);
        let score = 0;
        if (name && name === wanted) score += 100;
        else if (name && wanted.includes(name)) score += 55;
        else if (name && name.includes(wanted)) score += 80;
        const wantedTokens = wanted.split(" ").filter(Boolean);
        const nameTokens = new Set(name.split(" ").filter(Boolean));
        for (const token of wantedTokens) if (nameTokens.has(token)) score += 12;
        // Naming the artist is the strongest thing the user can say, and it has to outrank
        // the library: "starlight muse" is Muse even if half their liked songs happen to be
        // someone else's Starlight.
        if (artist) {
            const artistWords = new Set(artist.split(" ").filter(Boolean));
            let named = false;
            for (const token of wantedTokens) {
                if (!artistWords.has(token)) continue;
                score += 18;
                if (token.length > 2) named = true;
            }
            // Whole words, not substrings: "muse" must not match "museum". And naming the
            // artist has to outrank the library, or "starlight muse" would come back as
            // whoever the user happened to like more.
            if (named) score += 240;
        }
        return score;
    }

    function scoreTrack(track, query) {
        const score = scoreNameAndArtist(track.name, track.artist, query);
        // The library only breaks ties or lifts a real name match; it never rescues a
        // candidate that has nothing to do with what was asked.
        return score >= MIN_SCORE ? score + affinityOf(track) : score;
    }

    // A candidate with nothing in common with the request is not an answer, it is a
    // different song: Spotify always returns something, and queueing it because it happens
    // to be first is how "instant crush" ends up adding something nobody asked for.
    const MIN_SCORE = 12;   // one shared word is the floor

    // A search for an invented title always answers something, and the answer is usually
    // several different songs with the same name: "touch" is Daft Punk, KATSEYE and three
    // more. Picking the top of that list is a guess dressed as a result, so the ties come back
    // with it and the caller decides -- queue it, or stop and ask.
    function pickTrack(value, query) {
        const tracks = collectTracks(value, 0, []);
        if (!tracks.length) return { track: null, rivals: [] };
        let best = tracks[0];
        let bestScore = scoreTrack(best, query);
        for (const track of tracks.slice(1)) {
            const score = scoreTrack(track, query);
            if (score > bestScore) {
                best = track;
                bestScore = score;
            }
        }
        if (bestScore < MIN_SCORE) {
            log("search rejected", tracks.length, "candidate(s): nothing close to", JSON.stringify(query));
            return { track: null, rivals: [] };
        }
        const seen = new Set();
        const unique = tracks.filter((t) => (seen.has(t.uri) ? false : (seen.add(t.uri), true)));
        const affinity = affinityOf(best);
        const why = !affinity ? "name match"
            : affinity >= 240 ? "in liked songs"
            : "liked artist";
        log("search picked", best.name || "(no name)", "-", best.artist || "(no artist)",
            "of", unique.length, "candidate(s),", why);
        // A rival is a different artist on the same score. Two releases of one recording, or
        // the same artist twice, are not a question: they lead to the same song.
        const bestArtist = normalizeText(best.artist);
        const rivals = [];
        for (const track of unique) {
            if (track.uri === best.uri) continue;
            if (normalizeText(track.artist) === bestArtist) continue;
            if (scoreTrack(track, query) !== bestScore) continue;
            if (rivals.some((r) => normalizeText(r.artist) === normalizeText(track.artist))) continue;
            rivals.push(track);
            if (rivals.length >= 3) break;
        }
        if (rivals.length) {
            log("search ambiguous:", [best, ...rivals].map((t) => `${t.name} - ${t.artist}`).join(" / "));
        }
        return { track: best, rivals };
    }

    async function searchTrack(query) {
        // The one that matters is CosmosAsync: it sends the request with the session the
        // client already has, so api.spotify.com answers without any app registration,
        // client id or secret. The other two are guesses at a surface that is not the same
        // in every build -- v3 ships an empty Definitions object, for instance -- so they
        // are tried after it and their failure is only logged.
        const encoded = encodeURIComponent(query);
        const searchUri = Spicetify.URI?.fromString
            ? Spicetify.URI.fromString(`spotify:search:${query}`)
            : `spotify:search:${query}`;
        const attempts = [
            async () =>
                Spicetify.CosmosAsync?.get?.(
                    `https://api.spotify.com/v1/search?q=${encoded}&type=track&limit=10`
                ),
            async () =>
                Spicetify.Platform?.SearchAPI?.requestSearch?.({ uri: searchUri, query, limit: 10 }),
            async () => Spicetify.Platform?.SearchAPI?.requestSearch?.({ query, limit: 10 }),
        ];
        // Any GraphQL definition whose name mentions search, whatever this build calls it.
        const definitions = Spicetify.GraphQL?.Definitions;
        if (definitions && typeof definitions === "object") {
            for (const [name, definition] of Object.entries(definitions)) {
                if (!/search/i.test(name) || !definition) continue;
                attempts.push(async () =>
                    Spicetify.GraphQL.Request(definition, {
                        query,
                        offset: 0,
                        limit: 10,
                        numberOfTopResults: 10,
                        includeAudiobooks: false,
                    })
                );
            }
        }
        for (const [index, attempt] of attempts.entries()) {
            try {
                const result = await attempt();
                const picked = pickTrack(result, query);
                if (picked.track) {
                    log("search answered through strategy", index);
                    return picked;
                }
            } catch (err) {
                log("search strategy", index, "failed", err && err.message ? err.message : err);
            }
        }
        return { track: null, rivals: [] };
    }

    async function resolveTarget(target) {
        if (typeof target === "string" && target.startsWith("spotify:")) {
            return { track: { uri: target, name: "", artist: "" }, rivals: [] };
        }
        return searchTrack(target);
    }

    // ── albums ──────────────────────────────────────────────────────────────
    // "mets l'album entier" asks for a container, not a track: the queue accepts tracks
    // only, so an album has to be found by name, read for its track list, and then filled
    // in order. The search below is the track search with type=album and without the
    // library tie-break, which means nothing for a release.
    function collectAlbums(value, depth, out) {
        if (depth > 10 || value == null || out.length > 40) return out;
        if (Array.isArray(value)) {
            for (const item of value) collectAlbums(item, depth + 1, out);
            return out;
        }
        if (typeof value !== "object") return out;
        const uri = value.uri || value.albumUri;
        if (typeof uri === "string" && uri.startsWith("spotify:album:")) {
            out.push({ uri, name: value.name || value.title || "", artist: artistNameOf(value) });
        }
        for (const key of Object.keys(value)) {
            const child = value[key];
            if (child && typeof child === "object") collectAlbums(child, depth + 1, out);
        }
        return out;
    }

    function describeAlbum(album) {
        if (!album) return "";
        const name = album.name || album.uri;
        return album.artist ? `${name} - ${album.artist}` : name;
    }

    function pickAlbum(value, query) {
        const albums = collectAlbums(value, 0, []);
        if (!albums.length) return { album: null, rivals: [] };
        let best = albums[0];
        let bestScore = scoreNameAndArtist(best.name, best.artist, query);
        for (const album of albums.slice(1)) {
            const score = scoreNameAndArtist(album.name, album.artist, query);
            if (score > bestScore) {
                best = album;
                bestScore = score;
            }
        }
        if (bestScore < MIN_SCORE) {
            log("album search rejected", albums.length, "candidate(s): nothing close to",
                JSON.stringify(query));
            return { album: null, rivals: [] };
        }
        const seen = new Set();
        const unique = albums.filter((a) => (seen.has(a.uri) ? false : (seen.add(a.uri), true)));
        log("album search picked", describeAlbum(best), "of", unique.length, "candidate(s)");
        // Same rule as tracks: a different artist on the identical score is a question, not a
        // result -- two albums called "Greatest Hits" are two albums.
        const bestArtist = normalizeText(best.artist);
        const rivals = [];
        for (const album of unique) {
            if (album.uri === best.uri) continue;
            if (normalizeText(album.artist) === bestArtist) continue;
            if (scoreNameAndArtist(album.name, album.artist, query) !== bestScore) continue;
            if (rivals.some((r) => normalizeText(r.artist) === normalizeText(album.artist))) continue;
            rivals.push(album);
            if (rivals.length >= 3) break;
        }
        if (rivals.length) {
            log("album search ambiguous:", [best, ...rivals].map(describeAlbum).join(" / "));
        }
        return { album: best, rivals };
    }

    async function searchAlbum(query) {
        const encoded = encodeURIComponent(query);
        const searchUri = Spicetify.URI?.fromString
            ? Spicetify.URI.fromString(`spotify:search:${query}`)
            : `spotify:search:${query}`;
        const attempts = [
            async () =>
                Spicetify.CosmosAsync?.get?.(
                    `https://api.spotify.com/v1/search?q=${encoded}&type=album&limit=10`
                ),
            async () =>
                Spicetify.Platform?.SearchAPI?.requestSearch?.({ uri: searchUri, query, limit: 10 }),
            async () => Spicetify.Platform?.SearchAPI?.requestSearch?.({ query, limit: 10 }),
        ];
        const definitions = Spicetify.GraphQL?.Definitions;
        if (definitions && typeof definitions === "object") {
            for (const [name, definition] of Object.entries(definitions)) {
                if (!/search/i.test(name) || !definition) continue;
                attempts.push(async () =>
                    Spicetify.GraphQL.Request(definition, {
                        query,
                        offset: 0,
                        limit: 10,
                        numberOfTopResults: 10,
                        includeAudiobooks: false,
                    })
                );
            }
        }
        for (const [index, attempt] of attempts.entries()) {
            try {
                const result = await attempt();
                const picked = pickAlbum(result, query);
                if (picked.album) {
                    log("album search answered through strategy", index);
                    return picked;
                }
            } catch (err) {
                log("album search strategy", index, "failed", err && err.message ? err.message : err);
            }
        }
        return { album: null, rivals: [] };
    }

    async function resolveAlbum(target) {
        if (typeof target === "string" && target.startsWith("spotify:album:")) {
            return { album: { uri: target, name: "", artist: "" }, rivals: [] };
        }
        return searchAlbum(target);
    }

    // The user writes "q <title>" and "qs <title>" as a shorthand, and the model is told to
    // put the title alone in the tag -- but the prefix is stripped here too, so a model that
    // passes the sentence through cannot turn "q instant crush" into a search for that.
    function stripShorthand(target) {
        return String(target || "").replace(/^\s*(?:qs|q)\s+/i, "").trim();
    }

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    // The queue the client actually holds, whichever accessor this build exposes.
    async function queueHeadUri() {
        try {
            const api = Spicetify.Platform?.PlayerAPI;
            const raw = (await (api?.getQueue?.() ?? Spicetify.Platform?.QueueAPI?.getQueue?.()))
                || null;
            const list = Array.isArray(raw) ? raw
                : Array.isArray(raw?.queued) ? raw.queued      // what getQueue() really answers
                : Array.isArray(raw?.queue) ? raw.queue
                : Array.isArray(raw?.tracks) ? raw.tracks
                : [];
            const first = list[0];
            return (first && (first.uri || first.contextTrack?.uri || first.track?.uri)) || null;
        } catch (err) {
            return null;
        }
    }

    // "qs" used to sleep a quarter of a second and hope. Now it waits until the track is
    // really at the head of the queue, and skips the moment it is: usually a couple of
    // polls, and bounded so a build without a queue accessor still works.
    // Waits until the queue really holds `uri` at its head, then skips onto it. Split out of
    // queueThenSkip so an album can use it too: for "qs <album>" the head is the album's first
    // track, and the same wait is what keeps the skip from landing before the queue has it.
    async function skipWhenQueued(uri) {
        const deadline = Date.now() + 1500;
        let landed = false;
        while (Date.now() < deadline) {
            if ((await queueHeadUri()) === uri) {
                landed = true;
                break;
            }
            await sleep(50);
        }
        if (!landed) await sleep(200);   // no queue accessor on this build: one short beat
        await skipToNext();
    }

    async function queueThenSkip(uri) {
        const added = await addToQueue([uri]);
        if (!added) return false;
        await skipWhenQueued(uri);
        return true;
    }

    async function skipToNext() {
        if (typeof Spicetify.Player?.next === "function") {
            Spicetify.Player.next();
            return;
        }
        if (typeof Spicetify.Platform?.PlayerAPI?.skipNext === "function") {
            await Spicetify.Platform.PlayerAPI.skipNext();
            return;
        }
        throw new Error("this build has no way to skip");
    }

    function describeTrack(track) {
        if (!track) return "";
        const name = track.name || track.uri;
        return track.artist ? `${name} - ${track.artist}` : name;
    }

    // Queues every track of an album, in album order, and -- for "qs <album>" -- skips onto the
    // first one once the queue holds it. One function, because the album verb and the fallback
    // below it must behave the same: the user cannot tell which one answered.
    async function queueAlbumTracks(album, skip, target) {
        const tracks = await tracksOf(album.uri);
        if (!tracks.length) {
            return { ok: false, message: `nothing to queue in ${describeAlbum(album)}` };
        }
        const added = await addToQueue(tracks);
        if (!added) return { ok: false, message: "the queue refused it" };
        const count = `${added} track${added === 1 ? "" : "s"}`;
        const where = `${describeAlbum(album)} for ${JSON.stringify(target)}`;
        if (skip) {
            await skipWhenQueued(tracks[0]);
            return { ok: true, message: `queued ${count} from ${where} and skipped to it` };
        }
        return { ok: true, message: `queued ${count} from ${where}` };
    }

    async function runCommand(command) {
        let message = "";
        let ok = false;
        try {
            const wantsShorthand =
                command.verb === "queue" || command.verb === "queskip" ||
                command.verb === "queuealbum";
            const target = wantsShorthand ? stripShorthand(command.target) : command.target;
            const queueVerb = command.verb === "queue" || command.verb === "queskip";
            const albumVerb = command.verb === "queuealbum";
            let albumMode = albumVerb;
            const picked = albumVerb ? await resolveAlbum(target) : await resolveTarget(target);
            let found = picked ? (albumVerb ? picked.album : picked.track) : null;
            let rivals = picked ? picked.rivals : [];
            // "qs random access memories" is an album asked for through the track shorthand,
            // and a track search can only ever answer "nothing found" to it -- which is exactly
            // what the island reported. The album search is tried before giving up, and only
            // when the track search found nothing, so a real title is never second-guessed.
            if (!found && queueVerb) {
                const asAlbum = await resolveAlbum(target);
                if (asAlbum.album) {
                    log("no track for", JSON.stringify(target), "- trying it as an album");
                    found = asAlbum.album;
                    rivals = asAlbum.rivals;
                    albumMode = true;
                }
            }
            const track = albumMode ? null : found;   // the verbs below speak of a track
            if (!found) {
                message = `nothing found for "${target}"`;
            } else if (rivals.length && (queueVerb || albumMode)) {
                // Nothing is queued, and the answer names the candidates: the next thing the
                // user says ("touch daft punk") decides it, because naming the artist is the
                // strongest signal the scorer has.
                const names = [found, ...rivals]
                    .map(albumMode ? describeAlbum : describeTrack).join(" / ");
                message = (albumMode ? `ambiguous album: ${names}` : `ambiguous: ${names}`) +
                    " - nothing queued, name the artist";
            } else if (albumMode) {
                // The queue takes tracks, so the album is read for its list first and the
                // tracks go in album order. The count comes back from addToQueue, and the
                // answer says what was accepted rather than what was asked for.
                const queuedAlbum = await queueAlbumTracks(found, command.verb === "queskip", target);
                ok = queuedAlbum.ok;
                message = queuedAlbum.message;
            } else if (command.verb === "queue") {
                const added = await addToQueue([track.uri]);
                ok = added > 0;
                // The name goes back, not the URI: the point is to see what was actually
                // picked, since the search may have chosen something else than expected.
                message = ok
                    ? `queued ${describeTrack(track)} for ${JSON.stringify(target)}`
                    : "the queue refused it";
            } else if (command.verb === "queskip") {
                if (await queueThenSkip(track.uri)) {
                    ok = true;
                    message = `queued ${describeTrack(track)} and skipped to it for ${JSON.stringify(target)}`;
                } else {
                    message = "the queue refused it";
                }
            } else if (command.verb === "liked") {
                const played = await playLiked();
                ok = played.ok;
                message = played.message;
            } else if (command.verb === "lyrics") {
                lyricsPushedFor = "";
                await reportLyrics(true);
                ok = !!lyricsStatus && !lyricsStatus.startsWith("none");
                message = `lyrics: ${lyricsStatus}`;
            } else if (command.verb === "play") {
                await Spicetify.Player.playUri(track.uri);
                ok = true;
                message = `playing ${describeTrack(track)} for ${JSON.stringify(target)}`;
            } else {
                message = `unknown verb "${command.verb}"`;
            }
        } catch (err) {
            console.error(TAG, "command failed", command, err);
            message = String(err && err.message ? err.message : err);
        }
        try {
            await fetch(bridgeUrl("/result"), {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ id: command.id, ok, message }),
            });
        } catch (err) {
            log("could not report the result", err);
        }
        log("command", command.verb, command.target, "->", message);
    }

    // ── lyrics ─────────────────────────────────────────────────────────────
    // The mod cannot read the lyrics and cannot open a socket; the extension can do both, so
    // it hands the timed lines over on every track change. That is what lets "go to that
    // line" seek to the right second instead of guessing.
    const LYRICS_MAX = 300;
    let lyricsPushedFor = "";
    let lyricsStatus = "not asked yet";

    function trackIdOf(uri) {
        const match = /^spotify:track:([A-Za-z0-9]+)$/.exec(uri || "");
        return match ? match[1] : "";
    }

    function linesFrom(payload, synced) {
        const raw = payload?.lyrics?.lines || payload?.lines || payload?.colors?.lines || [];
        const lines = [];
        for (const line of raw) {
            const text = String(line.words ?? line.text ?? "").trim();
            if (!text) continue;
            lines.push({ t: Number(line.startTime ?? line.startTimeMs ?? 0) || 0, text });
            if (lines.length >= LYRICS_MAX) break;
        }
        if (!lines.length) return null;
        return { synced, lines };
    }

    // Everything that could answer, in order, and why each one failed: the point is that the
    // mod can say what went wrong instead of "no lyrics", which tells nobody anything.
    async function fetchLyrics(uri) {
        const id = trackIdOf(uri);
        if (!id) return { lines: null, error: "not a track" };
        const failures = [];
        const base = `https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}` +
            `?format=json&vocalRemoval=false&market=from_token`;
        const sources = [
            ["cosmos", () => Spicetify.CosmosAsync?.get(base)],
            [
                "cosmos-path",
                () => Spicetify.CosmosAsync?.get(base.replace("https://", "")),
            ],
            ["lyrics-api", () => Spicetify.Platform?.LyricsAPI?.getLyrics?.(uri)],
        ];
        for (const [label, get] of sources) {
            let payload = null;
            try {
                payload = await get();
            } catch (err) {
                failures.push(`${label} ${err?.status || err?.message || "failed"}`);
                continue;
            }
            if (!payload) {
                failures.push(`${label} unavailable`);
                continue;
            }
            // Unsynchronised lyrics are still worth holding: they cannot be sought, but they
            // can be read, and the difference matters to the mod.
            const synced = payload?.lyrics?.syncType !== "UNSYNCED";
            const out = linesFrom(payload, synced);
            if (out) return { ...out, source: label };
            failures.push(`${label} answered without lines`);
        }
        return { lines: null, error: failures.join(", ") || "no source" };
    }

    async function reportLyrics(force) {
        const uri = Spicetify.Player?.data?.item?.uri || "";
        if (bridgePort === null || !uri) return;
        if (!force && uri === lyricsPushedFor) return;
        lyricsPushedFor = uri;
        let payload = null;
        try {
            payload = await fetchLyrics(uri);
        } catch (err) {
            payload = { lines: null, error: String(err && err.message ? err.message : err) };
        }
        lyricsStatus = payload && payload.lines
            ? `${payload.lines.length} lines, ${payload.synced ? "synced" : "unsynced"}, ` +
                `from ${payload.source}`
            : `none (${payload ? payload.error : "no source"})`;
        const body = payload && payload.lines
            ? { uri, synced: payload.synced, lines: payload.lines }
            : { uri, synced: false, lines: [] };
        // Awaited on purpose. The mod asks for the lyrics, waits for the answer, then reads
        // what was pushed -- and this push and that answer are two separate requests. Left
        // unawaited, the answer could overtake the lines, and the mod then reported lyrics it
        // had just been sent as missing ("54 lines, synced" in the same sentence as "found no
        // lyrics", which is exactly what that looked like).
        try {
            await fetch(bridgeUrl("/lyrics"), {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(body),
            });
        } catch (err) {
            log("could not push the lyrics", err);
        }
        log(`lyrics for ${uri}: ${lyricsStatus}`);
    }

    // The playing track, told to the mod on every change. Nothing reads it there yet; it is
    // what a click on the title inside the island would need.
    function reportState() {
        if (bridgePort === null || !Spicetify.Player?.data?.item) return;
        const item = Spicetify.Player.data.item;
        const body = {
            uri: item.uri || "",
            name: item.name || "",
            artist: (item.artists || []).map((a) => a.name).join(", "),
            album: item.album?.name || "",
            // Strings, not numbers: the mod's JSON reader only takes quoted values, and these
            // are the only visible trace of the liked-songs index -- it has no screen of its
            // own, and an index that failed to build is why a tie gets resolved by Spotify's
            // order instead of by the user's library.
            tasteLiked: String(taste.size || 0),
            tasteArtists: String(taste.artists.size || 0),
            tasteSource: taste.source || "not built yet",
        };
        fetch(bridgeUrl("/state"), {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
        }).catch(() => {});
        reportLyrics(false);
    }

    // Returns true when a command was taken, false when the answer was "nothing yet".
    async function poll() {
        if (bridgePort === null) {
            await discoverBridge();
            if (bridgePort === null) return false;
            reportState();
        }
        try {
            const res = await fetch(bridgeUrl(holdSupported ? "/next?wait=1" : "/next"), {
                cache: "no-store",
            });
            if (res.status === 200) {
                const command = await res.json();
                if (command && command.id) {
                    runCommand(command);
                    return true;
                }
            }
            return false;
        } catch (err) {
            log("bridge went away, rediscovering", err);
            bridgePort = null;
            holdSupported = false;
            return false;
        }
    }

    function startBridge() {
        if (pollTimer) return;
        const loop = async () => {
            const startedAt = Date.now();
            const gotCommand = await poll();
            const elapsed = Date.now() - startedAt;
            // A held request that came back at once with nothing is a mod that answered without
            // holding (or a hold that broke): wait out the plain interval rather than spinning on
            // the socket. A command, or a hold that ran its ten seconds, re-arms straight away.
            const fast = elapsed < 500;
            const next = gotCommand || (holdSupported && !fast) ? 0 : POLL_MS;
            pollTimer = setTimeout(loop, next);
        };
        loop();
    }

    // ── start ───────────────────────────────────────────────────────────────
    // Every part is registered on its own. The first version waited for PlayerAPI *and*
    // Mousetrap before doing anything, so one missing optional took the right-click entry
    // and the profile entry down with it -- and reported nothing.
    let announced = false;
    function start() {
        if (!Spicetify?.Platform?.PlayerAPI) {
            if (!announced) log("waiting for PlayerAPI");
            setTimeout(start, 300);
            return;
        }
        const parts = [
            ["row buttons", startRowButtons],
            ["bridge", startBridge],
            ["taste", startTaste],
        ];
        for (const [name, fn] of parts) {
            try {
                fn();
            } catch (err) {
                console.error(TAG, name, "failed", err);
            }
        }
        if (!announced) {
            announced = true;
            try {
                Spicetify.Player?.addEventListener?.("songchange", () => reportState());
            } catch (err) {
                log("songchange hook unavailable", err);
            }
            log(`v${VERSION} ready`);
        }
    }

    // A console handle: `__quickQueue.rows()` counts the buttons, `rowUri(el)` says what a
    // given row resolves to. That tells a broken detection apart from a broken install in
    // one line.
    window.__quickQueue = {
        version: VERSION,
        add: (uris) => addToQueue(uris),
        port: () => bridgePort,
        search: (query) => searchTrack(query),
        searchAlbum: (query) => searchAlbum(query),
        poll: () => poll(),
        strip: (text) => stripShorthand(text),
        rows: () => document.querySelectorAll(`.${WRAPPER_CLASS}`).length,
        rowUri: (element) => rowUriOf(element),
        processRow: (element) => processRow(element),
        queued: () => [...queuedUris()],
        stats: () => ({ ...stats }),
        taste: () => ({
            tracks: taste.size,
            artists: taste.artists.size,
            source: taste.source,
            built: taste.built,
        }),
        rebuildTaste: () => buildTaste(),
        tracksOf: (uri) => tracksOf(uri),
        pushLyrics: (force) => reportLyrics(force !== false),
        lyricsStatus: () => lyricsStatus,
        queueUri: (uri) => queueUri(uri),
        playLiked: () => playLiked(),
        apis: () => ({
            platform: !!Spicetify?.Platform?.PlayerAPI,
            addToQueue: typeof Spicetify?.Platform?.PlayerAPI?.addToQueue === "function",
            cosmos: !!Spicetify?.CosmosAsync,
            lyricsApi: !!Spicetify?.Platform?.LyricsAPI,
        }),
    };

    // Spicetify loads extensions before the client is fully up; wait for the bus.
    if (typeof Spicetify !== "undefined" && Spicetify.Platform) start();
    else window.addEventListener("load", start);
})();
