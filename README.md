# UDORJI ACHUKA — Prince Ezenwanta

Official Ukwuani traditional music artist website. Next.js 15, React 19, TypeScript. Original homepage photograph is a byte-identical copy of `../uploads/FB_IMG_1796414290870.jpg`; **do not replace it with a generated likeness**.

## Current state

- Public routes: `/`, `/biography`, `/music`, `/releases`, `/videos`, `/heritage`, `/gallery`, `/events`, `/news`, `/news/[id]`, `/press`, `/booking`, `/contact`.
- Admin routes: `/admin/login`, `/admin`, `/admin/studio`. Password login, signed HttpOnly session cookies, authorized editing, verified release catalogue management, video/gallery/event management, editorial news drafts and publishing, and a private booking inbox with status pipeline, assignment, notes and CSV export, plus a separate general-contact inbox. No admin account exists by default.
- Client-supplied imagery is in `public/images/`. Text-bearing margins and an embedded inset were cropped on selected images. The album-cover title remains because it is artwork, not a watermark. The original hero photo was never edited.
- Booking form makes a real POST to `/api/booking`, validates input on the server, checks Origin, uses a honeypot and per-IP throttling, and stores private enquiries in `DATA_DIR/enquiries.json` (defaults to `data/enquiries.json`). The separate Contact form stores general messages in `DATA_DIR/contacts.json` with validation, a honeypot and per-IP throttling. Neither workflow sends email automatically or confirms a booking.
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

The E2E tests use Playwright Chromium and require browser binaries (`npx playwright install chromium`). Tests submit *synthetic* booking enquiries: remove those from `DATA_DIR/enquiries.json` after testing if not needed.

## Configure owner access

1. Create a random `SESSION_SECRET` of at least 32 characters; set `ADMIN_EMAIL` to the owner’s verified address.
2. Generate a scrypt hash locally, rather than setting a plain-text password. A helper is included:

```bash
node scripts/hash-password.mjs
```

It prompts for a password of at least 14 characters and prints `ADMIN_PASSWORD_HASH=salt:hash`. Set it in your deployment environment. **Never commit secrets or put a real password in a URL.**

3. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin, with no trailing slash, **at build time** (and at runtime for the sitemap). Example: `https://your-verified-domain.example`. No domain has been supplied yet.
4. Serve behind HTTPS and configure periodic backups of the directory selected by `DATA_DIR` (or `data/` when unset). Grant the server write access to it. The admin cookie is Secure in production, so HTTP on a remote host is unsuitable for login.

## Deployment / storage

Self-host a **single Node.js instance** with a persistent writable directory. `DATA_DIR` optionally points content, enquiry and upload storage to that directory; when unset it defaults to `data/`. Admin uploads are stored under `DATA_DIR/uploads/` and served through `/uploads/[name]`. The JSON persistence and in-memory per-IP throttling are intentionally designed for one instance; they are **not** a clustered or serverless database. Do not deploy to an ephemeral serverless filesystem or multiple replicas unchanged. For that architecture, replace JSON storage with a proper transactional database and object store **only after approval**. No paid services were provisioned here.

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
- Licensed ocean video assets and poster frames for the living-water background system; the current source branch does not yet include a verified footage file.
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

Social platform publishing is deliberately marked as not connected until the artist or authorised manager completes each platform's official OAuth and developer approval flow. The current scheduled state is a reminder/queue entry, not an automatic publisher. Music-store delivery to Spotify, YouTube Music, Audiomack and Boomplay requires a separate distributor workflow.

To activate administrator access, configure `SESSION_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` in Render. Never commit those values to the repository.


## Deep Ocean background pipeline

The private **Backgrounds & Video** module manages independent clips for Home, About, Music, Releases, Videos, Gallery, Events, News, Press, Booking and Contact. A section remains on its deep-ocean/poster fallback until an administrator enables a complete, licensed asset set. Activation validates:

- Desktop H.264/WebM rendition: 1080p, 10–20 seconds, maximum 6 MB.
- Mobile portrait rendition: at least 720×1280, 10–20 seconds, maximum 2.5 MB.
- Poster: AVIF/WebP/JPEG, maximum 120 KB.
- Source, author and licence URL are mandatory.
- The browser checks duration and dimensions before upload; the settings API checks the stored files, extensions and byte budgets before activation.

The public background endpoint returns only enabled asset paths. A single shared fixed stage selects the current section, loads after the window load event, pauses while hidden or outside the viewport, respects reduced motion and Save-Data/slow connections, and uses at most two video decoders during a 500 ms loop crossfade. The poster remains behind the video as the fallback. Press & Media deliberately has no full-bleed video.

**Important:** no ocean footage is currently included or enabled in this repository. The clip inventory is intentionally empty until properly licensed assets are actually downloaded, checked and uploaded. Do not claim that the ocean video system is live before those assets are present and tested on mobile.


## Private artist management modules

The private dashboard now exposes the 14 management areas named in the master brief: Overview, Artist Profile, Music Management, Releases, Videos, Photography & Gallery, News & Announcements, Events, Booking Inquiries, Press & Media, Social Connections, Website Appearance, Backgrounds & Video, and SEO Management.

- **Artist Profile** manages the supplied hero portrait and approved Origin & Heritage copy.
- **Music Management** stores individual tracks, artwork, recording credits, queue order and publication state. Only published tracks with a valid uploaded audio file enter the public player.
- **Press & Media** derives short/medium/long bio variants by removing complete paragraphs from the approved source copy. Variants start unapproved; only explicitly approved variants enter the ZIP. Approved quotes, fact sheet, media contact and logo are included when supplied.
- **Social Connections** separates configured provider credentials, stored account connections and unverified live publishing. It does not call a stored token proof of successful delivery.
- **SEO Management** applies page-specific titles, descriptions, canonical URLs and Open Graph images. The homepage settings are applied by the root metadata generator.
- **Website Appearance** permits only the approved palette, surface and type scale options.

The global audio provider survives client-side page navigation and provides previous/next, shuffle, repeat, seek and volume controls. Uploaded media endpoints support HTTP byte ranges so browser seeking can work without downloading the entire file first.


## Independent public-site architecture

The public home route and the public content routes now render through `src/components/ProMaxSite.tsx` and the dedicated `promax-site.css` design system. The earlier public `Site.tsx` component is no longer imported by public routes and remains only as legacy source during migration. The new design uses a restrained editorial layout, artist portrait carousel, section-specific translucent surfaces, monogram and responsive navigation. It does not rely on the earlier homepage component layout.

The shared ocean stage is a single site-wide layer. It can switch clips by page section, crossfade loop boundaries with a maximum of two temporary decoders, and falls back to the poster when motion preferences, data-saver settings, low-core hardware, viewport visibility or sustained frame delivery indicate that video should not play. The stage is deliberately inactive until real, licensed footage has been uploaded and enabled.


## Scheduled social publishing

The repository includes a protected `POST /api/cron/social-publish` worker and a GitHub Actions workflow that checks due campaigns every five minutes. Configure `CRON_SECRET` in the Render environment and set the same value plus `SOCIAL_CRON_URL` as GitHub repository secrets. The worker is idempotent per campaign/channel, processes Facebook, Instagram and YouTube, and leaves TikTok for manual creator privacy approval. See [the social publishing setup](docs/SOCIAL_PUBLISHING_SETUP.md). No paid Render worker is required; the scheduler uses GitHub Actions and the existing Supabase campaign store.


### Preparing the real ocean footage

Use the asset pipeline after downloading and checking a licensed source clip:

```bash
bash scripts/prepare-ocean-assets.sh source-video.mp4 ocean-output 10
```

It produces silent 30 fps ping-pong MP4s (desktop 1920×1080, 2.5–6 MB; mobile 1280×720, at most 2.5 MB) and separate exact-framing AVIF posters (each at most 120 KB). The source segment is 5–10 seconds and the finished forward/reverse loop is 10–20 seconds. Upload the four output files to the matching page in Backgrounds & Video, then enter the source author and licence details before enabling it. Press uses only a narrow waterline band on its ivory page surface.
