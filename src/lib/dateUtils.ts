/**
 * Date helpers for Church Membership Registration Form.
 * UX format: DD/MM/YYYY
 * Storage format: ISO YYYY-MM-DD
 */

export function formatIsoToDmy(iso?: string | null): string {
  if (!iso) return '';
  const trimmed = iso.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (!match) {
    // Already DD/MM/YYYY?
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
    return trimmed;
  }
  const [, yyyy, mm, dd] = match;
  return `${dd}/${mm}/${yyyy}`;
}

export function isValidCalendarDate(day: number, month: number, year: number): boolean {
  if (year < 1850 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

/**
 * Parses DD/MM/YYYY (or ISO YYYY-MM-DD) into ISO YYYY-MM-DD.
 * Returns null if the string is invalid.
 */
export function parseDmyToIso(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return isValidCalendarDate(day, month, year) ? trimmed : null;
  }

  const dmyMatch = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(trimmed);
  if (!dmyMatch) return null;
  const day = Number(dmyMatch[1]);
  const month = Number(dmyMatch[2]);
  const year = Number(dmyMatch[3]);
  if (!isValidCalendarDate(day, month, year)) return null;

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function autoFormatDmyInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isFutureDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return iso > getTodayIso();
}

export function validateDmyDate(
  value: string | undefined | null,
  options?: { disallowFuture?: boolean; label?: string }
): { valid: boolean; iso: string | null; error?: string } {
  const label = options?.label || 'Date';
  if (!value || !value.trim()) {
    return { valid: true, iso: null };
  }
  const iso = parseDmyToIso(value);
  if (!iso) {
    return { valid: false, iso: null, error: `${label} must be a valid date in DD/MM/YYYY format.` };
  }
  if (options?.disallowFuture && isFutureDate(iso)) {
    return { valid: false, iso, error: `${label} cannot be in the future.` };
  }
  return { valid: true, iso };
}

export function computeAgeFromIso(iso?: string | null): number | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  const today = new Date();
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : undefined;
}
