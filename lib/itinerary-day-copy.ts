/** Day labels with no database imports. Keep the activity, not the repeated park name. */

const PLACE_TAIL =
  /^(?:[\w'.-]+\s+){1,8}?(?:national\s+park|national\s+reserve|game\s+reserve|wildlife\s+reserve|forest\s+reserve|conservation\s+area|conservancy|game\s+park)\s+/i;

const SMALL_WORDS = new Set(['a', 'an', 'and', 'of', 'the', 'to', 'via', 'for', 'in', 'on', 'at']);

function titleCaseActivity(input: string): string {
  const words = input.split(' ').filter(Boolean);
  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

/** "Kidepo Valley National Park crater lake hike" -> "Crater Lake Hike". */
export function cleanItineraryDayTitle(input: string): string {
  let text = String(input || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return text;

  const parts = text.split(/\s*[—–]\s*|\s+-\s+/);
  if (parts.length > 1 && /focus\s*day/i.test(parts[0])) {
    text = parts.slice(1).join(' ').trim();
  }

  text = text.replace(/\bfocus\s*day\b/gi, ' ').replace(/\s+/g, ' ').trim();

  if (/^arrival\b/i.test(text)) return 'Arrival and orientation';
  if (/\bdeparture\b/i.test(text) || /\bfinal activity\b/i.test(text)) return 'Departure';

  let previous = '';
  while (text && text !== previous) {
    previous = text;
    text = text.replace(PLACE_TAIL, '').trim();
  }

  text = text.replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').trim();
  if (!text) return 'Safari activity';
  return titleCaseActivity(text);
}

export function cleanItineraryDayDescription(input: string): string {
  let text = String(input || '');
  if (!text.trim()) return text;
  text = text.replace(/\bfocus\s*day\b/gi, '');
  text = text.replace(/\bthe focus shifts to\b/gi, 'you continue to');
  text = text.replace(/\bfocusing patiently on\b/gi, 'time spent on');
  text = text.replace(/\bguided time in\b/gi, 'time in');
  text = text.replace(/[ \t]{2,}/g, ' ');
  text = text.replace(/\s+([,.])/g, '$1');
  return text.trim();
}

const REPEAT_TIMES = ['Morning', 'Midday', 'Afternoon', 'Evening'];

function detailFromDescription(description: string): string {
  const plain = description.replace(/<[^>]+>/g, ' ').toLowerCase();
  const hints = ['Sunrise', 'Morning', 'Midday', 'Afternoon', 'Sunset', 'Evening'];
  const found = hints.find((hint) => plain.includes(hint.toLowerCase()));
  return found || '';
}

/** Same activity on two days gets a different leading word so the days do not read alike. */
export function uniqueDayTitles<T extends { title?: string; description?: string }>(days: T[]): T[] {
  const counts = new Map<string, number>();
  return days.map((day) => {
    const title = cleanItineraryDayTitle(day.title || '');
    const key = title.toLowerCase();
    const seen = counts.get(key) || 0;
    counts.set(key, seen + 1);
    if (!title || seen === 0) {
      return { ...day, title, description: day.description ? cleanItineraryDayDescription(day.description) : day.description };
    }
    const fromCopy = detailFromDescription(day.description || '');
    const lead = fromCopy && !title.toLowerCase().startsWith(fromCopy.toLowerCase())
      ? fromCopy
      : REPEAT_TIMES[seen % REPEAT_TIMES.length];
    return {
      ...day,
      title: `${lead} ${title}`,
      description: day.description ? cleanItineraryDayDescription(day.description) : day.description,
    };
  });
}
