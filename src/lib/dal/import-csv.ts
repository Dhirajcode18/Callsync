import { createPostgresServerClient } from "@/lib/db/server";
import type { PostgresClient } from "@/lib/db/query";
import { getDemoDb, normalizePhoneNumber } from "@/lib/dal/store-fallback";
import type { ContactRow, ImportLogRow } from "@/types/database";

export interface CsvContactInput {
  full_name: string;
  phone: string;
  email?: string | null;
  company?: string | null;
}

export interface CsvImportResult {
  totalRows: number;
  inserted: number;
  updated: number;
  skipped: number;
  failed: number;
  importLog: ImportLogRow;
}

export function parseCsvContacts(csvText: string): CsvContactInput[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const nameIdx = Math.max(0, headers.findIndex((h) => h.includes("name")));
  const phoneIdx = headers.findIndex((h) => h.includes("phone") || h.includes("mobile"));
  const emailIdx = headers.findIndex((h) => h.includes("email"));
  const companyIdx = headers.findIndex((h) => h.includes("company") || h.includes("org"));

  return lines.slice(1).map((line) => {
    const cols = line.split(",").map((c) => c.trim());
    return {
      full_name: cols[nameIdx] || "",
      phone: cols[phoneIdx >= 0 ? phoneIdx : 1] || "",
      email: emailIdx >= 0 ? cols[emailIdx] || null : null,
      company: companyIdx >= 0 ? cols[companyIdx] || null : null,
    };
  });
}

export async function bulkImportContacts(
  orgId: string,
  uploadedBy: string,
  fileName: string,
  rows: CsvContactInput[],
  duplicateRule: "skip" | "update" = "skip",
  transaction?: PostgresClient
): Promise<CsvImportResult> {
  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  const postgres = transaction ?? await createPostgresServerClient();

  if (postgres) {
    for (const row of rows) {
      const normalized = normalizePhoneNumber(row.phone);
      if (!row.full_name.trim() || !normalized) {
        failed++;
        continue;
      }

      const { data: existing } = await postgres
        .from("contacts")
        .select("id")
        .eq("org_id", orgId)
        .eq("phone", normalized)
        .maybeSingle();

      if (existing) {
        if (duplicateRule === "update") {
          const { error } = await postgres
            .from("contacts")
            .update({
              full_name: row.full_name.trim(),
              email: row.email || null,
              company: row.company || null,
            })
            .eq("id", existing.id)
            .eq("org_id", orgId);
          if (error) failed++;
          else updated++;
        } else {
          skipped++;
        }
      } else {
        const { error } = await postgres.from("contacts").insert({
          org_id: orgId,
          owner_id: uploadedBy,
          full_name: row.full_name.trim(),
          phone: normalized,
          email: row.email || null,
          company: row.company || null,
          tags: ["csv-import"],
        });
        if (error) failed++;
        else inserted++;
      }
    }

    const { data: logRow, error: logErr } = await postgres
      .from("import_logs")
      .insert({
        org_id: orgId,
        uploaded_by: uploadedBy,
        file_name: fileName,
        total_rows: rows.length,
        success_rows: inserted + updated,
        failed_rows: failed + skipped,
      })
      .select("*")
      .single();

    if (logErr) throw new Error(logErr.message);

    return {
      totalRows: rows.length,
      inserted,
      updated,
      skipped,
      failed,
      importLog: logRow as ImportLogRow,
    };
  }

  const db = getDemoDb();
  for (const row of rows) {
    const normalized = normalizePhoneNumber(row.phone);
    if (!row.full_name.trim() || !normalized) {
      failed++;
      continue;
    }
    const idx = db.contacts.findIndex((c) => c.org_id === orgId && c.phone === normalized);
    if (idx >= 0) {
      if (duplicateRule === "update") {
        db.contacts[idx] = {
          ...db.contacts[idx],
          full_name: row.full_name.trim(),
          email: row.email || db.contacts[idx].email,
          company: row.company || db.contacts[idx].company,
        };
        updated++;
      } else {
        skipped++;
      }
    } else {
      const contact: ContactRow = {
        id: `cnt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        org_id: orgId,
        segment_id: null,
        owner_id: uploadedBy,
        full_name: row.full_name.trim(),
        phone: normalized,
        email: row.email || null,
        company: row.company || null,
        is_customer: false,
        tags: ["csv-import"],
        custom_fields: {},
        created_at: new Date().toISOString(),
      };
      db.contacts.unshift(contact);
      inserted++;
    }
  }

  const importLog: ImportLogRow = {
    id: `imp-${Date.now().toString(36)}`,
    org_id: orgId,
    uploaded_by: uploadedBy,
    file_name: fileName,
    total_rows: rows.length,
    success_rows: inserted + updated,
    failed_rows: failed + skipped,
    error_report_url: null,
    created_at: new Date().toISOString(),
  };
  db.import_logs.unshift(importLog);

  return {
    totalRows: rows.length,
    inserted,
    updated,
    skipped,
    failed,
    importLog,
  };
}
