import { SITE } from '@/lib/collections';

const BRAND = ` | ${SITE.name}`;

/** Document title used by Google and Bing. Never longer than 60 characters. */
export function clampPublicTitle(input: string, max = 60): string {
  let title = String(input || '').replace(/\s+/g, ' ').trim();
  title = title.replace(/\s*[-|–—]\s*Eton Safaris\b(?:,.*)?$/i, '').trim();
  if (!title) title = SITE.name;
  const branded = /eton safaris/i.test(title) ? title : `${title}${BRAND}`;
  if (branded.length <= max) return branded;

  if (!/eton safaris/i.test(title) && BRAND.length < max) {
    const budget = max - BRAND.length;
    let short = title.slice(0, budget).trim();
    const space = short.lastIndexOf(' ');
    if (space >= 12) short = short.slice(0, space).trim();
    const next = `${short}${BRAND}`;
    return next.length <= max ? next : next.slice(0, max).trim();
  }

  let short = branded.slice(0, max).trim();
  const space = short.lastIndexOf(' ');
  if (space >= 20) short = short.slice(0, space).trim();
  return short;
}
