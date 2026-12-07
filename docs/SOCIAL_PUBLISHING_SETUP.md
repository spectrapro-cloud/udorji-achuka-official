# Social publishing connection setup

The Professional Social Promotion Studio now has OAuth connection routes for Facebook Pages, Instagram professional accounts, YouTube channels and TikTok accounts. Provider tokens are encrypted with AES-256-GCM before being stored in the private Supabase tables. Raw tokens are never returned by the account-status API.

## Render environment variables

Set these on the `udorji-achuka-official` Render web service. Do not commit secrets to GitHub.

| Variable | Purpose |
| --- | --- |
| `APP_PUBLIC_URL` | `https://udorji-achuka-official.onrender.com` |
| `SOCIAL_TOKEN_ENCRYPTION_KEY` | 64-character hexadecimal key (32 random bytes) |
| `META_APP_ID` | Meta developer app ID |
| `META_APP_SECRET` | Meta developer app secret |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `TIKTOK_CLIENT_KEY` | TikTok developer app client key |
| `TIKTOK_CLIENT_SECRET` | TikTok developer app client secret |

Generate the encryption key in a trusted terminal with:

```bash
openssl rand -hex 32
```

Keep the generated value private. If it is lost, previously encrypted provider tokens cannot be decrypted; disconnect and reconnect those accounts after rotating the key.

## OAuth redirect URIs

Register these exact HTTPS callback URLs in the corresponding developer applications:

- Meta Facebook Pages: `https://udorji-achuka-official.onrender.com/api/admin/social/callback/facebook`
- Meta Instagram: `https://udorji-achuka-official.onrender.com/api/admin/social/callback/instagram`
- Google YouTube: `https://udorji-achuka-official.onrender.com/api/admin/social/callback/youtube`
- TikTok: `https://udorji-achuka-official.onrender.com/api/admin/social/callback/tiktok`

Meta requires a Meta app with Facebook Login and the relevant Page/Instagram permissions. Instagram publishing requires a Creator or Business account linked to an accessible Facebook Page. App review and business verification may be required before accounts outside app roles can authorise.

Google requires an OAuth consent screen and an OAuth Web client. YouTube upload scopes are sensitive/restricted and may require verification. Google may return refresh tokens only when consent is granted.

TikTok requires the Login Kit and Content Posting API products and approval for requested scopes. Unaudited apps may be limited to private posting.

## Current implementation boundary

This release implements account authorisation, encrypted token storage, account status and disconnect. It does not yet execute automatic posts to external platforms or distribute master recordings to DSPs. Publishing adapters, media-format validation, platform review workflows, scheduled job workers and distributor delivery are separate next steps. The UI must continue to describe queued items as drafts/reminders until those steps are implemented and tested.

## Database

Migration `20261206010000_social_account_connections.sql` creates private connection and publishing-job tables with RLS enabled and no direct anon/authenticated access. Server routes use the existing server-only Supabase secret key.

## Owner-only administrator access

The current authentication model is intentionally single-owner: one administrator email and one password hash are configured as Render environment variables. Team-member accounts are not enabled. Do not place passwords or secrets in GitHub.

Set these variables on the Render web service:

- `SESSION_SECRET`: at least 32 random characters. Generate with `openssl rand -hex 32`.
- `ADMIN_EMAIL`: the owner's sign-in email.
- `ADMIN_PASSWORD_HASH`: a scrypt hash in the format `salt:hash` (64-byte hash encoded as hexadecimal).

Generate a hash locally in a trusted terminal (replace the example password; do not send it in chat):

```bash
node -e "const {randomBytes,scryptSync}=require('node:crypto'); const password=process.argv[1]; const salt=randomBytes(16).toString('hex'); console.log(salt+':'+scryptSync(password,salt,64).toString('hex'))" 'REPLACE_WITH_A_LONG_UNIQUE_PASSWORD'
```

Use a password manager to create and store a long unique password. Remove the example password from your shell history if your terminal records commands. Save the resulting hash—not the plaintext password—in Render. The application uses an HTTP-only, SameSite=Strict, eight-hour signed session cookie and verifies the password with timing-safe comparison. Admin routes remain inaccessible until these variables are configured.


## Scheduled campaign runner

The repository includes `.github/workflows/scheduled-social-publishing.yml` and the protected `POST /api/cron/social-publish` endpoint. After merging the workflow to the default branch, configure these secrets:

- **Render environment:** `CRON_SECRET` — generate a long random secret.
- **GitHub repository secret:** `CRON_SECRET` — the exact same value.
- **GitHub repository secret:** `SOCIAL_CRON_URL` — the deployed HTTPS site origin, e.g. `https://your-service.onrender.com` (no trailing slash required).

The GitHub-hosted workflow checks for due promotions every five minutes. It is idempotent per promotion/channel, skips disconnected or expired Meta accounts, and records attempts in `social_publish_jobs`. Facebook, Instagram and YouTube are eligible for automatic delivery. TikTok is intentionally left for a management-approved manual publish because the creator must select privacy and interaction permissions for each upload. The scheduler does not confirm bookings or invent missing media.

The workflow does not create a paid Render worker. It depends on GitHub Actions, the existing Supabase promotion store, valid provider authorisations and the shared cron secret. It remains inactive until those secrets are configured and the workflow is on the default branch.
