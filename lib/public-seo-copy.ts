import { getRecordTitle, pickNumber, pickString } from '@/lib/data';
import type { RecordRow } from '@/lib/types';

const FILLER = new Set([
  'price',
  'prices',
  'focus',
  'across',
  'guided',
  'time',
  'package',
  'itinerary',
  'itineraries',
  'experience',
  'tour',
  'tours',
  'safari',
  'safaris',
  'trip',
  'trips',
  'in',
  'on',
  'the',
  'a',
  'an',
  'and',
  'with',
  'for',
  'of',
  'to',
]);

/** Machine-written labels repeat "focus", "guided time", and "prices". */
export function isStuffedTourLabel(input: string): boolean {
  return /\b(focus|guided\s+time|prices?|across)\b/i.test(input || '');
}

export function isWeakPublicDescription(text: string): boolean {
  const value = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (value.length < 40) return true;
  const lower = value.toLowerCase();
  if (/premier (expedition company|tours and travel)/.test(lower)) return true;
  if (lower.includes('tailor-made luxury expeditions')) return true;
  if (lower.includes('curating immersive gorilla')) return true;
  const words = lower.split(' ').filter(Boolean);
  const skip = new Set(['the', 'a', 'an', 'of', 'and', 'to', 'in', 'on', 'for', 'with', 'this', 'that']);
  const seen = new Set<string>();
  for (let i = 0; i < words.length - 2; i += 1) {
    if (skip.has(words[i])) continue;
    const gram = words.slice(i, i + 3).join(' ');
    if (seen.has(gram)) return true;
    seen.add(gram);
  }
  return false;
}

function titleCaseWord(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/** Full heading visitors should read, without the repeated filler words. */
export function readableTourName(input: string): string {
  const source = String(input || '').replace(/\s+/g, ' ').trim();
  if (!source) return 'Safari';
  const hyphenSlug = source.includes('-') && !source.includes(' ');
  if (!isStuffedTourLabel(source) && !hyphenSlug) return source;

  let text = source.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const day = text.match(/^(\d+)\s*day\b/i);
  text = text.replace(/^\d+\s*day\b/i, '');
  const seen = new Set<string>();
  const places: string[] = [];
  for (const word of text.split(' ')) {
    if (!word || FILLER.has(word.toLowerCase())) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    places.push(titleCaseWord(word));
  }
  const days = day ? `${day[1]}-Day` : '';
  return [days, places.join(' '), 'Safari'].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

/** Search-result title: one duration and the distinguishing park, within about 46 characters. */
export function shortTourTitle(input: string): string {
  const full = readableTourName(input);
  if (!isStuffedTourLabel(input) && full.length <= 46) return full;
  const days = full.match(/^(\d+-Day)/)?.[1] || '';
  const parks = [...full.matchAll(/([A-Z][a-z']+(?:\s+[A-Z][a-z']+){0,3})\s+National\s+(?:Park|Reserve)/g)];
  const park = parks.length ? parks[parks.length - 1][1] : '';
  if (days && park) {
    const tight = `${days} ${park} Safari`;
    if (tight.length <= 46) return tight;
  }
  if (full.length <= 46) return full;
  const words = full.replace(/\s+Safari$/i, '').split(' ');
  let acc = '';
  for (const word of words) {
    const next = `${acc} ${word}`.trim();
    if (`${next} Safari`.length > 46) break;
    acc = next;
  }
  return `${acc || full} Safari`.replace(/\s+Safari\s+Safari$/i, ' Safari').trim();
}

export function publicTourHeading(record: RecordRow | null | undefined): string {
  if (!record) return 'Safari';
  return readableTourName(getRecordTitle(record));
}

export function tourMetaDescription(record: RecordRow): string {
  const heading = readableTourName(getRecordTitle(record));
  const country = pickString(record, ['country']);
  const days = pickNumber(record, ['duration_days', 'days', 'duration']);
  const dayLabel = days > 0 ? `${days}-day` : heading.match(/^\d+-Day/i)?.[0]?.toLowerCase() || 'Private';
  const where = country ? ` in ${country}` : '';
  const text = `${heading} with Eton Safaris${where}. ${dayLabel} route with lodges, transfers, and park time arranged for your group.`;
  return text.length <= 160 ? text : `${text.slice(0, 157).trim()}…`;
}

export function publicTourBlurb(record: RecordRow): string {
  const stored = pickString(record, ['excerpt', 'summary', 'tagline', 'description']);
  if (stored && !isWeakPublicDescription(stored)) {
    const plain = stored.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return plain.length <= 180 ? plain : `${plain.slice(0, 177).trim()}…`;
  }
  return tourMetaDescription(record);
}

export function categorySeoTitle(name: string, country: string): string {
  let clean = String(name || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) clean = 'Safari';
  const hasCountry = Boolean(country) && clean.toLowerCase().includes(country.toLowerCase());
  if (!/safari/i.test(clean)) clean = `${clean} Safaris`;
  if (!hasCountry && country) clean = `${clean} in ${country}`;
  return clean
    .replace(/\bsafaris?\s+safaris?\b/gi, 'Safaris')
    .replace(/\s+in\s+([A-Za-z]+)\s+in\s+\1\b/gi, ' in $1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function polishPublicDescription(primary: string, fallback: string): string {
  const backup = String(fallback || '').replace(/\s+/g, ' ').trim();
  const candidate = !isWeakPublicDescription(primary) ? String(primary || '') : backup || String(primary || '');
  const value = candidate.replace(/\s+/g, ' ').trim();
  if (value.length <= 160) return value;
  const cut = value.slice(0, 157).replace(/\s+\S*$/, '').trim();
  return cut.endsWith('…') ? cut : `${cut}…`;
}
