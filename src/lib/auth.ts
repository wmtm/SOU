import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { logActivity } from "@/lib/activity";

function allowedEmails(): string[] | null {
  const raw = process.env.ALLOWED_EMAILS?.trim();
  if (!raw) return null;
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export const auth = betterAuth({
  appName: "S.O.U.",
  // On Render, RENDER_EXTERNAL_URL is set automatically (https://<name>.onrender.com).
  baseURL: process.env.BETTER_AUTH_URL || process.env.RENDER_EXTERNAL_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      twoFactor: schema.twoFactor,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14, // 14 days
    updateAge: 60 * 60 * 24,
  },
  rateLimit: { enabled: process.env.NODE_ENV === "production", window: 60, max: 30 },
  user: {
    additionalFields: {
      householdId: { type: "string", required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (u) => {
          const list = allowedEmails();
          if (list && !list.includes(u.email.toLowerCase())) {
            throw new APIError("FORBIDDEN", {
              message: "Cette adresse e-mail n'est pas autorisée à créer un compte.",
            });
          }
        },
      },
    },
    session: {
      create: {
        after: async (s) => {
          const [u] = await db.select().from(schema.user).where(eq(schema.user.id, s.userId));
          if (u?.householdId) {
            await logActivity(db, {
              householdId: u.householdId,
              actor: { id: u.id, name: u.name },
              type: "connexion",
              summary: `${u.name} s'est connecté·e`,
            });
          }
        },
      },
    },
  },
  plugins: [twoFactor({ issuer: "S.O.U." }), nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
