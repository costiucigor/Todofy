# Todofy

A calm new tab for Chrome: three task lists (Today, Week, Month) on macOS-style frosted glass, over a photo that follows the real time of day.

<p align="center">
  <img src=".github/screenshots/day.jpg" alt="Todofy during the day" width="49%">
  <img src=".github/screenshots/night.jpg" alt="Todofy at night" width="49%">
</p>

## Features

- **Tasks for today, this week and this month.** Add with Enter, edit with a double click, tick off, drag between columns. Click a column's name to fold it.
- **Details.** Open a task with its arrow for notes, subtasks and a reminder (a Chrome notification, even with no tab open).
- **Fresh lists by themselves.** Done tasks leave Today the next day, Week on Monday and Month on the 1st. Open tasks left from last week or month are offered for Today or Week.
- **Undo.** A deleted task can be brought back for a few seconds.
- **Focus.** The timer button on a task starts a 25-minute focus session in place of the clock, with a notification when it ends.
- **Everywhere in Chrome.** Right-click selected text, a link or a page → **Add to Todofy**. The toolbar icon shows how many tasks are open today.
- **Sync and backup.** Tasks, links and settings follow your Google account through Chrome sync (can be turned off for tasks). Export and import everything as JSON in settings → Data.
- **Jelly drag and drop.** A task tears out of its slot, wobbles while you carry it, hardens as it nears the drop slot and shakes the columns it leaves and lands in.
- **Background that follows the sun.** Morning, day, sunset, dusk and night photos of the same view (Seattle, Golden Gate, Hong Kong). Periods come from real sunrise and sunset for your time zone, with no location permission, and the glass switches between light and dark with them.
- **Manual mode.** Turn off "Change with time of day" in settings (⚙︎, top left) to pick any picture and a light or dark theme.
- **Mail, search and links.** Buttons for your mail (Gmail, Outlook, Yahoo, iCloud, Proton, Yandex, Mail.ru: pick any in settings → Mail), Google search in place, and your own links with their site icons.
- **Quote of the day.** A short classic quote at the bottom, a new random one every day.
- **Private by design.** Everything stays in your browser and Chrome sync; the extension makes no network requests (site icons come from Chrome's own cache). It honours "Reduce motion".

## Install

### From the Chrome Web Store

*Coming soon.*

### From source

```bash
npm install
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick the `dist` folder.
3. Open a new tab. If Chrome asks whether to keep the change, choose **Keep it**.

### Make it your start page

Todofy replaces the **new tab page**. To see it when Chrome starts and on the Home button too:

1. `chrome://settings/onStartup` → **Open the New Tab page**.
2. `chrome://settings/appearance` → turn on **Show home button** → **New Tab page**.

## Development

```bash
npm run dev     # Vite dev server at http://localhost:5173
npm test        # unit tests (Vitest)
npm run build   # production build into dist/
```

In dev mode, add `?now=<ISO date>` to the URL to preview any moment of the day, for example `http://localhost:5173/?now=2026-12-21T13:30:00Z`. Outside the extension, data falls back to `localStorage`.

| Path | What it does |
|---|---|
| `src/tasks/` | Task model (clean-up, move offers, merging), storage with sync chunks, the shared `useTasks` state |
| `src/background.ts` | Service worker: toolbar badge, context menu, reminder and focus notifications |
| `src/time/` | Sun position (NOAA), location from the time zone, time-of-day periods |
| `src/backgrounds/catalog.ts` | Background sets, frames and photo credits |
| `src/settings/` | Settings model and migration of older saved backgrounds |
| `src/composables/useTimeOfDay.ts` | Picks the frame, the crossfade and the glass theme |
| `src/composables/useJellyDrag.ts` | Soft-body drag: tear-out, inertia, hardening, landing |
| `src/utils/homography.ts`, `softQuad.ts` | Quad warping (`matrix3d`) and corner spring physics |
| `scripts/fetch-backgrounds.mjs` | One-off download of the background photos |

## Releasing to the Chrome Web Store

Pushing a version tag builds the extension, attaches the zip to a GitHub release and submits it to the Chrome Web Store through the [Chrome Web Store API v2](https://developer.chrome.com/docs/webstore/using-api) (`.github/workflows/release.yml`):

```bash
git tag v0.3.0
git push origin v0.3.0
```

The tag becomes the extension version, so each release needs a higher one. The store reviews every submission before it goes live.

### One-time setup

1. **Developer account.** Register at the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) (one-time registration fee) and turn on 2-step verification for that Google account.
2. **First version by hand.** The API cannot create new items. Run `npm run build`, zip the contents of `dist`, upload it in the dashboard and fill in the Store listing and Privacy tabs. Note the **extension ID** and, under Account, the **publisher ID**.
3. **API access.** In [Google Cloud Console](https://console.cloud.google.com/): enable the **Chrome Web Store API**, configure the OAuth consent screen (External, add yourself as a test user) and create an OAuth client of type **Web application** with `https://developers.google.com/oauthplayground` as a redirect URI.
4. **Refresh token.** In the [OAuth Playground](https://developers.google.com/oauthplayground), open settings → **Use your own OAuth credentials**, enter the client ID and secret, authorize the scope `https://www.googleapis.com/auth/chromewebstore` with the account that owns the extension, then exchange the code for tokens.
5. **GitHub secrets.** In the repository, Settings → Secrets and variables → Actions, add:

   | Secret | Value |
   |---|---|
   | `CWS_CLIENT_ID` | OAuth client ID |
   | `CWS_CLIENT_SECRET` | OAuth client secret |
   | `CWS_REFRESH_TOKEN` | Refresh token from step 4 |
   | `CWS_PUBLISHER_ID` | Publisher ID from the dashboard |
   | `CWS_EXTENSION_ID` | Extension ID from the dashboard |

Without these secrets the workflow still creates the GitHub release and skips the store step.

## Photo credits

Backgrounds are from [Unsplash](https://unsplash.com/license):

| Set | Morning | Day | Sunset | Dusk | Night |
|---|---|---|---|---|---|
| Seattle | [Julian Falk](https://unsplash.com/photos/q762deczExA) | [Brian Zhu](https://unsplash.com/photos/-0ns9jRJPCc) | [Gantavya Bhatt](https://unsplash.com/photos/q3pHhJugHJE) | [German Rivera De La Torre](https://unsplash.com/photos/ck5S2jUSchQ) | [Wei Liang](https://unsplash.com/photos/0-_DBzrhqEg) |
| Golden Gate | [Leo_Visions](https://unsplash.com/photos/wOnafg9FIXE) | [Jeremy Goldsztejn](https://unsplash.com/photos/_AHdXGFYcTM) | [Leo_Visions](https://unsplash.com/photos/iWeF1HXcs9w) | [Leo_Visions](https://unsplash.com/photos/uap5aWtKVOw) | [ana arroyo](https://unsplash.com/photos/1b4CvZdZcns) |
| Hong Kong | [Andreas M](https://unsplash.com/photos/S0aG6E0Jmhs) | [Raphael MANSUY](https://unsplash.com/photos/1eOy_rfJ4us) | [Ryan Le](https://unsplash.com/photos/dhyxyWxkHGs) | — | [力力摄影日记](https://unsplash.com/photos/-d4bYQn5DXU) |
