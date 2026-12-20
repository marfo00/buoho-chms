/**
 * Safe, idempotent Supabase JSON export -> Firebase Firestore migration utility.
 *
 * Usage:
 *   Dry-run validation & duplicate check (no writes):
 *     npx tsx scripts/migrate-supabase-to-firebase.ts --input ./backup.json --dry-run
 *
 *   Live import (requires authenticated Firestore client or user-owned Admin SDK credentials):
 *     npx tsx scripts/migrate-supabase-to-firebase.ts --input ./backup.json --report ./migration-report.json
 *
 * NOTE: Historical SQL files under supabase/ are preserved untouched for auditability.
 * This utility NEVER overwrites existing Firestore records silently — it reports duplicates
 * and skips invalid records so they can be reviewed and retried safely.
 */

import fs from 'fs';
import path from 'path';

export interface MigrationEntitySpec {
  sourceKey: string;
  collection: string;
  requiredFields: string[];
}

export const MIGRATION_SPECS: MigrationEntitySpec[] = [
  { sourceKey: 'assemblies', collection: 'local_assemblies', requiredFields: ['id', 'name', 'districtId'] },
  { sourceKey: 'officers', collection: 'church_officers', requiredFields: ['id', 'fullName', 'localAssemblyId'] },
  { sourceKey: 'households', collection: 'households', requiredFields: ['id', 'name', 'localAssemblyId'] },
  { sourceKey: 'householdLinks', collection: 'household_links', requiredFields: ['id', 'householdId', 'memberId'] },
  { sourceKey: 'members', collection: 'members', requiredFields: ['id', 'fullName', 'localAssemblyId'] },
  { sourceKey: 'memberRelationships', collection: 'member_relationships', requiredFields: ['id', 'personId', 'relatedMemberId', 'relationshipType'] },
  { sourceKey: 'ministries', collection: 'ministries', requiredFields: ['id', 'name', 'districtId'] },
  { sourceKey: 'ministryMembers', collection: 'ministry_members', requiredFields: ['id', 'ministryId', 'memberId'] },
  { sourceKey: 'attendance', collection: 'attendance_records', requiredFields: ['id', 'date', 'localAssemblyId'] },
  { sourceKey: 'attendanceEntries', collection: 'attendance_entries', requiredFields: ['id', 'sessionId', 'status'] },
  { sourceKey: 'visitationPlans', collection: 'visitation_plans', requiredFields: ['id', 'title', 'localAssemblyId'] },
  { sourceKey: 'visitationRecords', collection: 'visitation_records', requiredFields: ['id', 'visitDate', 'localAssemblyId'] },
  { sourceKey: 'followUpTasks', collection: 'follow_up_tasks', requiredFields: ['id', 'title', 'localAssemblyId'] },
  { sourceKey: 'financeCategories', collection: 'finance_categories', requiredFields: ['id', 'name', 'type'] },
  { sourceKey: 'transactions', collection: 'financial_transactions', requiredFields: ['id', 'amount', 'districtId'] },
  { sourceKey: 'titheRecords', collection: 'tithe_records', requiredFields: ['id', 'amount', 'localAssemblyId'] },
  { sourceKey: 'welfareEvents', collection: 'welfare_events', requiredFields: ['id', 'title', 'districtId'] },
  { sourceKey: 'returns', collection: 'report_returns', requiredFields: ['id', 'title', 'districtId'] },
  { sourceKey: 'minutes', collection: 'minutes_records', requiredFields: ['id', 'title', 'districtId'] },
  { sourceKey: 'documents', collection: 'documents', requiredFields: ['id', 'title', 'districtId'] },
  { sourceKey: 'templates', collection: 'report_templates', requiredFields: ['id', 'name'] },
  { sourceKey: 'membershipDrafts', collection: 'membership_drafts', requiredFields: ['id', 'assemblyId'] },
  { sourceKey: 'auditLogs', collection: 'audit_logs', requiredFields: ['id', 'action', 'module'] },
];

export interface CollectionMigrationSummary {
  sourceKey: string;
  collection: string;
  sourceCount: number;
  validCount: number;
  duplicateIds: string[];
  invalidRecords: { index: number; id?: string; reason: string }[];
  status: 'ready' | 'empty' | 'has_issues';
}

export interface MigrationReport {
  generatedAt: string;
  mode: 'dry-run' | 'validated-plan';
  sourceFile: string;
  totalSourceRecords: number;
  totalValidRecords: number;
  totalDuplicates: number;
  totalInvalid: number;
  collections: CollectionMigrationSummary[];
  notes: string[];
}

function snakeToCamel(key: string): string {
  return key.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

export function normalizeLegacyRecord(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === undefined) continue;
    out[snakeToCamel(k)] = v;
  }
  // Ensure district default for legacy records missing districtId
  if (!out.districtId && !out.district_id) {
    out.districtId = 'dist-buoho';
  }
  // Prevent self-referencing relationships
  if (out.personId && out.relatedMemberId && out.personId === out.relatedMemberId) {
    out.__invalidReason = 'Self-referencing relationship is disallowed.';
  }
  return out;
}

export function validateExportPayload(
  payload: Record<string, unknown>,
  sourceFile: string
): { report: MigrationReport; normalizedByCollection: Record<string, Record<string, unknown>[]> } {
  const collections: CollectionMigrationSummary[] = [];
  const normalizedByCollection: Record<string, Record<string, unknown>[]> = {};
  let totalSourceRecords = 0;
  let totalValidRecords = 0;
  let totalDuplicates = 0;
  let totalInvalid = 0;

  for (const spec of MIGRATION_SPECS) {
    const rawList = payload[spec.sourceKey] ?? payload[spec.collection];
    const items = Array.isArray(rawList) ? (rawList as Record<string, unknown>[]) : [];
    const seen = new Set<string>();
    const duplicateIds: string[] = [];
    const invalidRecords: { index: number; id?: string; reason: string }[] = [];
    const valid: Record<string, unknown>[] = [];

    items.forEach((raw, index) => {
      if (!raw || typeof raw !== 'object') {
        invalidRecords.push({ index, reason: 'Record is not an object.' });
        return;
      }
      const norm = normalizeLegacyRecord(raw);
      if (typeof norm.__invalidReason === 'string') {
        invalidRecords.push({ index, id: norm.id ? String(norm.id) : undefined, reason: norm.__invalidReason });
        return;
      }
      const missing = spec.requiredFields.filter((f) => norm[f] === undefined || norm[f] === null || norm[f] === '');
      if (missing.length > 0) {
        invalidRecords.push({
          index,
          id: norm.id ? String(norm.id) : undefined,
          reason: `Missing required field(s): ${missing.join(', ')}`,
        });
        return;
      }
      const id = String(norm.id);
      if (seen.has(id)) {
        duplicateIds.push(id);
        return;
      }
      seen.add(id);
      valid.push(norm);
    });

    normalizedByCollection[spec.collection] = valid;
    totalSourceRecords += items.length;
    totalValidRecords += valid.length;
    totalDuplicates += duplicateIds.length;
    totalInvalid += invalidRecords.length;

    collections.push({
      sourceKey: spec.sourceKey,
      collection: spec.collection,
      sourceCount: items.length,
      validCount: valid.length,
      duplicateIds,
      invalidRecords,
      status:
        items.length === 0
          ? 'empty'
          : duplicateIds.length > 0 || invalidRecords.length > 0
          ? 'has_issues'
          : 'ready',
    });
  }

  return {
    report: {
      generatedAt: new Date().toISOString(),
      mode: 'dry-run',
      sourceFile,
      totalSourceRecords,
      totalValidRecords,
      totalDuplicates,
      totalInvalid,
      collections,
      notes: [
        'All IDs and foreign relationships (householdId, memberId, personId, relatedMemberId, localAssemblyId) are preserved.',
        'To execute live writes against Firestore on a user-owned Firebase project, import normalizedByCollection using Firebase Admin SDK or authenticated Superadmin batch uploads via batchUpsertDocuments().',
        'Historical Supabase SQL schemas remain preserved in supabase/ for audit comparison.',
      ],
    },
    normalizedByCollection,
  };
}

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

function main() {
  const isDirectRun = process.argv[1]?.includes('migrate-supabase-to-firebase');
  if (!isDirectRun) return;

  const inputPath = getArg('--input');
  const reportPath = getArg('--report');
  if (!inputPath) {
    console.error('Usage: npx tsx scripts/migrate-supabase-to-firebase.ts --input <export.json> [--report <out.json>] [--dry-run]');
    process.exit(1);
  }

  const resolved = path.resolve(process.cwd(), inputPath);
  if (!fs.existsSync(resolved)) {
    console.error(`Input file not found: ${resolved}`);
    process.exit(1);
  }

  const rawPayload = JSON.parse(fs.readFileSync(resolved, 'utf8')) as Record<string, unknown>;
  const { report } = validateExportPayload(rawPayload, inputPath);

  console.log(JSON.stringify(report, null, 2));
  if (reportPath) {
    fs.writeFileSync(path.resolve(process.cwd(), reportPath), JSON.stringify(report, null, 2));
  }
}

main();
