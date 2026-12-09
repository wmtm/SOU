// End-to-end flow for the household charter and two-person decisions.
// Usage: BASE=http://localhost:3000 OUT=dir node tests/e2e/charter.mjs
// Needs DATABASE_URL to shorten one pause (simulates the 24 h passing).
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
const seen = (p, text) => p.getByText(text).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png`, fullPage: true });

const a = await newUser("Aisha");
await a.click('button:has-text("Créer le foyer")');
await a.waitForURL(BASE + "/");
await a.goto(BASE + "/reglages");
const code = (await a.locator("[data-invite-code]").textContent())?.trim();
const b = await newUser("Ravi");
await b.fill("input[name=code]", code);
await b.click('button:has-text("Rejoindre")');
await b.waitForURL(BASE + "/");

// 1. Ravi sees the demo charter waiting for his signature and signs it.
await b.goto(BASE + "/");
ok(await seen(b, "Signer la version 1 de la charte"), "dashboard asks Ravi to sign");
await b.goto(BASE + "/charte");
await shot(b, "c01-charte-a-signer");
await b.click('button:has-text("Je signe la version 1")');
await b.waitForLoadState("networkidle");
ok(await seen(b, "En vigueur"), "charter in force after both signatures");
await shot(b, "c02-charte-en-vigueur");

// 2. Ravi refuses the impulsive demo sale proposed by Aisha.
await b.click("text=vendre tout de Sucre & Soleil");
await b.waitForURL("**/charte/decisions/**");
await shot(b, "c03-decision-a-repondre");
await b.click('button:has-text("Je refuse")');
ok(await seen(b, "Dites en un mot pourquoi"), "refusal requires a note");
await b.fill("textarea[name=note]", "Relisons la charte : 7 % de baisse, c'est sous nos 25 %. On en reparle dimanche.");
await b.click('button:has-text("Je refuse")');
await b.waitForLoadState("networkidle");
await b.reload();
ok(await seen(b, "Refusée"), "decision refused");

// 3. Aisha proposes a sale; she cannot approve her own request.
await a.goto(BASE + "/charte/decisions/nouvelle?type=vente");
await shot(a, "c04-proposer-vente");
await a.selectOption("select[name=instrumentId]", { label: "Banque du Lagon (démo)" }).catch(async () => {
  const opts = await a.locator("select[name=instrumentId] option").allTextContents();
  await a.selectOption("select[name=instrumentId]", { label: opts.find((o) => o.includes("Lagon")) });
});
await a.fill("textarea[name=reason]", "Nous voulons rééquilibrer : cette action dépasse 20 % du portefeuille.");
await a.click('button:has-text("Proposer")');
ok(await seen(a, "Répondez honnêtement aux quatre questions"), "the four questions are required");
for (let i = 0; i < 4; i++) await a.check(`input[name=check_${i}]`);
await a.click('button:has-text("Proposer")');
await a.waitForURL(/\/charte\/decisions\/(?!nouvelle)[\w-]+$/, { timeout: 15000 }).catch(async (e) => {
  await shot(a, "fail-" + Date.now());
  throw e;
});
const saleUrl = a.url();
ok(await seen(a, "En attente de l'autre membre du foyer"), "requester cannot approve own request");

// 4. A sale without decision is refused; Ravi approves; the pause still blocks.
await a.goto(BASE + "/portefeuille/transactions/nouvelle");
await a.selectOption("select[name=type]", "vente");
ok(await seen(a, "demande vos deux accords"), "transaction form shows the charter gate");
await b.goto(saleUrl);
await b.click('button:has-text("J\'approuve")');
await b.waitForLoadState("networkidle");
await b.reload();
ok(await seen(b, "Approuvée, pause en cours"), "approved but pause running");
await shot(b, "c05-approuvee-pause");
await a.goto(BASE + `/portefeuille/transactions/nouvelle?decision=${saleUrl.split("/").pop()}`);
const disabled = await a.locator("select[name=decisionId] option[disabled]").count();
ok(disabled === 1, "decision not selectable during the pause");
await shot(a, "c06-transaction-gate");

// 5. Simulate the 24 h passing, then record the sale through the decision.
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await db.query("update decision set earliest_at = now() - interval '1 minute' where id = $1", [saleUrl.split("/").pop()]);
await a.goto(BASE + `/portefeuille/transactions/nouvelle?decision=${saleUrl.split("/").pop()}`);
await a.selectOption("select[name=type]", "vente");
await a.fill("input[name=quantity]", "3");
await a.fill("input[name=price]", "312");
await a.click('button:has-text("Ajouter la transaction")');
await a.waitForURL("**/portefeuille/transactions?ok=vente");
const { rows } = await db.query("select status, txn_id from decision where id = $1", [saleUrl.split("/").pop()]);
ok(rows[0]?.status === "realisee" && rows[0]?.txn_id, "decision marked done and linked to the transaction");

// 6. A withdrawal recorded "hors charte" needs a reason and is flagged.
await a.goto(BASE + "/portefeuille/transactions/nouvelle?type=retrait");
await a.fill("input[name=amount]", "500");
await a.click('button:has-text("Ajouter la transaction")');
ok(await seen(a, "Votre charte demande l'accord des deux"), "withdrawal blocked without decision");
await a.check("input[name=horsCharte]");
await a.fill("input[name=horsCharteReason]", "Déjà retiré à la banque pour la réparation de la voiture.");
await a.click('button:has-text("Ajouter la transaction")');
await a.waitForURL("**/portefeuille/transactions?ok=retrait");
const hc = await db.query("select count(*)::int n from decision where status = 'hors_charte' and household_id = (select household_id from \"user\" where email = $1)", [`aisha-${stamp}@example.com`]);
ok(hc.rows[0].n === 1, "hors-charte decision recorded");

// 7. Changing the target mix goes through a decision too.
await a.goto(BASE + "/charte/decisions/nouvelle?type=repartition");
await a.fill("input[name=mix_gov]", "40");
await a.fill("input[name=mix_funds]", "30");
await a.fill("input[name=mix_local]", "10");
await a.fill("input[name=mix_global]", "20");
await a.fill("textarea[name=reason]", "Plus de titres d'État : nous voulons moins de risque cette année.");
await a.click('button:has-text("Proposer")');
await a.waitForURL(/\/charte\/decisions\/(?!nouvelle)[\w-]+$/, { timeout: 15000 }).catch(async (e) => {
  await shot(a, "fail-" + Date.now());
  throw e;
});
const mixUrl = a.url();
await b.goto(mixUrl);
await b.click('button:has-text("J\'approuve")');
await b.waitForLoadState("networkidle");
await db.query("update decision set earliest_at = now() - interval '1 minute' where id = $1", [mixUrl.split("/").pop()]);
await b.goto(mixUrl);
await b.click('button:has-text("Appliquer la nouvelle répartition")');
await b.waitForLoadState("networkidle");
const mix = await db.query("select target_mix from household where id = (select household_id from \"user\" where email = $1)", [`aisha-${stamp}@example.com`]);
ok(mix.rows[0].target_mix.gov === 40, "new target mix applied after approval and pause");

// 8. Everything is in the journal.
await a.goto(BASE + "/journal?type=decision");
await shot(a, "c07-journal");
const n = await a.locator("text=hors charte").count();
ok(n >= 1, "journal flags the hors-charte withdrawal");
await a.goto(BASE + "/charte");
await shot(a, "c08-charte-historique");
await db.end();
console.log(JSON.stringify({ checks, errors }, null, 2));
await browser.close();
process.exit(errors.length ? 1 : 0);
