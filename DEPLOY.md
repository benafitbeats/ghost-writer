# Ghost Writer Production Hosting

Ghost Writer needs a Docker web service, not static hosting. The server handles private Deepgram calls, large uploads, temporary render storage, and FFmpeg MP4 exports.

## Recommended host

Use Render, Railway, or Fly.io with the included `Dockerfile`.

Required environment variables:

```dotenv
DEEPGRAM_API_KEY=your-deepgram-key
DEEPGRAM_MODEL=nova-3
ADMIN_CONTACTS_TOKEN=long-random-admin-token
NODE_ENV=production
```

Do not add these to `NEXT_PUBLIC_*`. They must stay server-side.

## Render

1. Push this `ghost-writer` folder to a GitHub repo.
2. In Render, create a new Web Service from that repo.
3. Choose Docker as the runtime. Render will use `Dockerfile`.
4. Add the environment variables above.
5. Add a persistent disk mounted at `/app/.data`. This stores email accounts, saved contact emails, sessions, and temporary MP4 exports.
6. Pick a paid instance for real users. Rendering video is CPU-heavy and the free tier is not a good fit.

## Railway

1. Push this `ghost-writer` folder to a GitHub repo.
2. Create a Railway project from the repo.
3. Railway will detect the `Dockerfile`.
4. Add the environment variables above in the service Variables tab.
5. Add persistent storage for `/app/.data` when available. Without it, email accounts and exports disappear on redeploy/restart.

## Fly.io

1. Install and sign in with `flyctl`.
2. From this folder, run `fly launch --dockerfile Dockerfile --no-deploy`.
3. Add secrets:

```sh
fly secrets set DEEPGRAM_API_KEY=... DEEPGRAM_MODEL=nova-3
```

4. Add a volume mounted at `/app/.data` for email accounts, sessions, and exports.
5. Deploy with `fly deploy`.

## Production notes

- Run one app instance with persistent storage while accounts and contacts use the local JSON store. Back up `.data/auth.json` privately and never include it in source or a deploy image.
- Use a fresh random contacts token and a newly issued Deepgram key on the host. Configure signup, login, transcription, and export rate limits before opening public signup.
- Verify on the hosted instance that two accounts cannot access each other's export status or downloads. Exports created before owner tracking must be rendered again.

- The current account system is an MVP email/password login stored in `.data/auth.json`. Every signup is also saved to a contacts list in the same file.
- Export contacts as CSV with `GET /api/admin/contacts` and header `Authorization: Bearer <ADMIN_CONTACTS_TOKEN>`.
- For paid public launch, move users, contacts, and sessions into Postgres/Supabase/Auth.js and add email verification, password reset, quotas, and billing.
- Deepgram receives audio only when a user clicks transcribe.
- Exported MP4 files live under `.data/renders` and are cleaned after 24 hours when new exports start.
- For heavy public traffic, move rendering to a separate worker queue and object storage.
