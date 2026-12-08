// End-to-end smoke test: sign up two users, create + join household, browse every page.
// Usage: BASE=http://localhost:3000 OUT=dir node tests/e2e/smoke.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = process.env.OUT ?? ".";
const stamp = Date.now();
const browser = await chromium.launch();
const errors = [];
async function newUser(name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("caret-color") && errors.push(`${name} console: ${m.text().slice(0, 300)}`));
  await page.goto(BASE + "/inscription");
  await page.fill('input[name=name]', name);
  await page.fill('input[name=email]', `${name.toLowerCase()}-${stamp}@example.com`);
  await page.fill('input[name=password]', "motdepasse123");
  await page.fill('input[name=password2]', "motdepasse123");
  await page.click('button[type=submit]');
  await page.waitForURL("**/foyer");
  return page;
}
const a = await newUser("Aisha");
await a.click('button:has-text("Créer le foyer")');
await a.waitForURL(BASE + "/");
await a.screenshot({ path: `${OUT}/01-accueil.png`, fullPage: true });
await a.goto(BASE + "/reglages");
const code = (await a.locator("[data-invite-code]").textContent())?.trim();
const b = await newUser("Ravi");
await b.fill('input[name=code]', code);
await b.click('button:has-text("Rejoindre")');
await b.waitForURL(BASE + "/");
const pages = (process.env.PAGES ?? "/,/parcours,/parcours/titres-etat,/parcours/verifier,/demarches,/demarches?vue=liste,/portefeuille,/portefeuille/transactions,/portefeuille/repartition,/portefeuille/frais,/portefeuille/revenus,/cours,/apprendre,/apprendre/frais,/apprendre/glossaire,/impots,/journal,/reglages,/bienvenue,/a-propos,/menu,/intermediaires,/intermediaires?tri=parcours,/intermediaires/ecrire,/actualites").split(",");
let i = 2;
for (const path of pages) {
  const resp = await a.goto(BASE + path);
  const status = resp?.status();
  if (status !== 200) errors.push(`${path} → HTTP ${status}`);
  await a.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-${path.replace(/[^a-z0-9]+/gi, "_") || "root"}.png`, fullPage: true });
}
console.log(JSON.stringify({ code, errors }, null, 2));
await browser.close();
