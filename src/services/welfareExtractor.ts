import { ChurchOfficer, WelfareContribution, WelfareEventType } from '../types/chms';

export interface ExtractionResult {
  eventType: WelfareEventType;
  recipient: string;
  declaredTotal: number | null;
  calculatedTotal: number;
  reconciled: boolean;
  difference: number;
  paymentInfo: string;
  contributions: WelfareContribution[];
  duplicateCount: number;
  engineUsed: 'ai' | 'local-rules';
}

const normalizeName = (s: string) =>
  s
    .replace(/\u0430/g, 'a')
    .toLowerCase()
    .replace(/\b(ps|pastor|eld|elder|dcn|deacon|dns|deaconess|mrs|mr|bro|sis)\.?/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function matchOfficerByName(
  contributorName: string,
  officers: ChurchOfficer[]
): { matchStatus: 'MATCHED' | 'JOINT' | 'UNMATCHED'; officer?: ChurchOfficer; isJoint: boolean } {
  const isJoint = /\s(&|and|\+)\s/i.test(contributorName);
  if (isJoint) {
    return { matchStatus: 'JOINT', isJoint: true };
  }

  const target = normalizeName(contributorName);
  if (!target || target.length < 3) {
    return { matchStatus: 'UNMATCHED', isJoint: false };
  }

  // 1. Exact normalized match
  const exact = officers.find((o) => normalizeName(o.fullName) === target);
  if (exact) return { matchStatus: 'MATCHED', officer: exact, isJoint: false };

  // 2. Token overlap (require all target tokens when >= 2 tokens)
  const targetTokens = target.split(' ').filter((t) => t.length >= 2);
  if (targetTokens.length >= 2) {
    const tokenMatch = officers.find((o) => {
      const oTokens = normalizeName(o.fullName).split(' ');
      return targetTokens.every((t) => oTokens.includes(t));
    });
    if (tokenMatch) return { matchStatus: 'MATCHED', officer: tokenMatch, isJoint: false };
  }

  // 3. Unique substring fallback (only if unambiguous single officer match)
  const candidates = officers.filter((o) => {
    const norm = normalizeName(o.fullName);
    return norm.includes(target) || target.includes(norm);
  });
  if (candidates.length === 1) {
    return { matchStatus: 'MATCHED', officer: candidates[0], isJoint: false };
  }

  return { matchStatus: 'UNMATCHED', isJoint: false };
}

function detectEventType(text: string): WelfareEventType {
  const lower = text.toLowerCase();
  if (lower.includes('retire')) return 'Retirement';
  if (lower.includes('bereave')) return 'Bereavement';
  if (lower.includes('funeral') || lower.includes('burial')) return 'Funeral';
  if (lower.includes('wedding') || lower.includes('marriage')) return 'Wedding';
  if (lower.includes('medical') || lower.includes('hospital') || lower.includes('sick')) return 'Medical Support';
  if (lower.includes('emergency')) return 'Emergency Support';
  if (lower.includes('appreciation') || lower.includes('farewell')) return 'Appreciation';
  if (lower.includes('birthday')) return 'Birthday';
  if (lower.includes('transfer')) return 'Transfer';
  return 'Other';
}

export function extractWelfareLocally(
  rawText: string,
  eventId: string,
  officers: ChurchOfficer[]
): ExtractionResult {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let recipient = '';
  let declaredTotal: number | null = null;
  let paymentInfo = '';
  const contributions: WelfareContribution[] = [];

  for (const line of lines) {
    // Check declared total (NEVER invent if missing)
    const totalMatch = line.match(/^(?:declared\s+)?total\s*[:=-]?\s*(?:gh[₵¢]|ghs|cedis|\$|£|€)?\s*([\d,]+(?:\.\d{1,2})?)/i);
    if (totalMatch) {
      declaredTotal = parseFloat(totalMatch[1].replace(/,/g, ''));
      continue;
    }

    // Check payment info
    if (/(momo|mobile money|account|bank|pay to|merchant)/i.test(line)) {
      paymentInfo = line.replace(/^(payment|pay|momo)\s*[:=-]?\s*/i, '').trim() || line;
      continue;
    }

    // Check recipient / event line
    const eventMatch = line.match(/^(?:event|for|in honor of|in honour of|recipient)\s*[:=-]\s*(.+)/i);
    if (eventMatch) {
      recipient = eventMatch[1].trim();
      continue;
    }

    // Parse contribution lines (e.g. "1. Eld. Evans Kusi Worae - 100" or "Dcn. Paul - GH₵50")
    const entryMatch = line.match(/^(?:\d+[.)]\s*)?(.+?)\s*[-–:=]+\s*(?:gh[₵¢]|ghs|\$|£|€)?\s*([\d,]+(?:\.\d{1,2})?)(?:\s*(?:cedis|ghs|paid|received))?$/i);
    if (entryMatch) {
      const contributorName = entryMatch[1].replace(/^[-•*]\s*/, '').trim();
      const amount = parseFloat(entryMatch[2].replace(/,/g, ''));
      if (contributorName && !Number.isNaN(amount) && amount > 0 && !/^(total|sum|balance)/i.test(contributorName)) {
        const match = matchOfficerByName(contributorName, officers);
        contributions.push({
          id: `wc-${Math.random().toString(36).slice(2, 10)}`,
          welfareEventId: eventId,
          rawLine: line,
          contributorName,
          matchedOfficerId: match.officer?.id,
          matchedOfficerName: match.officer?.fullName,
          matchedLocalAssembly: match.officer?.localAssemblyName,
          matchStatus: match.matchStatus,
          amount,
          isJoint: match.isJoint,
          paymentStatus: 'Declared',
        });
      }
    }
  }

  return finalizeExtraction(
    detectEventType(rawText),
    recipient,
    declaredTotal,
    paymentInfo,
    contributions,
    'local-rules'
  );
}

function finalizeExtraction(
  eventType: WelfareEventType,
  recipient: string,
  declaredTotal: number | null,
  paymentInfo: string,
  contributions: WelfareContribution[],
  engineUsed: 'ai' | 'local-rules'
): ExtractionResult {
  // Flag potential duplicates without deleting them
  const seen = new Map<string, number>();
  let duplicateCount = 0;
  const annotated = contributions.map((c) => {
    const key = `${normalizeName(c.contributorName)}:${c.amount}`;
    const count = (seen.get(key) || 0) + 1;
    seen.set(key, count);
    if (count > 1) {
      duplicateCount += 1;
      return { ...c, isDuplicateWarning: true };
    }
    return { ...c, isDuplicateWarning: false };
  });

  const calculatedTotal = annotated.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const difference = declaredTotal !== null ? Number((calculatedTotal - declaredTotal).toFixed(2)) : 0;
  const reconciled = declaredTotal !== null && Math.abs(difference) < 0.01;

  return {
    eventType,
    recipient,
    declaredTotal,
    calculatedTotal,
    reconciled,
    difference,
    paymentInfo,
    contributions: annotated,
    duplicateCount,
    engineUsed,
  };
}

export async function extractWelfareMessage(
  rawText: string,
  eventId: string,
  officers: ChurchOfficer[]
): Promise<ExtractionResult> {
  try {
    const res = await fetch('/api/extract-welfare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: rawText }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data && Array.isArray(json.data.contributions)) {
        const mapped: WelfareContribution[] = json.data.contributions.map(
          (item: { rawLine?: string; contributorName?: string; amount?: number; isJoint?: boolean; notes?: string }) => {
            const name = String(item.contributorName || '').trim();
            const match = matchOfficerByName(name, officers);
            const isJoint = Boolean(item.isJoint) || match.isJoint;
            return {
              id: `wc-${Math.random().toString(36).slice(2, 10)}`,
              welfareEventId: eventId,
              rawLine: String(item.rawLine || name),
              contributorName: name,
              matchedOfficerId: isJoint ? undefined : match.officer?.id,
              matchedOfficerName: isJoint ? undefined : match.officer?.fullName,
              matchedLocalAssembly: isJoint ? undefined : match.officer?.localAssemblyName,
              matchStatus: isJoint ? 'JOINT' : match.matchStatus,
              amount: Number(item.amount || 0),
              isJoint,
              paymentStatus: 'Declared',
              notes: item.notes,
            };
          }
        );

        const declaredRaw = json.data.declaredTotal;
        const declaredTotal =
          declaredRaw !== null && declaredRaw !== undefined && !Number.isNaN(Number(declaredRaw))
            ? Number(declaredRaw)
            : null;

        return finalizeExtraction(
          (json.data.eventType as WelfareEventType) || detectEventType(rawText),
          String(json.data.recipient || ''),
          declaredTotal,
          String(json.data.paymentInfo || ''),
          mapped,
          'ai'
        );
      }
    }
  } catch {
    // Fall back to deterministic local rules
  }
  return extractWelfareLocally(rawText, eventId, officers);
}
