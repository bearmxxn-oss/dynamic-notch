# The Spicetify extension

`quick-queue.js` — the extension the mod talks to — is **not in this repository yet**. What
exists of it today is described in [`../docs/CODE-GUIDE.md`](../docs/CODE-GUIDE.md) §10 and in
the "Extension 3.4" section of the changelog, and the file is deployed by hand to
`%APPDATA%\spicetify\Extensions\`.

It is one IIFE, about 1,200 lines, no build step and no dependencies. When it lands here it
goes at this path, `extensions/quick-queue.js`, unchanged from the copy running in the client.

The extension is the row button and the bridge to the mod, and nothing else: no settings
screen, no menu, no notification. A failed action is a `console.log`, never a toast.
