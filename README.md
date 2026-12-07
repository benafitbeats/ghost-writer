# Ghost Writer

A functional, local-first lyric-video studio built with Next.js, React and TypeScript. Dark cinematic interface, a looping home video slot, uploaded artwork, six animated looks, timed lyrics, and real 1080p MP4 rendering.

## Run

Install Node.js 20.9+ (Node 24 recommended), including npm. In this folder:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3000. Click **Explore the demo** for an original 12-second synthesized instrumental and explicitly labeled sample lyrics, or **New project** to upload your song and optional artwork. No API keys are needed for the local workflow or MP4 export.

To use a custom looping home background, place the video at `public/home-bg.mp4`. The home screen autoplays it muted, loops it, and covers the opening screen. If the file is missing, the app falls back to the built-in cinematic night visual.

This workstation also has bundled pnpm. If npm is not on PATH, run `start-local.ps1` in PowerShell; it locates the installed runtime, installs dependencies if necessary, and starts the app. With pnpm, use `pnpm install`, `pnpm dev`. Dependency build permissions are in `pnpm-workspace.yaml`.

Production build and verification:

```sh
npm run build
npm start
npm test
```

The server binds to 127.0.0.1 by default. Keep it running while exporting. `ffmpeg-static` downloads a platform-specific FFmpeg binary during installation; internet access is required at install time. Alternatively set `FFMPEG_PATH` in `.env.local` to your installed executable.

## Host For Real Users

Use the included `Dockerfile` on a Docker web host such as Render, Railway, or Fly.io. Static hosting is not enough because Ghost Writer has private server routes for Deepgram, uploads, and MP4 rendering. See [DEPLOY.md](DEPLOY.md) for the production setup.

## What works now

- MP3, WAV and FLAC upload, decoded duration, sample rate/channel metadata, waveform, audio playback, seekable timeline, and volume. Browser decoding support is required. Audio limit: 200 MB / 10 minutes.
- JPG/PNG artwork (15 MB max), with a procedural moonlit landscape when no artwork is uploaded.
- Ghost, Pulse, Cinematic, Glitch, VHS and Dark Matter visual presets. Deterministic procedural movement repeats every 5–10 seconds. Pulse brightness follows the precomputed audio envelope; it is not a BPM/beat detector.
- Minimal, Ghost, Impact, Captions and Cinema lyric presets. Editable start/end timestamps in seconds, adding/removing lines, preview synchronization, SRT download, validation against overlaps and song bounds.
- Landscape 1920×1080, portrait 1080×1920, square 1080×1080.
- Real MP4 output: native Canvas frames piped to FFmpeg, H.264 video at 30 fps, AAC audio from the uploaded track, and MP4 fast-start. Animation is evaluated modulo loop length while lyrics follow the full song timeline. Duration follows the decoded song duration, within one video frame and normal codec padding. No audio looping or speed changes.
- Per-project automatic saves including media in IndexedDB. Project list, reopen and removal. Local render progress, failure messages and downloadable result. Exports are cleaned after 24 hours when a subsequent export starts.

The visuals are procedural, not AI image-to-video generation. Sample lyrics are not a transcription. AI transcription uses Deepgram when `DEEPGRAM_API_KEY` is configured; the UI never passes invented lyrics off as recognized vocals.

## Transcription

Copy `.env.example` to `.env.local` and configure Deepgram:

```dotenv
DEEPGRAM_API_KEY=your-server-side-token
DEEPGRAM_MODEL=nova-3
```

The Next.js server sends the uploaded audio bytes directly to Deepgram's prerecorded `/v1/listen` endpoint with utterances and smart formatting enabled. Deepgram returns timed utterances or word timestamps, which Ghost Writer converts into editable lyric rows. Files are limited to 200 MB on this route; requests time out after five minutes. Review the result, especially for music, layered vocals, ad-libs and heavy effects.

Never put provider keys in `NEXT_PUBLIC_*` variables. Credentials stay server-side. The provider receives the song only when **Transcribe song with AI** is clicked.

### Optional custom transcription service

Copy `.env.example` to `.env.local` and configure:

```dotenv
TRANSCRIPTION_URL=https://your-service.example/transcribe
TRANSCRIPTION_API_KEY=your-server-side-token
```

The Next.js server forwards multipart `audio` (original media bytes) and `duration` (seconds) to this trusted URL, with an optional `Authorization: Bearer ...` header. Your adapter must inspect the audio bytes rather than depend on the generic multipart filename. Return JSON:

```json
{"segments":[{"start":0.4,"end":2.9,"text":"Your recognized words"}]}
```

The adapter is provider-neutral. Implement your service using a speech model with segment timestamps or a transcription-plus-alignment pipeline. The response is validated for finite, ordered, non-overlapping timestamps within the song.

## Architecture and future services

- `lib/model.ts`: shared typed project contract and validation.
- `lib/services.ts`: `ProjectRepository`, `TranscriptionProvider`, `RenderProvider` boundaries. The local repository uses IndexedDB; remote calls go through Next.js routes.
- `lib/scene.mjs`: single deterministic renderer used by browser Canvas and native server Canvas. Rendering remains consistent between preview and export, with small font rasterization differences between platforms.
- `server/jobs.ts`: local disk job repository and worker launcher.
- `server/render-worker.mjs`: native Canvas + FFmpeg frame encoder. Runs outside the web request; status lives beside each job's inputs and output.
- `app/api/transcribe`: server-only provider proxy.
- `app/api/render`: job creation, polling and streamed downloads.

For Supabase integration, replace `ProjectRepository` with an authenticated implementation that stores project JSON in a projects table and media blobs in private storage. Add a session/auth service, ownership columns and row-level access policies. Generate signed media URLs and enforce ownership on every job route. No Supabase account, SDK, migrations or authentication are included yet; the local workspace is intentionally single-user.

For production rendering, retain the `RenderProvider` contract and move job submission into a durable queue and dedicated media workers. Replace `.data/renders` with object storage and a persistent job table. Implement cancellation, timeouts, retries, quotas, concurrency limits and expiry cleanup. The current single-process busy check is for one local Next.js server, not distributed scheduling.

**Do not deploy the current unauthenticated local server as a public service.** Add authentication/authorization, request size enforcement at the proxy, strict MIME/content probing, rate limits and resource quotas before public deployment. Full-frame native rendering needs CPU, RAM and persistent disk; it is unsuitable for short-lived serverless/edge functions. Long songs take time and create sizable files. The installation includes platform-native dependencies and FFmpeg: review redistribution/licensing before shipping packaged binaries commercially.

## Local data and limitations

Browser data is tied to its origin (host and port). Clearing it deletes saved projects and original media. There is no cloud sync or project backup export yet; keep original songs/artwork. MP4 exports are snapshots of the project at submission. Keeping a separate browser tab on a different host/port does not share its project library.

Google Fonts enhance the UI when online; system fonts are the fallback. Video text uses Arial/Georgia for portability. Advanced word-by-word karaoke, generative video, vocal separation, collaboration, billing and account management are outside this MVP.

## Verification

`npm test` checks invalid lyric timing, seamless frame boundaries for all six presets, and actually renders/decodes a short MP4 in all three aspect ratios. It verifies H.264/AAC streams, dimensions and duration. The demo workflow is also exercised manually in the browser, including playback, lyric edits, saving/reopening and a full demo export.
