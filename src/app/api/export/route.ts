import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { requireHousehold } from "@/lib/session";
import { buildSheets, toCsv } from "@/lib/export";
import { logActivity } from "@/lib/activity";
import { db } from "@/db";

export const dynamic = "force-dynamic";

const KEYS: Record<string, string> = {
  transactions: "Transactions",
  positions: "Positions",
  revenus: "Revenus",
  placements: "Placements",
  comptes: "Comptes",
  change: "Taux de change",
  demarches: "Démarches",
  etapes: "Étapes",
  intermediaires: "Intermédiaires",
  actualites: "Actualités",
  charte: "Charte",
  decisions: "Décisions",
  plans: "Plans du mois",
  checklists: "Check-lists",
  journal: "Journal",
};

export async function GET(req: NextRequest) {
  const ctx = await requireHousehold();
  const sp = req.nextUrl.searchParams;
  const format = sp.get("format") === "xlsx" ? "xlsx" : "csv";
  const quoi = sp.get("quoi") ?? "transactions";
  const sheets = await buildSheets(ctx.household.id, { journal: Object.fromEntries(sp.entries()) });
  const date = new Date().toISOString().slice(0, 10);
  await logActivity(db, { householdId: ctx.household.id, actor: ctx.actor, type: "export", summary: `${ctx.actor.name} a exporté ${format === "xlsx" ? "toutes les données (Excel)" : `« ${KEYS[quoi] ?? quoi} » (CSV)`}` });

  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "S.O.U.";
    wb.created = new Date();
    for (const s of sheets) {
      const ws = wb.addWorksheet(s.name.slice(0, 31));
      ws.addRow(s.columns).font = { bold: true };
      for (const r of s.rows) ws.addRow(r.map((v) => (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) && v.length < 16 ? Number(v) : v)));
      ws.columns.forEach((c) => (c.width = 18));
      ws.views = [{ state: "frozen", ySplit: 1 }];
    }
    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(buf as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="sou-export-${date}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }
  const sheet = sheets.find((s) => s.name === KEYS[quoi]);
  if (!sheet) return NextResponse.json({ error: "Export inconnu" }, { status: 400 });
  return new NextResponse(toCsv(sheet), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sou-${quoi}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
