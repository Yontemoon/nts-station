# NTS Station

A personal desktop player for [NTS Radio](https://www.nts.live). It plays both live channels, lets you browse your NTS favourites, and saves episodes to a private cloud library so they can be played on demand. It is built with Electron and works like a music-streaming app: there is a full-window view, a compact mini player, and audio keeps playing in the background from the tray.

> This is an unofficial hobby project and isn't affiliated with NTS. It's meant for personal listening.

## Features

- **Live radio:** plays NTS 1 and NTS 2, with now-playing info that refreshes every minute.
- **Favourites:** sign in with your NTS account to see the shows you follow and their latest episodes.
- **Show pages:** every episode of a show, loaded in pages with a "Load more" button.
- **Episode pages:** episode details and its tracklist. While the episode is playing, clicking a track's time jumps to it.
- **Library:** download any episode to your own S3 bucket and play it with seeking.
- **Auto-download:** subscribe to a show and the server saves each new episode as it comes out.
- **Desktop integration:**
  - mini player mode
  - system tray
  - media keys and the macOS Now Playing panel
  - keyboard shortcuts

## Architecture

```
┌────────────────────────── Electron app (frontend/) ──────────────────────────┐
│                                                                              │
│  Renderer (React)                      Main process (Node)                   │
│  ─────────────────                     ───────────────────                   │
│  TanStack Router pages        IPC      NTS auth (tokens, keychain)           │
│  Zustand stores          ◄──────────►  NTS favourites                        │
│  <audio> player                        Library server client (API key)       │
│  Tailwind + daisyUI                    Window modes, tray                    │
│       │                                        │                             │
└───────┼────────────────────────────────────────┼─────────────────────────────┘
        │ public NTS API                         │ x-api-key
        │ (live, shows, episodes)                ▼
        │                          ┌──── Library server (server/) ─────┐
        ▼                          │  Hono on Node (Railway)           │
   nts.live API  ◄─────────────────│  download queue → yt-dlp → ffmpeg │
                                   │  subscription checker (30 min)    │
        ┌──────────────────────────│                                   │
        │ presigned GET (audio)    └───────────────┬───────────────────┘
        ▼                                          │ upload / list / delete
   S3 bucket (Railway storage)  ◄──────────────────┘
```

### Frontend (`frontend/`)

The app is Electron with electron-vite, React 19, TanStack Router (file-based routes), Zustand, and Tailwind 4 with daisyUI 5.

The code is split by **what each process is allowed to know**:

- **Main process** (`src/main/`) holds every secret.
  - **NTS sign-in.** `nts/auth.ts` signs in with Firebase Auth. The refresh token is encrypted with the OS keychain (`safeStorage`) and saved to disk. The short-lived ID token is kept in memory only.
  - **Library server.** `library/server-client.ts` calls the library server. The server URL and API key come from `MAIN_VITE_*` variables, which electron-vite bakes into the main bundle only.
  - **Window and tray.** `window.ts` switches between the full and mini window modes. `tray.ts` runs the tray menu.
- **Preload** (`src/preload/`) exposes a typed `window.api`. Each call returns an `{ ok, data } | { ok: false, error }` result, so no error ever crosses IPC as an exception.
- **Renderer** (`src/renderer/src/`) is the React UI.
  - `routes/`:
    - `/` is live radio.
    - `/favourites`, `/shows/$showAlias` and `/library` sit behind the `_authed` layout, which sends signed-out users to `/signin`.
  - `stores/player.ts`:
    - It owns one `Audio` element that lives outside React. Its source is either a live channel or a saved episode.
    - Episode URLs are presigned and expire, so a failed playback fetches a new URL and retries once.
  - `stores/library.ts` tracks saved episodes, download jobs and subscriptions. It polls the server only while a download is running.
  - The renderer calls the public NTS endpoints (live schedule, shows, episodes) directly because they allow cross-origin requests.

### Server (`server/`)

The server is Hono on Node. Its job is to turn an NTS episode into a file you can play from your own bucket.

1. The client sends only a **show alias and an episode alias**. The server looks up the audio source on the NTS API itself, so it never downloads arbitrary URLs.
2. `class/downloads.ts` queues the job and runs up to two at once. It skips episodes that are already saved or already queued.
3. `lib/yt-dlp.ts` downloads the best available audio. ffmpeg then remuxes it into a **faststart `.m4a`**, with the moov atom at the front, so the browser can start playing and seek right away using range requests.
4. `lib/s3.ts` uploads the file as `<show>/<episode>.m4a`. To play it, the app asks for a presigned URL, valid for 6 hours, and streams straight from the bucket.

`class/subscriptions.ts` stores the subscribed shows in the bucket (`_meta/subscriptions.json`). Every 30 minutes it queues the newest episode of each subscribed show.

#### API

Every route except `/health` needs an `x-api-key` header.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Liveness check |
| `GET` | `/downloads` | Recent download jobs and their progress |
| `GET` | `/downloads/:id` | A single job |
| `POST` | `/downloads` | Queue `{ showAlias, episodeAlias }`; returns `202` (`200` if already saved) |
| `GET` | `/library` | Saved episodes, newest first |
| `GET` | `/library/:show/:episode/url` | Presigned stream URL and `expiresAt` |
| `DELETE` | `/library/:show/:episode` | Remove a saved episode |
| `GET` | `/shows/:show/episodes/:episode/tracklist` | The episode's tracklist from NTS (see below) |
| `GET` | `/subscriptions` | Shows set to auto-download |
| `PUT` / `DELETE` | `/subscriptions/:show` | Turn auto-download on or off for a show |

The tracklist endpoint returns `{ tracks }`. Each track has `id`, `artist`, `title`, `offset` and `duration` (in seconds, `null` if unknown), `estimated` (`true` when NTS only guessed the timing), `isrc` and `deezerTrackId`. NTS answers an unknown episode with an empty tracklist rather than a 404, so `[]` means either no tracklist or no such episode.

## Getting started

### Prerequisites

- Node and pnpm
- [`yt-dlp`](https://github.com/yt-dlp/yt-dlp) and `ffmpeg` installed on the machine that runs the server (`brew install yt-dlp ffmpeg`)
- An S3-compatible bucket (the deployed setup uses Railway storage)

### Install and run

From the repo root:

```bash
pnpm install:all  # installs server/ and frontend/
pnpm dev          # starts the server (http://localhost:3000) and the desktop app
```

To start only one side, run `pnpm dev:server` or `pnpm dev:frontend`.

Both sides need a `.env` file first. See below.

### Server

Create `server/.env` with these variables:

| Variable | Description |
| --- | --- |
| `S3_ENDPOINT` | S3 endpoint URL |
| `S3_REGION` | Region (`auto` if unset) |
| `S3_BUCKET` | Bucket name |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | Bucket credentials |
| `API_KEY` | Shared secret the app sends as `x-api-key` |
| `PORT` | Optional, defaults to `3000` |
| `YTDLP_PATH` / `FFMPEG_PATH` | Optional, if the binaries aren't on `PATH` |

### Desktop app

Create `frontend/.env` with these variables:

| Variable | Description |
| --- | --- |
| `MAIN_VITE_SERVER_URL` | Library server URL (defaults to `http://localhost:3000`) |
| `MAIN_VITE_SERVER_API_KEY` | Must match the server's `API_KEY` |

Other useful scripts (run from `frontend/`):

| Command | Description |
| --- | --- |
| `pnpm test` | Unit tests (vitest) |
| `pnpm typecheck` | Type-check the main and renderer code |
| `pnpm build:mac` / `build:win` / `build:linux` | Build a packaged app |

## Deployment notes

- The server is meant to run on Railway. The container needs `yt-dlp` and `ffmpeg`, so a Dockerfile is the simplest option. Set the same environment variables as `server/.env`.
- The download jobs list is kept in memory, so a restart clears it. Saved episodes and subscriptions are stored in S3 and are not affected.
- Point `MAIN_VITE_SERVER_URL` at the deployed server URL before building the app.

## Repository layout

```
nts-station/
├── frontend/              Electron app
│   └── src/
│       ├── main/          Main process: auth, NTS + server clients, window, tray
│       ├── preload/       Typed window.api bridge
│       └── renderer/      React UI (routes, components, stores, hooks)
├── server/                Hono library server
│   └── src/
│       ├── class/         Download queue, subscription scheduler
│       ├── lib/           S3, NTS lookups, yt-dlp/ffmpeg
│       ├── middleware/    API key check
│       └── routes/        downloads, library, shows, subscriptions
├── package.json           Root scripts: install:all, dev
└── CLAUDE.md              Coding conventions
```

## Conventions

- File names for all TS and TSX files are kebab-case.
- Use `type` rather than `interface`, except where declaration merging needs an interface.
- Comments explain *why*, not *what*.
