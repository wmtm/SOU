# S.O.U. – Soyons Opulents… Un peu

*Sou après sou, on y arrive.*

S.O.U. is a private web app for a two-person household in Mauritius learning to invest small monthly amounts (about MUR 2,000/month). The whole interface is in French. Code, comments and this README are in English.

It is an **educational tracker, not financial advice**. Its hard rules:

- It never moves money.
- It never connects to bank or broker logins.
- It never stores bank or broker passwords.

## What's in Phase 1

| Area | Route | Notes |
| --- | --- | --- |
| Auth & foyer | `/connexion`, `/inscription`, `/foyer`, `/reglages` | Email + password; optional TOTP 2FA with backup codes; max 2 members per household, who join by invite code; `ALLOWED_EMAILS` allowlist |
| Bienvenue | `/bienvenue` | Risk quiz (capped at "équilibré"), emergency fund check, goal, target mix |
| Parcours | `/parcours`, `/parcours/[slug]`, `/parcours/verifier` | Four routes: Treasury bills/bonds, unit trusts, SEM shares, global ETFs. Each has sourced facts and a "Démarrer ce parcours" button. Includes how to check FSC licensing |
| Mes démarches | `/demarches` | Kanban + list, filters, checklists, notes, contacts, references, due/follow-up dates |
| Journal | `/journal` | Append-only (enforced by a Postgres trigger), searchable, exportable |
| Portefeuille | `/portefeuille/*` | Manual transactions in any currency, each with its FX rate. Holdings, income, allocation vs target, fee calculator with batching comparison |
| Intermédiaires | `/intermediaires`, `/intermediaires/[id]`, `/intermediaires/ecrire` | Directory of brokers/banks/fund managers. Sort by name, type or route; search; contacts editable inline; primary contact; link investment accounts; licence reference + date checked. Pre-written French e-mails (11 templates) that open in your own mail app via `mailto:`, ready to send. S.O.U. never sends e-mail itself; the journal records that a draft was prepared (subject + recipients only). Drafts containing what looks like a password/PIN/SMS code are blocked |
| Actualités | `/actualites` | Per holding: official page, SEM / Bank of Mauritius homepages, a news search link, saved articles with your own summary, « à la une » pins (also on the dashboard), filters. Includes a no-panic-selling reminder. Automatic news feed planned for Phase 2 |
| Charte du foyer | `/charte`, `/charte/decisions/nouvelle`, `/charte/decisions/[id]` | Written together: why we invest, horizon, the drop we accept without selling, emergency rule, own rules, which decisions need both of us, and a pause (24 h by default). Versioned; a version is in force once both members have signed it. A sale, a withdrawal or a change of target mix (when the charter covers it) must first be proposed with a reason and four honest questions; the other member approves or refuses; it can only be carried out after the pause. A sale can still be recorded « hors charte » (e.g. already done at the broker) with a reason, and it is flagged in the journal. Everything is logged |
| Plan du mois | `/plan?mois=YYYY-MM` | Splits the month's contribution across the four routes, filling the routes furthest below the target mix first (nothing is sold). Per route, a minimum purchase decides « acheter » or « mettre de côté »: by default the amount from which fees stay under the household's fee alert (computed from the sourced fee presets; the SEM tariff is unconfirmed, so no automatic minimum there), or the household's own minimum. Set-aside amounts carry over from the last validated plan and can be corrected. Validating stores a snapshot and logs it. Monthly checklist (9 items): some detected automatically (plan validated, deposit and purchases recorded, prices up to date), the others ticked by hand with name and date; ticks and unticks are logged. Progress on the dashboard |
| Cours | `/cours` | Manual prices and FX rates with stale warnings (automatic feeds come in Phase 2) |
| Apprendre | `/apprendre`, `/apprendre/glossaire` | Lessons with quizzes, glossary, « ? » tooltips |
| Impôts | `/impots` | Sourced tax notes |
| Exports | `/api/export?format=csv\|xlsx&quoi=…` | CSV (`;` separator, Excel-friendly) and a full Excel workbook |
| Demo mode | banner | Fictional data. "Réinitialiser" restores it; "Commencer pour de vrai" wipes it |

Every factual statement about Mauritius lives in `src/content/facts.ts`. Each one has a source and a "dernière vérification" date, and anything not confirmed from a primary source is marked **« à vérifier »**.

## Stack

- Next.js 16 (App Router, server actions) + React 19 + Tailwind CSS 4
- PostgreSQL + Drizzle ORM (`src/db/schema.ts`, SQL migrations in `drizzle/`)
- Better Auth (email/password, two-factor plugin)
- decimal.js for all money maths (`src/lib/money/*`, tested with Vitest)
- PWA: manifest, service worker, offline page

## Local development

Requirements: Node 20+ and PostgreSQL 14+.

```bash
cp .env.example .env            # then edit the values
npm install
npm run db:migrate
npm run dev                     # http://localhost:3000
```

Generate a secret with `openssl rand -base64 32`.

Checks:

```bash
npm run lint      # TypeScript
npm test          # money maths unit tests
```

The end-to-end smoke test needs a running server and Playwright:

```bash
BASE=http://localhost:3000 OUT=./shots node tests/e2e/smoke.mjs
# Charter + two-person decisions flow (needs DATABASE_URL to simulate the pause ending)
BASE=http://localhost:3000 OUT=./shots DATABASE_URL=postgresql://sou:sou@localhost:5432/sou node tests/e2e/charter.mjs
# Monthly plan + checklist flow
BASE=http://localhost:3000 OUT=./shots DATABASE_URL=postgresql://sou:sou@localhost:5432/sou node tests/e2e/plan.mjs
```

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | yes | Long random string used to sign sessions |
| `BETTER_AUTH_URL` | no on Render | Public URL; falls back to Render's `RENDER_EXTERNAL_URL` |
| `ALLOWED_EMAILS` | strongly recommended | Comma-separated emails allowed to create an account. If empty, anyone with the URL can sign up |
| `DATABASE_SSL` | no | `true` to use SSL to the database (e.g. Render's *external* URL) |

No API keys are needed in Phase 1. Phase 2 price/FX keys will also be environment variables.

## Deploying (step by step)

### Which setup?

Prices checked on 2026-12-09; sources and caveats are in the app (**Portefeuille → Frais**, and **À propos**).

| Setup | Monthly cost | Notes |
| --- | --- | --- |
| **Render Starter + Neon Free** (recommended, `render.yaml`) | ~7 USD | Web app always on. Database on Neon's free plan: 1 GB, 100 compute-hours/month, sleeps after 5 min idle. Only a 6-hour restore window, so the app's own daily backups are essential |
| Everything on Render (`render.full.yaml`) | ~13 USD + storage | One account. Paid Render Postgres with a 3-day point-in-time restore (Hobby workspace) |
| Everything free | 0 | Web app sleeps after 15 min (~1 min to wake). Render's free database expires after 30 days, so it is not usable for real data |

For two people and about Rs 2,000 a month, hosting at 13 USD (~Rs 620) would be about 31 % of each month's investment, while 7 USD (~Rs 335) is about 17 %. Hence the recommendation.

### A. Create the database (Neon, free)

1. Sign up at <https://neon.com> and create a project named `sou`. Choose **AWS Europe (Frankfurt)**, close to the Render region, and Postgres 16 or newer.
2. Under **Connect**, copy the connection string. It looks like `postgresql://…neon.tech/neondb?sslmode=require`.

### B. Create the app (Render)

1. **Push the code to GitHub.**
2. **Create a Render account** at <https://dashboard.render.com> and add a payment method, which is needed for the 7 USD Starter plan.
3. **New → Blueprint.** Select this repository and branch. Render reads `render.yaml`.
4. **Fill in the requested values:**
   - `DATABASE_URL`: the Neon connection string;
   - `ALLOWED_EMAILS`: your two addresses, e.g. `aisha@example.com,ravi@example.com`.

   `BETTER_AUTH_SECRET` is generated by Render.
5. **Click "Apply".** Render builds the app, runs the database migrations (`npm run db:migrate`, pre-deploy step) and starts it.
6. **Open the URL** shown on the service page, `https://sou-xxxx.onrender.com`.
7. **Create your accounts:** person 1 signs up and creates the household (it starts in demo mode). In **Réglages**, copy the invite code; person 2 signs up and joins with it.
8. **Turn on 2FA:** **Réglages → Sécurité**, then scan the QR code with an authenticator app. Keep the backup codes somewhere safe, outside S.O.U.
9. **Enter the hosting cost** in **Réglages** (e.g. `7`) so the Frais page counts it.
10. **Leave demo mode** with **Commencer pour de vrai**; type `OPULENTS` to confirm.
11. **Install on your phones:** open the URL in the phone browser, then "Add to Home Screen".

Every push to the deployed branch redeploys automatically, with migrations run first.

To put the database at Render instead, use **New → Blueprint** with the Blueprint path `render.full.yaml` and skip part A.

### Backups

- **Neon Free** keeps only 6 hours of history. **Render paid Postgres** keeps 3 days on a Hobby workspace.
- Neither replaces your own backups. Daily off-site backups are the next planned step. Until then, download **Réglages → Exporter → Tout exporter (Excel)** regularly.

### Custom domain (optional)

Service → **Settings → Custom Domains**. After adding a domain, set `BETTER_AUTH_URL=https://your.domain` and redeploy.

## Security notes

- Passwords are hashed by Better Auth. 2FA uses TOTP, and sign-in is rate-limited in production.
- The activity log cannot be updated or truncated. Only demo rows can be deleted, which is enforced by a database trigger.
- Transactions are soft-deleted, and every change is logged with a before/after diff and who made it.
- Security headers are set: no framing, nosniff, a strict referrer policy.
- CSV exports neutralise spreadsheet formula injection.

## Roadmap

- **Phase 2:**
  - automatic prices (Twelve Data) and FX (ExchangeRate-API);
  - charts;
  - Objectifs: « Et si… » calculator, opulence-mètre, dividend calendar;
  - Rappels with email (the monthly checklist exists; e-mail reminders for it come here);
  - scheduled backups.
- **Phase 3:**
  - annual tax summary (July–June income year);
  - document vault (S3-compatible storage);
  - CSV import from broker statements;
  - streaks and badges.

## Disclaimer

S.O.U. is an educational tool. It does not recommend any product and is not financial, tax or legal advice. Facts may be out of date: always check with the provider, the FSC (<https://www.fscmauritius.org>) or the MRA (<https://www.mra.mu>). Use only providers licensed by the FSC or the Bank of Mauritius.
