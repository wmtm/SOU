// End-to-end flow for the monthly plan and checklist.
// Usage: BASE=http://localhost:3000 OUT=dir DATABASE_URL=… node tests/e2e/plan.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const pg = require("pg");
const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = process.env.OUT ?? ".";
const stamp = Date.now();
const browser = await chromium.launch();
const errors = [];
const checks = [];
const ok = (cond, label) => (cond ? checks.push("✓ " + label) : errors.push("✗ " + label));
const seen = (p, text) => p.getByText(text).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png`, fullPage: true });
async function newUser(name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(BASE + "/inscription");
  await page.fill("input[name=name]", name);
  await page.fill("input[name=email]", `${name.toLowerCase()}-${stamp}@example.com`);
  await page.fill("input[name=password]", "motdepasse123");
  await page.fill("input[name=password2]", "motdepasse123");
  await page.click("button[type=submit]");
  await page.waitForURL("**/foyer");
  return page;
}
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

const a = await newUser("Aisha");
await a.click('button:has-text("Créer le foyer")');
await a.waitForURL(BASE + "/");
const { rows: [hh] } = await db.query('select household_id id from "user" where email = $1', [`aisha-${stamp}@example.com`]);

// Without a target mix, the plan asks for the questionnaire.
await a.goto(BASE + "/plan");
ok(await seen(a, "Il manque votre répartition cible"), "plan asks for a target mix first");
ok(await seen(a, "Check-list du mois"), "checklist shown even without a plan");

await db.query(`update household set target_mix = '{"gov":30,"funds":40,"local":15,"global":15}' where id = $1`, [hh.id]);
await a.goto(BASE + "/plan");
ok(await seen(a, "reprennent le plan de"), "pots carried from last month's demo plan");
ok((await a.inputValue("input[name=pot_gov]")) === "3600", "gov set-aside carried (Rs 3,600)");
ok((await a.inputValue("input[name=pot_local]")) === "0", "local pot reset after last month's purchase");
await shot(a, "p01-plan");

// Live preview: skipping a month buys nothing new except what is already set aside.
await a.fill("input[name=amount]", "0");
ok(await seen(a, "Rien à acheter ce mois"), "a skipped month with small pots buys nothing");
await a.fill("input[name=amount]", "2000");
await a.click('button:has-text("Valider le plan du mois")');
ok(await seen(a, "Plan validé"), "plan validated");
const { rows: plans } = await db.query("select amount, lines from month_plan where household_id = $1 and month = to_char(now(), 'YYYY-MM')", [hh.id]);
ok(plans.length === 1 && Number(plans[0].amount) === 2000, "plan stored for this month");
const sumShares = plans[0]?.lines.reduce((s, l) => s + Number(l.share), 0);
ok(sumShares === 2000, "shares add up to the contribution");

// Checklist: auto item and manual tick / untick.
await a.reload();
ok(await seen(a, "Validé par Aisha"), "plan item detected automatically");
await a.click('button[aria-label="Cocher : Noter les dividendes et intérêts reçus"]');
ok(await seen(a, "Coché par Aisha"), "manual tick recorded with name");
await a.click('button[aria-label="Décocher : Noter les dividendes et intérêts reçus"]');
await a.waitForSelector('button[aria-label="Cocher : Noter les dividendes et intérêts reçus"]');
const { rows: ticks } = await db.query("select item from month_check where household_id = $1 and month = to_char(now(), 'YYYY-MM')", [hh.id]);
ok(ticks.map((t) => t.item).join() === "virement", "untick removed the row (only the demo 'virement' remains)");

// Own minimum.
await a.click("text=Mettre nos propres minimums");
await a.fill("input[name=min_local]", "1000");
await a.click('button:has-text("Enregistrer nos minimums")');
ok(await seen(a, "Minimums enregistrés"), "own minimums saved");
await a.reload();
ok(await seen(a, "Minimum saisi par vous"), "own minimum used");
await shot(a, "p02-plan-valide");

// The other member sees the same plan; the dashboard shows progress; everything is logged.
await a.goto(BASE + "/reglages");
const code = (await a.locator("[data-invite-code]").textContent())?.trim();
const b = await newUser("Ravi");
await b.fill("input[name=code]", code);
await b.click('button:has-text("Rejoindre")');
await b.waitForURL(BASE + "/");
ok(await seen(b, "Plan de "), "dashboard shows the monthly plan card");
await shot(b, "p03-accueil");
await b.goto(BASE + "/plan");
ok(await seen(b, "par Aisha le"), "Ravi sees Aisha's validated plan");
await b.goto(BASE + "/journal?type=plan");
ok(await seen(b, "a validé le plan de"), "journal records the plan");
ok(await seen(b, "a décoché"), "journal records the untick");
const resp = await b.request.get(BASE + "/api/export?format=xlsx");
ok(resp.status() === 200, "Excel export with plan sheets works");
const csv = await b.request.get(BASE + "/api/export?format=csv&quoi=plans");
ok(/mettre_de_cote|acheter/.test(await csv.text()), "plans CSV export lists the plan lines");

await db.end();
console.log(JSON.stringify({ checks, errors }, null, 2));
await browser.close();
process.exit(errors.length ? 1 : 0);
