import { ChurchOfficer, WelfareContribution, WelfareEvent, WelfareEventType } from '../types/chms';

export interface ExtractedWelfareResult {
  eventType: WelfareEventType;
  recipient: string;
  declaredTotal: number | null;
  calculatedTotal: number;
  reconciled: boolean;
  difference: number;
  paymentInfo: string;
  contributions: WelfareContribution[];
  rawText: string;
}

// Normalize names for fuzzy matching against officer directory
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(ps|pastor|eld|elder|dns|deaconess|dcn|deacon|bro|brother|sis|sister|mrs|mr|dr|rev)\b\.?/gi, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

// Find officer match in the church officer directory
export function matchOfficer(
  contributorName: string,
  officers: ChurchOfficer[]
): {
  matchedOfficer?: ChurchOfficer;
  matchStatus: 'MATCHED' | 'JOINT' | 'UNMATCHED';
} {
  const isJoint = /\b(&|and)\b/i.test(contributorName);
  const normalizedInput = normalizeName(contributorName);

  if (!normalizedInput) {
    return { matchStatus: isJoint ? 'JOINT' : 'UNMATCHED' };
  }

  // Exact or high-confidence match
  for (const officer of officers) {
    const normalizedOfficer = normalizeName(officer.fullName);
    if (
      normalizedOfficer === normalizedInput ||
      normalizedInput.includes(normalizedOfficer) ||
      normalizedOfficer.includes(normalizedInput)
    ) {
      return {
        matchedOfficer: officer,
        matchStatus: isJoint ? 'JOINT' : 'MATCHED',
      };
    }
  }

  // Check last name / first name tokens
  const inputTokens = normalizedInput.split(' ').filter((t) => t.length > 2);
  for (const officer of officers) {
    const officerTokens = normalizeName(officer.fullName).split(' ').filter((t) => t.length > 2);
    const commonTokens = inputTokens.filter((t) => officerTokens.includes(t));
    if (commonTokens.length >= 2 || (officerTokens.length === 1 && commonTokens.length === 1)) {
      return {
        matchedOfficer: officer,
        matchStatus: isJoint ? 'JOINT' : 'MATCHED',
      };
    }
  }

  return { matchStatus: isJoint ? 'JOINT' : 'UNMATCHED' };
}

// Local smart parser for WhatsApp welfare messages
export function parseWhatsAppLocally(
  text: string,
  officers: ChurchOfficer[]
): ExtractedWelfareResult {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);

  // 1. Detect event type
  let eventType: WelfareEventType = 'Other';
  const textUpper = text.toUpperCase();
  if (textUpper.includes('RETIREMENT')) eventType = 'Retirement';
  else if (textUpper.includes('BEREAVEMENT')) eventType = 'Bereavement';
  else if (textUpper.includes('WEDDING')) eventType = 'Wedding';
  else if (textUpper.includes('MEDICAL')) eventType = 'Medical Support';
  else if (textUpper.includes('EMERGENCY')) eventType = 'Emergency Support';
  else if (textUpper.includes('APPRECIATION')) eventType = 'Appreciation';
  else if (textUpper.includes('BIRTHDAY')) eventType = 'Birthday';
  else if (textUpper.includes('FUNERAL')) eventType = 'Funeral';
  else if (textUpper.includes('TRANSFER')) eventType = 'Transfer';

  // 2. Detect recipient
  let recipient = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^recipient[:\s]*/i.test(line)) {
      recipient = line.replace(/^recipient[:\s]*/i, '').trim();
      if (!recipient && i + 1 < lines.length) {
        recipient = lines[i + 1].trim();
      }
      break;
    }
  }

  // 3. Detect declared total
  let declaredTotal: number | null = null;
  const totalMatch = text.match(/total[:\s]*(?:gh[c₵]?\.?)?\s*([0-9,]+(?:\.[0-9]{2})?)/i);
  if (totalMatch && totalMatch[1]) {
    declaredTotal = parseFloat(totalMatch[1].replace(/,/g, ''));
  }

  // 4. Detect payment info
  let paymentInfo = '';
  const momoMatch = text.match(/(?:momo|mobile\s*money|contact|number)[:\s]*([0-9\s-]+)/i);
  const nameMatch = text.match(/(?:name|account)[:\s]*([^\n]+)/i);
  if (momoMatch) {
    paymentInfo = `MoMo: ${momoMatch[1].trim()}`;
    if (nameMatch) {
      paymentInfo += ` - ${nameMatch[1].trim()}`;
    }
  }

  // 5. Extract contributions line by line
  const contributions: WelfareContribution[] = [];
  const contributionLineRegex = /^(?:[0-9]+[.)\s]+)?(.+?)(?:[-—–=:]+|(?:(?:gh[c₵]?\.?)\s*))(?:\s*gh[c₵]?\.?\s*)?([0-9,]+(?:\.[0-9]{2})?)\s*$/i;

  for (const line of lines) {
    // Skip headers and metadata lines
    if (
      /^officers welfare/i.test(line) ||
      /^recipient/i.test(line) ||
      /^contributions/i.test(line) ||
      /^total/i.test(line) ||
      /^momo/i.test(line) ||
      /^name:/i.test(line) ||
      line.toLowerCase() === recipient.toLowerCase()
    ) {
      continue;
    }

    const match = line.match(contributionLineRegex);
    if (match) {
      const rawName = match[1].trim().replace(/^[0-9]+[.)\s]*/, '');
      const rawAmount = parseFloat(match[2].replace(/,/g, ''));

      if (rawName && !isNaN(rawAmount) && rawAmount > 0) {
        const isJoint = /\b(&|and)\b/i.test(rawName);
        const { matchedOfficer, matchStatus } = matchOfficer(rawName, officers);

        contributions.push({
          id: `wc-extract-${Date.now()}-${contributions.length}`,
          welfareEventId: '',
          rawLine: line,
          contributorName: rawName,
          matchedOfficerId: matchedOfficer?.id,
          matchedOfficerName: matchedOfficer?.fullName,
          matchedLocalAssembly: matchedOfficer?.localAssemblyName,
          matchStatus,
          amount: rawAmount,
          isJoint,
          paymentStatus: 'Declared',
          notes: isJoint ? 'Joint contribution recorded as single entry' : undefined,
        });
      }
    }
  }

  // Calculate sum of extracted rows
  const calculatedTotal = contributions.reduce((sum, c) => sum + c.amount, 0);
  const reconciled = declaredTotal !== null ? Math.abs(calculatedTotal - declaredTotal) < 0.01 : false;
  const difference = declaredTotal !== null ? calculatedTotal - declaredTotal : 0;

  return {
    eventType,
    recipient: recipient || 'General Welfare Beneficiary',
    declaredTotal,
    calculatedTotal,
    reconciled,
    difference,
    paymentInfo: paymentInfo || 'District MoMo Account',
    contributions,
    rawText: text,
  };
}

// Master extraction function that tries Gemini API via proxy and falls back gracefully
export async function extractWelfareContributions(
  text: string,
  officers: ChurchOfficer[]
): Promise<ExtractedWelfareResult> {
  try {
    const res = await fetch('/api/extract-welfare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        const contributions: WelfareContribution[] = (d.contributions || []).map(
          (c: any, idx: number) => {
            const { matchedOfficer, matchStatus } = matchOfficer(c.contributorName, officers);
            return {
              id: `wc-gemini-${Date.now()}-${idx}`,
              welfareEventId: '',
              rawLine: c.rawLine || `${c.contributorName} — ${c.amount}`,
              contributorName: c.contributorName,
              matchedOfficerId: matchedOfficer?.id,
              matchedOfficerName: matchedOfficer?.fullName,
              matchedLocalAssembly: matchedOfficer?.localAssemblyName,
              matchStatus: c.isJoint ? 'JOINT' : matchStatus,
              amount: Number(c.amount) || 0,
              isJoint: Boolean(c.isJoint),
              paymentStatus: 'Declared',
              notes: c.notes || (c.isJoint ? 'Joint pastoral contribution' : undefined),
            };
          }
        );

        const calculatedTotal = contributions.reduce((sum, c) => sum + c.amount, 0);
        const declaredTotal = typeof d.declaredTotal === 'number' ? d.declaredTotal : null;
        const reconciled = declaredTotal !== null ? Math.abs(calculatedTotal - declaredTotal) < 0.01 : false;
        const difference = declaredTotal !== null ? calculatedTotal - declaredTotal : 0;

        return {
          eventType: d.eventType || 'Other',
          recipient: d.recipient || 'Officer Welfare Recipient',
          declaredTotal,
          calculatedTotal,
          reconciled,
          difference,
          paymentInfo: d.paymentInfo || 'District MoMo Account',
          contributions,
          rawText: text,
        };
      }
    }
  } catch (e) {
    console.info('Backend extraction unavailable, using built-in rule parser:', e);
  }

  // Graceful fallback to regex parser
  return parseWhatsAppLocally(text, officers);
}
