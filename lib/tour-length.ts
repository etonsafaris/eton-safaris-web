import { pickNumber, pickString } from '@/lib/data';
import type { RecordRow } from '@/lib/types';

export function durationBounds(range: string): { min: number; max: number } | null {
  const value = String(range || '').trim();
  if (value === '1-3') return { min: 1, max: 3 };
  if (value === '1-5') return { min: 1, max: 5 };
  if (value === '4-7') return { min: 4, max: 7 };
  if (value === '6-9') return { min: 6, max: 9 };
  if (value === '8-14') return { min: 8, max: 14 };
  if (value === '10-14') return { min: 10, max: 14 };
  if (value === '15+' || value === '15-99') return { min: 15, max: 60 };
  return null;
}

export function tourLengthDays(record: RecordRow): number {
  const numeric = pickNumber(record, ['duration_days', 'days', 'duration']);
  if (numeric > 0 && numeric < 90) return numeric;
  const label = pickString(record, ['duration_label', 'duration_text', 'title']);
  const match = label.match(/(\d{1,2})\s*-?\s*days?\b/i);
  return match ? Number(match[1]) : 0;
}

export function durationSql(range: string, firstParam: number): { sql: string; values: number[] } | null {
  const bounds = durationBounds(range);
  if (!bounds) return null;
  const min = `$${firstParam}`;
  const max = `$${firstParam + 1}`;
  return {
    sql: `(COALESCE(duration_days, 0) BETWEEN ${min} AND ${max} OR (COALESCE(duration_days, 0) = 0 AND (COALESCE(NULLIF(substring(COALESCE(duration_label, '') from '([0-9]{1,2})'), ''), '0')::int BETWEEN ${min} AND ${max} OR COALESCE(NULLIF(substring(COALESCE(title, '') from '([0-9]{1,2})[[:space:]]*-?[[:space:]]*[Dd]ay'), ''), '0')::int BETWEEN ${min} AND ${max})))`,
    values: [bounds.min, bounds.max],
  };
}
