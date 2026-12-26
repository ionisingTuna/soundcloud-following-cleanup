# SoundCloud Following Cleanup

![Synthetic dry run list with fictional accounts](screenshot-dry-run.png)

![Synthetic browser console dry run with fictional accounts](screenshot-console.png)

Screenshots above are synthetic illustrations with fictional data only. They are not captures of a real SoundCloud account.

A browser-console script that bulk-unfollows accounts on SoundCloud.

## Warning

- Unfollowing is permanent. SoundCloud has no undo, so run the dry run first and read the list before doing it for real.
- This automates clicks on your own account. Use at your own risk. The script waits 0.5-1s between unfollows to stay polite; don't lower that much.

## How to use

1. Go to https://soundcloud.com/you/following while logged in.
2. Scroll to the bottom of the page until your whole following list has loaded.
3. Open the browser console (F12, then the Console tab).
4. Paste the contents of `cleanup.js` and press Enter.
5. The first run is a dry run: it lists who it would unfollow and clicks nothing.
6. To actually unfollow, run `window.SFC_CONFIG = { DRY_RUN: false };` in the console, then paste the script again.

To stop a run partway through, run `window.SFC_STOP = true` in the console.

## Options

Defaults live at the top of `cleanup.js`. Override them in the console before running:

```js
window.SFC_CONFIG = {
  DRY_RUN: true,  // true = log only, click nothing
  SKIP: 100,      // keep the first 100 accounts (top of the list = most recently followed)
  SLEEP_MIN: 500, // ms to wait between unfollows
  SLEEP_MAX: 1000,
};
```

`SKIP` replaces the old `cleanup-skip-100.js`, which hardcoded skipping the first 100.

## Development

The script is written in TypeScript under `src/`. The paste-able `cleanup.js`
at the repo root is the bundled build artifact - edit `src/`, then rebuild:

```bash
npm install
npm run typecheck   # strict tsc check
npm test            # unit tests for the core logic (no browser needed)
npm run build       # regenerates cleanup.js
```

CI runs the type check, the tests, and verifies the committed `cleanup.js`
matches the source on every push and pull request.

## License

MIT - see [LICENSE](LICENSE).

## Architecture

```mermaid
flowchart TD
    A["src/cleanup.ts: read the Following page"] --> B["src/core.ts: filter badges and plan actions"]
    B --> C["Dry run: report proposed changes"]
    B -->|"Only when dry run is disabled"| E["Browser script applies the plan"]
```

## Local setup

```mermaid
flowchart TD
    A["Node.js and npm for development"] --> B["npm ci"]
    B --> C["npm run typecheck and npm test"]
    B --> D["npm run build: regenerate cleanup.js"]
    D --> E["Use the committed browser bundle as documented"]
```
