/** Turn generated day labels into the activity for that day. No database imports. */

export function cleanItineraryDayTitle(input: string): string {
  let text = String(input || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return text;

  const parts = text.split(/\s*[—–]\s*|\s+-\s+/);
  if (parts.length > 1 && /focus\s*day/i.test(parts[0])) {
    const activity = parts.slice(1).join(' — ').replace(/\s+/g, ' ').trim();
    if (activity) return activity;
  }

  if (/focus\s*day/i.test(text)) {
    const stripped = text
      .replace(/\bfocus\s*day\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
      .trim();
    if (stripped) return stripped;
  }

  return text;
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
