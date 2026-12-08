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

## Deploying on Render (step by step)

The repo contains a Blueprint (`render.yaml`). It creates:

- **sou**: a Node web service (Starter plan)
- **sou-db**: a PostgreSQL 16 database (Basic-256mb plan)

Both run in Frankfurt.

1. **Push the code to GitHub.** Merge the work branch into your main branch, or deploy from the branch directly.
2. **Create a Render account** at <https://dashboard.render.com> and add a payment method. The paid plans in the Blueprint cost roughly USD 15–25/month together; check current prices on Render's pricing page.
3. **New → Blueprint.** Connect your GitHub account and select this repository and branch. Render reads `render.yaml`.
4. **Fill in `ALLOWED_EMAILS`** when prompted, e.g. `aisha@example.com,ravi@example.com`. Render generates `BETTER_AUTH_SECRET` for you, and `DATABASE_URL` is wired to the database automatically.
5. **Click "Apply".** Render then:
   - builds the app (`npm ci && npm run build`);
   - runs the database migrations (`npm run db:migrate`, as the pre-deploy step);
   - starts the app.

   The first deploy takes a few minutes.
6. **Open the URL** shown on the service page, `https://sou-xxxx.onrender.com`.
7. **Create your accounts:**
   - Person 1 signs up and creates the household. It starts in demo mode.
   - In **Réglages**, copy the invite code.
   - Person 2 signs up and joins with that code.
8. **Turn on 2FA:** each person goes to **Réglages → Sécurité** and scans the QR code with an authenticator app. Save the backup codes somewhere safe (not in S.O.U.).
9. **Leave demo mode:** when you are ready, use **Commencer pour de vrai**, which asks you to type `OPULENTS` to confirm. This deletes the fictional data.
10. **Install on your phones:** open the URL in the phone browser and choose "Add to Home Screen".

Every push to the deployed branch redeploys automatically, with migrations run first.

### Backups

- Render's paid PostgreSQL plans include automatic backups / point-in-time recovery. The retention window depends on your Render workspace plan; check it under **sou-db → Recovery** (*à vérifier* for your account).
- You can also download a full Excel export at any time from **Réglages → Exporter**.
- A scheduled off-site backup to S3-compatible storage is planned for Phase 2/3.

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
  - Rappels with email;
  - scheduled backups.
- **Phase 3:**
  - annual tax summary (July–June income year);
  - document vault (S3-compatible storage);
  - CSV import from broker statements;
  - streaks and badges.

## Disclaimer

S.O.U. is an educational tool. It does not recommend any product and is not financial, tax or legal advice. Facts may be out of date: always check with the provider, the FSC (<https://www.fscmauritius.org>) or the MRA (<https://www.mra.mu>). Use only providers licensed by the FSC or the Bank of Mauritius.
