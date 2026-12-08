import { describe, it, expect } from "vitest";
import { EMAIL_TEMPLATES, looksLikeSecret, mailtoUrl } from "@/content/email-templates";

const vars = { salutationName: "Priya Ramdin", senders: "Aisha et Ravi", providerName: "Courtier Démo", clientRef: "CLI-1", accountRef: "", fields: {} };

describe("email templates", () => {
  it("every template builds a subject and a signed body without placeholders like {{", () => {
    for (const t of EMAIL_TEMPLATES) {
      const { subject, body } = t.build(vars);
      expect(body).toContain("Aisha et Ravi");
      expect(body).not.toMatch(/\{\{|undefined|null/);
      if (t.id !== "libre") expect(subject.length).toBeGreaterThan(3);
    }
  });
  it("no template asks for a password or code", () => {
    for (const t of EMAIL_TEMPLATES) expect(looksLikeSecret(t.build(vars).body)).toBe(false);
  });
  it("uses a neutral salutation when no single contact is chosen", () => {
    expect(EMAIL_TEMPLATES[0].build({ ...vars, salutationName: "" }).body.startsWith("Madame, Monsieur,")).toBe(true);
  });
});

describe("looksLikeSecret", () => {
  it.each(["mot de passe : abc", "Password: x", "code PIN = 1234", "code SMS: 99", "OTP: 123456"])("flags %s", (s) => expect(looksLikeSecret(s)).toBe(true));
  it.each(["Nous ne donnerons jamais notre mot de passe.", "Référence client : 42", "le code CDS de notre compte"])("does not flag %s", (s) => expect(looksLikeSecret(s)).toBe(false));
});

describe("mailtoUrl", () => {
  it("encodes spaces as %20, newlines as CRLF and keeps addresses readable", () => {
    const u = mailtoUrl(["a@b.mu", "bad address"], "Objet & co", "L1\nL2");
    expect(u.startsWith("mailto:a@b.mu?")).toBe(true);
    expect(u).toContain("subject=Objet%20%26%20co");
    expect(u).toContain("body=L1%0D%0AL2");
    expect(u).not.toContain("+");
  });
});
