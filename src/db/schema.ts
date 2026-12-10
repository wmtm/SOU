import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  jsonb,
  bigserial,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Money columns use NUMERIC and are read as strings, then handled with decimal.js.
 * Never use floating point for money.
 */
const money = (name: string) => numeric(name, { precision: 24, scale: 8 });

// ---------------------------------------------------------------------------
// Household (one shared pot for the couple)
// ---------------------------------------------------------------------------

export type TargetMix = { gov: number; funds: number; local: number; global: number };

export const household = pgTable("household", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** "demo" while exploring with fake data; "real" afterwards. */
  mode: text("mode").notNull().default("demo"),
  inviteCode: text("invite_code").notNull().unique(),
  baseCurrency: text("base_currency").notNull().default("MUR"),
  monthlyContribution: money("monthly_contribution").notNull().default("2000"),
  goalMonthlyIncome: money("goal_monthly_income"),
  goalYears: integer("goal_years"),
  riskProfile: text("risk_profile"),
  riskScore: integer("risk_score"),
  targetMix: jsonb("target_mix").$type<TargetMix>(),
  emergencyFund: text("emergency_fund"), // "oui" | "en_cours" | "non"
  emergencyMonths: integer("emergency_months"),
  feeAlertPct: numeric("fee_alert_pct", { precision: 6, scale: 3 }).notNull().default("2"),
  driftAlertPts: integer("drift_alert_pts").notNull().default(10),
  stalePriceDays: integer("stale_price_days").notNull().default(7),
  /** What hosting S.O.U. itself costs per month, in USD (null = not entered) */
  hostingCostUsd: numeric("hosting_cost_usd", { precision: 10, scale: 2 }),
  /** Our own minimum purchase per route for the monthly plan (MUR); missing = computed from fees */
  planMinimums: jsonb("plan_minimums").$type<Partial<TargetMix>>().notNull().default({}),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Better Auth tables (names/columns follow Better Auth defaults)
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  householdId: text("household_id").references(() => household.id, { onDelete: "set null" }),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const twoFactor = pgTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (t) => [index("two_factor_user_idx").on(t.userId), index("two_factor_secret_idx").on(t.secret)],
);

// ---------------------------------------------------------------------------
// Investment accounts & instruments
// ---------------------------------------------------------------------------

/** Routes: sem (local shares), gov (government securities), funds (unit trusts), global (international broker). */
export const investAccount = pgTable("invest_account", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => household.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  route: text("route").notNull(),
  provider: text("provider"),
  currency: text("currency").notNull().default("MUR"),
  reference: text("reference"),
  /** optional link to the intermediary in the directory */
  providerId: text("provider_id"),
  notes: text("notes"),
  demo: boolean("demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const instrument = pgTable("instrument", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => household.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  symbol: text("symbol"),
  route: text("route").notNull(),
  /** action | etf | fonds | obligation | bon_tresor | autre */
  kind: text("kind").notNull(),
  currency: text("currency").notNull().default("MUR"),
  /** 1 (very low) … 5 (high) */
  riskLevel: integer("risk_level").notNull().default(3),
  country: text("country"),
  maturityDate: date("maturity_date"),
  couponRate: numeric("coupon_rate", { precision: 8, scale: 4 }),
  /** official page to follow: investor relations, fund factsheet… */
  infoUrl: text("info_url"),
  notes: text("notes"),
  demo: boolean("demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const price = pgTable(
  "price",
  {
    id: text("id").primaryKey(),
    instrumentId: text("instrument_id")
      .notNull()
      .references(() => instrument.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    value: money("value").notNull(),
    source: text("source").notNull().default("manuel"),
    enteredBy: text("entered_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("price_instrument_date_uq").on(t.instrumentId, t.date)],
);

/** Rate = how many MUR for 1 unit of `currency`. */
export const fxRate = pgTable(
  "fx_rate",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    currency: text("currency").notNull(),
    date: date("date").notNull(),
    rateToMur: money("rate_to_mur").notNull(),
    source: text("source").notNull().default("manuel"),
    demo: boolean("demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("fx_household_ccy_date_uq").on(t.householdId, t.currency, t.date)],
);

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

/**
 * type: depot | retrait | achat | vente | dividende | interet | frais | impot | change | echeance
 * - amount: gross cash amount in `currency` (for buy/sell, quantity*price is used instead when given)
 * - fxRate: MUR per 1 unit of `currency` on the transaction date (1 for MUR)
 * - change (FX conversion): amount in `currency` converted to counterAmount in counterCurrency
 */
export const txn = pgTable(
  "txn",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    type: text("type").notNull(),
    accountId: text("account_id").references(() => investAccount.id, { onDelete: "set null" }),
    instrumentId: text("instrument_id").references(() => instrument.id, { onDelete: "set null" }),
    quantity: money("quantity"),
    price: money("price"),
    amount: money("amount").notNull().default("0"),
    fees: money("fees").notNull().default("0"),
    tax: money("tax").notNull().default("0"),
    currency: text("currency").notNull().default("MUR"),
    fxRate: money("fx_rate").notNull().default("1"),
    counterAmount: money("counter_amount"),
    counterCurrency: text("counter_currency"),
    /** Paid straight from the bank account (counts as a new contribution). */
    externalFunding: boolean("external_funding").notNull().default(false),
    country: text("country"),
    note: text("note"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    demo: boolean("demo").notNull().default(false),
  },
  (t) => [index("txn_household_date_idx").on(t.householdId, t.date)],
);

// ---------------------------------------------------------------------------
// Requests ("Mes démarches")
// ---------------------------------------------------------------------------

export type RequestReference = { label: string; value: string };

export const request = pgTable("request", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => household.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  route: text("route"),
  templateId: text("template_id"),
  status: text("status").notNull().default("a_faire"),
  dueDate: date("due_date"),
  followUpDate: date("follow_up_date"),
  references: jsonb("references").$type<RequestReference[]>().notNull().default([]),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  demo: boolean("demo").notNull().default(false),
});

export const requestStep = pgTable("request_step", {
  id: text("id").primaryKey(),
  requestId: text("request_id")
    .notNull()
    .references(() => request.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  title: text("title").notNull(),
  detail: text("detail"),
  doneAt: timestamp("done_at", { withTimezone: true }),
  doneBy: text("done_by").references(() => user.id, { onDelete: "set null" }),
});

export const requestNote = pgTable("request_note", {
  id: text("id").primaryKey(),
  requestId: text("request_id")
    .notNull()
    .references(() => request.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contact = pgTable("contact", {
  id: text("id").primaryKey(),
  requestId: text("request_id")
    .notNull()
    .references(() => request.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  organisation: text("organisation"),
  role: text("role"),
  phone: text("phone"),
  email: text("email"),
});

// ---------------------------------------------------------------------------
// Intermediaries (brokers, banks, fund managers) and their contacts.
// Contact details only: never logins, passwords or PINs.
// ---------------------------------------------------------------------------

export const provider = pgTable(
  "provider",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** courtier | banque | gestionnaire | courtier_international | autre */
    kind: text("kind").notNull().default("autre"),
    /** routes this provider serves: gov | funds | sem | global */
    routes: jsonb("routes").$type<string[]>().notNull().default([]),
    /** FSC / BoM licence reference, as read on the official register */
    licenceRef: text("licence_ref"),
    licenceCheckedOn: date("licence_checked_on"),
    website: text("website"),
    generalEmail: text("general_email"),
    phone: text("phone"),
    /** our client / account reference with them (never a password) */
    clientRef: text("client_ref"),
    notes: text("notes"),
    demo: boolean("demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("provider_household_idx").on(t.householdId)],
);

export const providerContact = pgTable(
  "provider_contact",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => provider.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role"),
    email: text("email"),
    phone: text("phone"),
    isPrimary: boolean("is_primary").notNull().default(false),
    notes: text("notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("provider_contact_provider_idx").on(t.providerId)],
);

// ---------------------------------------------------------------------------
// News & publications about what we hold (saved by hand in Phase 1)
// ---------------------------------------------------------------------------

export const newsItem = pgTable(
  "news_item",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    instrumentId: text("instrument_id").references(() => instrument.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    url: text("url"),
    source: text("source"),
    publishedOn: date("published_on"),
    /** perspectives | resultats | dividende | gouvernance | marche | autre */
    category: text("category").notNull().default("autre"),
    /** our own short take, in our words */
    summary: text("summary"),
    pinned: boolean("pinned").notNull().default(false),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    demo: boolean("demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("news_household_idx").on(t.householdId, t.publishedOn)],
);

// ---------------------------------------------------------------------------
// Household charter ("Charte du foyer") and decisions that need both of us.
// A charter version is immutable; changing it creates a new version that every
// member signs again. Decisions add a cooling-off pause before acting.
// ---------------------------------------------------------------------------

export const charter = pgTable(
  "charter",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    why: text("why").notNull(),
    horizonYears: integer("horizon_years").notNull(),
    /** a drop (in %) we accept without selling */
    maxDropPct: integer("max_drop_pct").notNull(),
    emergencyRule: text("emergency_rule"),
    /** our own rules, one per line */
    rules: jsonb("rules").$type<string[]>().notNull().default([]),
    /** decision kinds that need both members: vente | retrait | repartition */
    needsBoth: jsonb("needs_both").$type<string[]>().notNull().default([]),
    coolingHours: integer("cooling_hours").notNull().default(24),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdByName: text("created_by_name").notNull(),
    demo: boolean("demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("charter_household_version_idx").on(t.householdId, t.version)],
);

export const charterSignature = pgTable(
  "charter_signature",
  {
    charterId: text("charter_id")
      .notNull()
      .references(() => charter.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    userName: text("user_name").notNull(),
    signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("charter_signature_idx").on(t.charterId, t.userId)],
);

export const decision = pgTable(
  "decision",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    /** vente | retrait | repartition */
    kind: text("kind").notNull(),
    summary: text("summary").notNull(),
    /** "pourquoi maintenant ?" in the requester's words */
    reason: text("reason").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    charterVersion: integer("charter_version"),
    requestedBy: text("requested_by"),
    requestedByName: text("requested_by_name").notNull(),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    /** requestedAt + cooling-off pause */
    earliestAt: timestamp("earliest_at", { withTimezone: true }).notNull(),
    /** en_attente | approuvee | refusee | annulee | realisee | hors_charte */
    status: text("status").notNull().default("en_attente"),
    decidedBy: text("decided_by"),
    decidedByName: text("decided_by_name"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionNote: text("decision_note"),
    /** the transaction recorded for it, if any */
    txnId: text("txn_id"),
    doneAt: timestamp("done_at", { withTimezone: true }),
    demo: boolean("demo").notNull().default(false),
  },
  (t) => [index("decision_household_idx").on(t.householdId, t.status)],
);

// ---------------------------------------------------------------------------
// Plan du mois + monthly checklist
// ---------------------------------------------------------------------------

export type PlanLine = {
  key: keyof TargetMix;
  /** this month's share of the contribution, MUR */
  share: string;
  /** already set aside for this route before this month, MUR */
  potBefore: string;
  /** minimum purchase used for the decision, MUR (null = none) */
  minimum: string | null;
  action: "acheter" | "mettre_de_cote" | "rien";
  /** amount to invest now (acheter) or total set aside after this month */
  amount: string;
};

export const monthPlan = pgTable(
  "month_plan",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    /** YYYY-MM */
    month: text("month").notNull(),
    amount: money("amount").notNull(),
    lines: jsonb("lines").$type<PlanLine[]>().notNull(),
    note: text("note"),
    validatedBy: text("validated_by"),
    validatedByName: text("validated_by_name").notNull(),
    validatedAt: timestamp("validated_at", { withTimezone: true }).notNull().defaultNow(),
    demo: boolean("demo").notNull().default(false),
  },
  (t) => [uniqueIndex("month_plan_household_month_idx").on(t.householdId, t.month)],
);

export const monthCheck = pgTable(
  "month_check",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    month: text("month").notNull(),
    item: text("item").notNull(),
    doneBy: text("done_by"),
    doneByName: text("done_by_name").notNull(),
    doneAt: timestamp("done_at", { withTimezone: true }).notNull().defaultNow(),
    demo: boolean("demo").notNull().default(false),
  },
  (t) => [uniqueIndex("month_check_idx").on(t.householdId, t.month, t.item)],
);

// ---------------------------------------------------------------------------
// Activity log — append-only (enforced by a database trigger, see drizzle/0001_*.sql)
// ---------------------------------------------------------------------------

export const activityLog = pgTable(
  "activity_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    householdId: text("household_id").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    actorId: text("actor_id"),
    actorName: text("actor_name").notNull(),
    type: text("type").notNull(),
    entity: text("entity"),
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    demo: boolean("demo").notNull().default(false),
  },
  (t) => [index("activity_household_at_idx").on(t.householdId, t.at)],
);

// ---------------------------------------------------------------------------
// Learning progress & milestones
// ---------------------------------------------------------------------------

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    lessonSlug: text("lesson_slug").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }).notNull().defaultNow(),
    quizScore: integer("quiz_score"),
    quizTotal: integer("quiz_total"),
  },
  (t) => [uniqueIndex("lesson_progress_user_slug_uq").on(t.userId, t.lessonSlug)],
);

export const milestone = pgTable(
  "milestone",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    achievedAt: timestamp("achieved_at", { withTimezone: true }).notNull().defaultNow(),
    demo: boolean("demo").notNull().default(false),
  },
  (t) => [uniqueIndex("milestone_household_key_uq").on(t.householdId, t.key)],
);
