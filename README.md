# UDORJI ACHUKA — Prince Ezenwanta

Official Ukwuani traditional music artist website. Next.js 15, React 19, TypeScript. Original homepage photograph is a byte-identical copy of `../uploads/FB_IMG_1796414290870.jpg`; **do not replace it with a generated likeness**.

## Current state

- Public routes: `/`, `/biography`, `/music`, `/videos`, `/heritage`, `/gallery`, `/events`, `/contact`.
- Admin routes: `/admin/login`, `/admin`. Password login, signed HttpOnly session cookies, authorized editing, uploads and private booking inbox. No admin account exists by default.
- Client-supplied imagery is in `public/images/`. Text-bearing margins and an embedded inset were cropped on selected images. The album-cover title remains because it is artwork, not a watermark. The original hero photo was never edited.
- Booking form makes a real POST to `/api/booking`, validates input on the server, checks Origin, uses a honeypot and per-IP throttling, and stores private enquiries in `data/enquiries.json`. It does **not** send an email or automatically confirm a booking.
- Audio player is connected to real audio files only after uploads through admin. Without approved audio, the public site clearly says the listening room is being prepared. Videos and events are similarly unpublished until supplied.
- Approved event records automatically stop displaying after their event date.
- SEO metadata, Open Graph, Person JSON-LD, `robots.txt` and conditional sitemap. Canonical domain and sitemap require a production URL.

## Local development

```bash
npm ci
npm run dev
# open http://localhost:3000
```

For production smoke testing:

```bash
npm run lint
npm run build
npm run start
npm test # while the site runs on port 3000
```

The E2E tests use Playwright Chromium and require browser binaries (`npx playwright install chromium`). Tests submit *synthetic* booking enquiries: remove those from `data/enquiries.json` after testing if not needed.

## Configure owner access

1. Create a random `SESSION_SECRET` of at least 32 characters; set `ADMIN_EMAIL` to the owner’s verified address.
2. Generate a scrypt hash locally, rather than setting a plain-text password. A helper is included:

```bash
node scripts/hash-password.mjs
```

It prompts for a password of at least 14 characters and prints `ADMIN_PASSWORD_HASH=salt:hash`. Set it in your deployment environment. **Never commit secrets or put a real password in a URL.**

3. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin, with no trailing slash, **at build time** (and at runtime for the sitemap). Example: `https://your-verified-domain.example`. No domain has been supplied yet.
4. Serve behind HTTPS and configure periodic backups of `data/`. Grant the server write access to it. The admin cookie is Secure in production, so HTTP on a remote host is unsuitable for login.

## Deployment / storage

Self-host a **single Node.js instance** with a persistent writable `data/` directory or volume. Admin uploads are stored under `data/uploads/` and served through `/uploads/[name]`. The JSON persistence and in-memory per-IP throttling are intentionally designed for one instance; they are **not** a clustered or serverless database. Do not deploy to an ephemeral serverless filesystem or multiple replicas unchanged. For that architecture, replace JSON storage with a proper transactional database and object store **only after approval**. No paid services were provisioned here.

Optional Docker build, once a verified domain is available:

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://your-verified-domain.example -t udorji-site .
docker run -p 3000:3000 --env-file .env.production -v "$PWD/data:/app/data" udorji-site
```

For the mounted volume, ensure the container's `node` user can write to it. Place only `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `NEXT_PUBLIC_SITE_URL` in `.env.production`; keep it out of Git. Take independent backups. Run behind a trusted reverse proxy with HTTPS and a correct `Host` header. The site must be built again if the public domain changes.

## Material needed before a public launch

- Artist-approved biography: actual journey, milestones, collaborators and dates. Current copy intentionally avoids inventing these.
- Approved songs/albums, real audio files, cover art, release dates and platform links. The supplied **NMOR NA KESU** artwork is shown as client-supplied art, not as a playable release.
- Approved official video URLs or 11-character YouTube IDs, and any confirmed event information.
- Verified management contact details / social URLs if those should be published. The booking inbox works without publishing an address; the owner must monitor it.
- Final canonical domain and a real admin email/password hash/secret. Explicit approval for hosting and any third-party costs.
- Confirmation of photo usage rights and any precise heritage-event captions. Supplied cultural photos are captioned descriptively rather than assigned unverified customs.

## Geography note

The brief says “Ukwuani West” but public listings identify Abbi as being in **Ndokwa West LGA**, while **Ukwuani LGA** is a separate administrative area. To avoid publishing a disputed label, the public site says only “Abbi, Delta State, Nigeria” until the artist confirms wording. See [Ndokwa West local-government listing](https://www.finelib.com/listing/Ndokwa-West-Local-Government/22204/) and [Ndokwa West overview](https://en.wikipedia.org/wiki/Ndokwa_West).

## Security / operations notes

- No default administrator password, no fake booking confirmations, no fake playback, no invented upcoming shows.
- Enquiries contain personal data: restrict server/file access and establish a retention policy before launch. The admin inbox currently reads all records and has no email notification or export.
- Password attempts and booking attempts are throttled per process; put additional rate limiting at the HTTPS reverse proxy for a high-traffic launch.
- For stronger operations at scale, adopt a transactional database, background notifications, backups, monitoring and a WAF after selecting and approving infrastructure.


## Artist digital headquarters

The private administrator workspace includes a Social Promotion Studio at `/admin/studio`. It stores campaign drafts and scheduling reminders in the project's Supabase database and keeps campaign media in the private `artist-promotion-private` Storage bucket. Supported campaign media includes images, audio and video.

Platform publishing is implemented for Facebook Pages, Instagram professional accounts, YouTube and TikTok. An administrator connects each account through the studio's OAuth flow, then publishes a draft through an explicit approval step (`POST /api/admin/promotions/publish` with `approve: true`); nothing is posted unless an account is connected and the publish is confirmed. Each provider's app review and business verification still apply before accounts outside the app's own roles can authorise — see [docs/SOCIAL_PUBLISHING_SETUP.md](docs/SOCIAL_PUBLISHING_SETUP.md). Scheduled drafts remain reminders until an administrator triggers the publish. Music-store delivery to Spotify, YouTube Music, Audiomack and Boomplay still requires a separate distributor workflow. The complete environment variable list is in [.env.example](.env.example).

To activate administrator access, configure `SESSION_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` in Render. The studio additionally needs `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SOCIAL_TOKEN_ENCRYPTION_KEY`. Never commit those values to the repository.
