# Sri Balaji Cards: website and owner dashboard

Storefront and private owner dashboard for Sri Balaji Cards, Hyderabad.

| Part | Technology |
|---|---|
| Website (`apps/web`) | React, TypeScript, Vite, Tailwind, Three.js (3D card) |
| API (`apps/api`) | Node, Express, TypeScript, Prisma |
| Database | PostgreSQL on Neon (one project for development, a separate one for production) |
| Photos | Cloudinary |
| Hosting | Render (static website and API), free tier to start |

## 1. Run it on your computer

Needs Node.js 20.6 or newer (22 recommended).

```
cd apps/api
cp ../../.env.example .env        # Windows: copy ..\..\.env.example .env
# edit .env: set DATABASE_URL to your Neon connection string (direct, not pooled)
npm install
npm run setup                     # creates tables and loads sample cards
npm run admin:create              # one time: creates the owner login
npm run dev                       # API on http://localhost:4000
```
In a second terminal:
```
cd apps/web
npm install
npm run dev                       # website on http://localhost:5173, admin at /admin
```

## 2. Tests

```
cd apps/api
npm test          # 33 tests, no database needed
npm run test:db   # 21 more tests: the whole owner flow against a SEPARATE test database (see .env.test.example)
cd ../web
npm run build     # type-checks and builds the website
```
GitHub runs the same checks on every push (`.github/workflows/ci.yml`).

## 3. Put it online (free setup, you pay only for the domain)

### What you use
| Part | Service | Cost |
|---|---|---|
| Website | Render static site | free |
| API | Render free web service | free |
| Database | Neon (a NEW project just for production) | free |
| Photos | Cloudinary | free |
| Keep-awake and alerts | UptimeRobot | free |
| Weekly database backup | GitHub Actions (private repository) | free |
| Domain | Vercel Domains (or any seller) | your only cost |

**Be aware:** Render says its free instances are for testing and hobby projects, not production. The free API goes to sleep after 15 idle minutes and takes about a minute to wake, Render may restart it at any time, and it gives you 750 free hours a month (one service awake all month uses about 744). The setup below handles this as well as it can, but it is not a guaranteed 24/7 service. When the shop earns a little, change `plan: free` to `plan: starter` (about $7/month) in `render.yaml` and push: the API then never sleeps, with no code changes.
Do not host this business site on Vercel's free Hobby plan: Vercel limits it to personal, non-commercial use. Buying the domain at Vercel is fine, and you can point its DNS at Render.

### Steps
1. **Production database:** in Neon, create a second project (for example `sri-balaji-cards-prod`) with a new password. Copy its **direct** connection string and add `&connect_timeout=15` at the end. Keep it secret.
2. **GitHub:** push the project to a **private** repository (it includes `apps/api/prisma/migrations/`; the `.env` files are excluded by `.gitignore`).
3. **Render:** in `render.yaml` replace `YOUR-DOMAIN.com` in the Content-Security-Policy line. Then **New, Blueprint**, pick the repository. When asked, enter:
   - `DATABASE_URL`: the production Neon string from step 1
   - `CORS_ORIGIN` and `PUBLIC_SITE_URL`: `https://www.yourdomain.com`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `VITE_API_URL`: `https://api.yourdomain.com`
4. **Create the owner login** (free Render instances have no Shell, so do it from your computer). In `apps/api`, set the production string for this one terminal session only, then run the command and close the terminal:
   - Windows Command Prompt: `set DATABASE_URL=PASTE_PRODUCTION_STRING` then `npm run admin:create`
   - PowerShell: `$env:DATABASE_URL="PASTE_PRODUCTION_STRING"` then `npm run admin:create`
   Use a new strong password, different from your development one.
5. Every push to the main branch redeploys. The build applies database migrations first; if that fails, the old version keeps running.

### Domain and HTTPS
1. Buy the domain. In Render, open the website service, **Settings, Custom Domains**, add `www.yourdomain.com`; open the API service and add `api.yourdomain.com`.
2. Render shows the exact DNS records. Add them in your domain's DNS page (in Vercel: Domains, your domain, DNS Records). Render issues HTTPS certificates itself.
3. The owner login cookie is `SameSite=Strict`, so the website and API must share one domain (`www` and `api`). **The admin login will not work on the temporary `onrender.com` addresses.**
4. Put the real domain in `public/robots.txt` (the `Sitemap:` line).

## 4. Monitoring, keep-awake and alerts

- Create a free UptimeRobot account. Add a monitor for `https://api.yourdomain.com/api/live` every 5 minutes. This both alerts you and keeps the free API awake. Add a second monitor for `https://www.yourdomain.com`. Set alerts to your email and phone.
- Do **not** monitor `/api/health` every 5 minutes: it queries the database, which would keep Neon's free compute running all month and use up its free allowance.
- Check Render's billing page once a month to see free instance hours used (about 744 of 750).
- Logs: Render, API service, **Logs** (one JSON line per request, plus errors). Admin actions are in the `AuditLog` table.

## 5. Backups and recovery

- **Neon free** only keeps a few hours of history, so it is not enough on its own.
- **Automatic weekly backup:** `.github/workflows/backup.yml` dumps the production database every Sunday into a GitHub download kept for 90 days. Setup: GitHub repository, **Settings, Secrets and variables, Actions**, new secret `BACKUP_DATABASE_URL` with the production Neon string. Keep the repository **private** (the backup contains customer enquiries). Run it once by hand (**Actions, Weekly database backup, Run workflow**) and download the file to confirm it works.
- **Also download one backup to your own computer or Google Drive every month.**
- **Restore:** create a new empty Neon database and run `pg_restore --clean --no-owner -d "NEW_DATABASE_URL" backup.dump` (needs PostgreSQL tools installed), then point `DATABASE_URL` at it in Render.
- **Practice once** before launch.
- **Photos** live in Cloudinary; the database keeps only their links.

## 6. Honest limits

No website is online 100% of the time. On the free setup expect occasional slow first loads (up to about a minute after Render restarts the API), and possible downtime if Render or Neon restart or change their free plans. The website retries automatically while the API wakes, and customers can always use the WhatsApp button. Upgrading the API to Render Starter removes most of this.

## 7. Adding online payments later

The database stores prices as whole paise, and products already have a pricing mode. Cart, orders, Razorpay, GST invoices and customer accounts can be added as new tables and routes without changing the existing ones. Payments stay off until the owner enables them.
