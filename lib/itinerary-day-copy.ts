/** Public tour wording with no database imports. Safe for client components. */

const PLACE_LEAD =
  /^((?:[\w'.-]+\s+){1,8}?(?:national\s+park|national\s+reserve|game\s+reserve|wildlife\s+reserve|forest\s+reserve|conservation\s+area|conservancy|game\s+park))\b/i;

const PLACE_TAIL =
  /^(?:[\w'.-]+\s+){1,8}?(?:national\s+park|national\s+reserve|game\s+reserve|wildlife\s+reserve|forest\s+reserve|conservation\s+area|conservancy|game\s+park)\s+/i;

const PLACE_IN_COPY =
  /\b(?:in|around|toward|towards|at|through)\s+((?:[A-Z][\w'.-]*\s+){0,6}?(?:National\s+Park|National\s+Reserve|Game\s+Reserve|Wildlife\s+Reserve|Forest\s+Reserve|Conservation\s+Area|Conservancy|Game\s+Park))/;

const TEMPLATE =
  /\b(focus\s*day|search clarity|on-page|guided time in|dedicated time in|the focus shifts|focusing patiently|signature activity|for travelers seeking|usable day-by-day|scannability|conservation notes|sets the tone|privately guided departure|crafted for travelers|clear, paced safari)\b/i;

const SMALL_WORDS = new Set(['a', 'an', 'and', 'of', 'the', 'to', 'via', 'for', 'in', 'on', 'at']);
const SKIP_ACTIVITY_WORDS = new Set([
  'morning',
  'midday',
  'afternoon',
  'evening',
  'sunrise',
  'sunset',
  'safari',
  'activity',
  'national',
  'park',
  'with',
  'from',
  'your',
  'day',
]);

const OPENERS = [
  'After breakfast you meet your driver-guide and set off.',
  'You leave the lodge early, while the air is still cool.',
  'The morning starts with a short briefing, then you head out.',
  'Once you have eaten, the day’s outing begins.',
  'You take a packed breakfast and start while the light is low.',
  'After coffee at the lodge, your guide leads the morning plan.',
  'You set out after breakfast with the day’s route already agreed.',
  'The day begins at the lodge gate, with your guide in the lead.',
];

const CLOSERS = [
  'You are back in good time for a shower, dinner, and overnight',
  'The rest of the evening is quiet at the lodge after dinner and overnight',
  'You return before dusk for dinner and overnight',
  'There is time to rest before dinner and overnight',
];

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

function seedFrom(parts: string[]): number {
  let n = 2166136261;
  const text = parts.join('|').toLowerCase();
  for (let i = 0; i < text.length; i += 1) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return n >>> 0;
}

function pick<T>(list: T[], seed: number, salt: number): T {
  return list[(seed + salt) % list.length];
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function plainText(input: string): string {
  return String(input || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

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

function titleCaseWord(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/** Full heading visitors should read, without the repeated filler words. */
export function readableTourName(input: string): string {
  const source = String(input || '').replace(/\s+/g, ' ').trim();
  if (!source) return 'Safari';
  const stuffed = /\b(focus|guided\s+time|prices?|across)\b/i.test(source);
  const hyphenSlug = source.includes('-') && !source.includes(' ');
  if (!stuffed && !hyphenSlug) return source;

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

function extractPlace(title: string, description: string): string {
  const fromTitle = plainText(title).match(PLACE_LEAD);
  if (fromTitle) return titleCaseActivity(fromTitle[1]);
  const fromCopy = plainText(description).match(PLACE_IN_COPY);
  if (fromCopy) return titleCaseActivity(fromCopy[1]);
  return '';
}

function lodgeName(day: { accommodationPlan?: string; accommodation_plan?: string }): string {
  const stay = plainText(day.accommodationPlan || day.accommodation_plan || '');
  if (!stay || /no accommodation|day room|en route/i.test(stay)) return '';
  return stay.replace(/\s+or equivalent.*/i, '').trim();
}

function activityWords(title: string): string[] {
  return title
    .toLowerCase()
    .split(/[^a-z0-9']+/)
    .filter((word) => word.length > 3 && !SKIP_ACTIVITY_WORDS.has(word));
}

function descriptionMatchesDay(description: string, title: string): boolean {
  const plain = plainText(description);
  if (!plain || TEMPLATE.test(plain)) return false;
  if (plain.length < 140) return false;
  const words = activityWords(title);
  if (!words.length) return true;
  const lower = plain.toLowerCase();
  return words.some((word) => lower.includes(word));
}

function sceneFor(activity: string, place: string, seed: number): string {
  const name = activity.toLowerCase();
  const where = place ? ` in ${place}` : ' on the route';
  const ground = place || 'the area';

  if (/gorilla/.test(name)) {
    return `At the park headquarters you join a ranger briefing, then walk into the forest${where}. The trek can take most of the morning. When a habituated gorilla family is found, you have one hour with them as they feed, rest, and move through the undergrowth.`;
  }
  if (/chimp/.test(name)) {
    return `After a briefing you follow the guide into the forest${where} and listen for chimpanzee calls. The search can last several hours before you spend time with a habituated group in the trees.`;
  }
  if (/balloon/.test(name)) {
    return `You leave before dawn for a balloon flight over the plains${where}. After landing, breakfast is served in the bush, and the rest of the morning is free back at the lodge.`;
  }
  if (/boat|cruise|canoe|dhow|kayak/.test(name)) {
    return `You go out by boat for ${name}${where}. The channel is scanned for hippos, crocodiles, waterbirds, and animals coming down to drink.`;
  }
  if (/village|cultural|community|maasai|masaai/.test(name)) {
    return `The visit is built around ${name}${where}. Your guide introduces the household, the crafts, and the way the day is organised, and there is time to ask questions.`;
  }
  if (/bird/.test(name)) {
    return `With a birding guide you spend the session on ${name}${where}, moving between water, woodland, and open ground as the light changes.`;
  }
  if (/rhino|track/.test(name)) {
    return `You join a ranger patrol for ${name}${where}, reading tracks on foot and keeping a quiet distance once the animals are in sight.`;
  }
  if (/migration/.test(name)) {
    return `The outing follows ${name}${where}. Herds on the move set the route, and your guide watches the predators that stay close to them.`;
  }
  if (/beach|coast|snorkel|dhow/.test(name)) {
    return `The pace eases for ${name}${where}. You have the shoreline and a long lunch before the transfer back to your room.`;
  }
  if (/crater|hike|trek|walk|hiking|trail/.test(name)) {
    const views = [
      `The path climbs in short stages, with stops for the view across ${ground}.`,
      `You walk at an easy pace, pausing where the trail opens onto ${ground}.`,
      `The guide sets a steady pace and points out birds and plants along the way through ${ground}.`,
    ];
    return `You set out on foot for ${name}${where}. ${pick(views, seed, 3)}`;
  }
  if (/sundowner|sunset/.test(name)) {
    return `Late in the day you stop for ${name}${where}, with a wide view over the country you have been crossing.`;
  }
  if (/game|drive|wildlife|photographic|photography|plains/.test(name)) {
    const sightings = [
      `The route follows fresh tracks, with time to sit with elephants, antelope, and any cats the morning produces.`,
      `Stops are made for the animals in front of you, rather than rushing between viewpoints.`,
      `Your guide reads the tracks and the light, and holds the vehicle when something is worth watching.`,
    ];
    return `You head out with your driver-guide for ${name}${where}. ${pick(sightings, seed, 5)}`;
  }
  const general = [
    `Your guide keeps the timing around the best light and leaves the rest of the day unhurried.`,
    `The pace stays private, with room to linger when the activity is going well.`,
    `Nothing else is stacked on top of this outing, so the morning belongs to it.`,
  ];
  return `The plan for today is ${name}${where}. ${pick(general, seed, 7)}`;
}

function overnightLine(lodge: string, seed: number): string {
  const closer = pick(CLOSERS, seed, 11);
  if (!lodge) return `${closer}.`;
  return `${closer} at ${lodge}.`;
}

function writeDayDescription(options: {
  title: string;
  place: string;
  lodge: string;
  index: number;
  total: number;
}): string {
  const { title, place, lodge, index, total } = options;
  const seed = seedFrom([title, place, String(index), String(total)]);
  const last = index === total - 1;
  const first = index === 0;
  const where = place ? ` toward ${place}` : '';
  const ground = place || 'the lodge';

  if (/^arrival\b/i.test(title) || (first && /orientation|transfer/i.test(title))) {
    const arrivals = [
      `Your driver-guide meets you on arrival and the road transfer begins${where}. Along the way there is a briefing on the days ahead, the lodge, and what to pack for the first outing.`,
      `You are collected on arrival and driven${where}. The journey is used to talk through the route, meal times, and the first activity, so the safari starts without a rush.`,
      `After pickup, the transfer${where || ' to the first lodge'} settles you into the trip. Your guide explains the next morning and leaves the rest of the drive for the country you are crossing.`,
    ];
    return `<p>${escapeHtml(`${pick(arrivals, seed, 1)} On arrival you check in. ${overnightLine(lodge, seed)}`)}</p>`;
  }

  if (/\bdeparture\b/i.test(title) || (last && /final activity/i.test(title))) {
    const departures = [
      `After breakfast you check out and begin the drive back${place ? ` from ${place}` : ''}. The timing is set around your onward connection, with a short stop if the road allows.`,
      `You leave the lodge after breakfast and travel out${place ? ` of ${place}` : ''}. Your guide keeps the drop-off on time for the flight, border, or hotel that ends the safari.`,
      `The last morning is a straightforward departure${place ? ` from ${place}` : ''}. Breakfast is at the lodge, then the vehicle takes you to your onward point.`,
    ];
    return `<p>${escapeHtml(pick(departures, seed, 2))}</p>`;
  }

  const body = `${pick(OPENERS, seed, index)} ${sceneFor(title, place, seed)} ${overnightLine(lodge, seed)}`;
  return `<p>${escapeHtml(body)}</p>`;
}

/** "Kidepo Valley National Park crater lake hike" -> "Crater Lake Hike". */
export function cleanItineraryDayTitle(input: string): string {
  let text = plainText(input);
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
  const plain = plainText(description).toLowerCase();
  const hints = ['Sunrise', 'Morning', 'Midday', 'Afternoon', 'Sunset', 'Evening'];
  return hints.find((hint) => plain.includes(hint.toLowerCase())) || '';
}

type DayCopy = {
  title?: string;
  description?: string;
  accommodationPlan?: string;
  accommodation_plan?: string;
};

/** Same activity on two days gets a different leading word so the days do not read alike. */
export function uniqueDayTitles<T extends DayCopy>(days: T[]): T[] {
  const counts = new Map<string, number>();
  const titled = days.map((day) => {
    const rawTitle = day.title || '';
    const place = extractPlace(rawTitle, day.description || '');
    const title = cleanItineraryDayTitle(rawTitle);
    return { day, rawTitle, place, title };
  });

  return titled.map((item, index) => {
    const key = item.title.toLowerCase();
    const seen = counts.get(key) || 0;
    counts.set(key, seen + 1);
    let title = item.title;
    if (title && seen > 0) {
      const fromCopy = detailFromDescription(item.day.description || '');
      const lead =
        fromCopy && !title.toLowerCase().startsWith(fromCopy.toLowerCase())
          ? fromCopy
          : REPEAT_TIMES[seen % REPEAT_TIMES.length];
      title = `${lead} ${title}`;
    }
    const lodge = lodgeName(item.day);
    const description = descriptionMatchesDay(item.day.description || '', title)
      ? cleanItineraryDayDescription(item.day.description || '')
      : writeDayDescription({
          title,
          place: item.place,
          lodge,
          index,
          total: titled.length,
        });
    return { ...item.day, title, description };
  });
}

function listActivities(dayTitles: string[]): string[] {
  const seen = new Set<string>();
  const activities: string[] = [];
  for (const title of dayTitles) {
    const clean = plainText(title);
    if (!clean || /arrival|departure/i.test(clean)) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    activities.push(clean);
  }
  return activities;
}

/** Two short paragraphs in the day-by-day style: where you go, then how the days run. */
export function publicTourOverview(options: {
  stored?: string;
  title?: string;
  country?: string;
  dayCount?: number;
  dayTitles?: string[];
}): string {
  const stored = String(options.stored || '').trim();
  const plain = plainText(stored);
  const activities = listActivities(options.dayTitles || []);
  const weak =
    !plain ||
    plain.length < 80 ||
    TEMPLATE.test(plain) ||
    /\b(each day is written|book with confidence|focus keyword|prices focus|supports travelers|clear route through|meal timing follows|we arrange lodges, park permits|share your travel dates)\b/i.test(plain);

  if (!weak) return stored;

  const country = plainText(options.country || '');
  const days = Number(options.dayCount) > 0 ? Number(options.dayCount) : (options.dayTitles || []).length;
  const dayLabel = days > 0 ? `${days}-day` : 'private';
  const where = country ? ` in ${country}` : '';
  const named = activities.slice(0, 4);
  const activityLine = named.length
    ? named.length === 1
      ? named[0].toLowerCase()
      : `${named.slice(0, -1).map((item) => item.toLowerCase()).join(', ')} and ${named[named.length - 1].toLowerCase()}`
    : 'game viewing and time at the lodge';
  const seed = seedFrom([options.title || '', country, String(days), activityLine]);
  const leads = [
    `This ${dayLabel} safari${where} is arranged around ${activityLine}.`,
    `The ${dayLabel} route${where} is built so ${activityLine} each have their own day.`,
    `Across ${days > 0 ? `${days} days` : 'the trip'}${where}, the safari moves through ${activityLine}.`,
  ];
  const follows = [
    'You begin with a road transfer and a briefing, then each full day is given to one outing before you return for dinner and overnight. The last morning is the departure, timed for your onward connection.',
    'A driver-guide stays with you from pickup to drop-off. The middle days follow the activities above, and the final morning is kept clear for the journey out.',
    'The first day is the transfer in. After that the itinerary follows the activities in order, with the night spent at the lodge on the route, and ends with departure after breakfast.',
  ];
  const lead = pick(leads, seed, 1).replace(/\b(in [A-Za-z]+) \1\b/g, '$1');
  const follow = pick(follows, seed, 4);
  return `<p>${escapeHtml(lead)}</p><p>${escapeHtml(follow)}</p>`;
}

const PARK_SIGNATURES: { id: string; place: string; tour: RegExp; safe: RegExp; foreign: RegExp }[] = [
  {
    id: 'bwindi',
    place: 'Bwindi Impenetrable National Park',
    tour: /\bbwindi\b|\bmgahinga\b/,
    safe: /gorilla|forest|bird|community|waterfall|batwa|arrival|departure|orientation|transfer|briefing/,
    foreign: /kazinga|ishasha|tree-climbing|tree climbing|paraa|murchison|apoka|kidepo|kibale|chimp|crater|serengeti|mara|amboseli|ngorongoro|machame|game drive|balloon|beach/,
  },
  {
    id: 'queen',
    place: 'Queen Elizabeth National Park',
    tour: /queen elizabeth|kazinga|ishasha/,
    safe: /game|drive|kazinga|boat|lion|ishasha|bird|arrival|departure|orientation|transfer/,
    foreign: /gorilla|bwindi|paraa|murchison|apoka|kidepo|kibale|chimp|serengeti|machame/,
  },
  {
    id: 'murchison',
    place: 'Murchison Falls National Park',
    tour: /murchison|paraa/,
    safe: /game|drive|nile|falls|boat|delta|arrival|departure|orientation|transfer/,
    foreign: /gorilla|bwindi|kazinga|ishasha|apoka|kidepo|kibale|chimp|crater|serengeti|machame/,
  },
  {
    id: 'kidepo',
    place: 'Kidepo Valley National Park',
    tour: /kidepo|apoka/,
    safe: /game|drive|valley|nyangea|cultural|arrival|departure|orientation|transfer|hike|walk/,
    foreign: /gorilla|bwindi|kazinga|paraa|murchison|kibale|chimp|serengeti|machame/,
  },
  {
    id: 'kibale',
    place: 'Kibale National Park',
    tour: /\bkibale\b/,
    safe: /chimp|forest|bird|walk|arrival|departure|orientation|transfer/,
    foreign: /gorilla|kazinga|ishasha|paraa|murchison|apoka|kidepo|crater|serengeti|machame/,
  },
];

const REPLACEMENTS: Record<string, string[]> = {
  bwindi: ['Gorilla Trekking', 'Forest Walk', 'Birding', 'Community Visit', 'Waterfall Walk'],
  queen: ['Game Drive', 'Kazinga Channel Boat Cruise', 'Ishasha Game Drive', 'Birding'],
  murchison: ['Game Drive', 'Nile Boat Cruise', 'Top of the Falls', 'Delta Game Drive'],
  kidepo: ['Game Drive', 'Valley Walk', 'Cultural Visit', 'Narus Valley Drive'],
  kibale: ['Chimpanzee Tracking', 'Forest Walk', 'Birding', 'Bigodi Wetland Walk'],
};

/** A day-by-day outline when a tour was saved without its own itinerary. */
export function outlineDaysForTour(context: string): DayCopy[] {
  const text = plainText(context);
  const namedDays = Number.parseInt(text, 10);
  const total = Math.max(3, Math.min(Number.isFinite(namedDays) && namedDays > 0 ? namedDays : 5, 12));
  const matched = PARK_SIGNATURES.filter((park) => park.tour.test(text.toLowerCase()));
  const park = matched.length === 1 ? matched[0] : null;
  const activities = park ? REPLACEMENTS[park.id] : ['Game viewing', 'Time with your guide', 'Lodge afternoon'];
  const place = park?.place || '';
  const lodge = place ? `A lodge near ${place}` : '';
  return Array.from({ length: total }, (_, index) => {
    const title =
      index === 0
        ? place
          ? `Arrival and transfer to ${place}`
          : 'Arrival and transfer'
        : index === total - 1
          ? 'Departure'
          : activities[(index - 1) % activities.length];
    return {
      day: String(index + 1),
      title,
      accommodationPlan: lodge,
      accommodation_plan: lodge,
      description: writeDayDescription({ title, place, lodge, index, total }),
    };
  });
}

/** Drop activities and lodges that belong to a different park than the tour title. */
export function alignDaysToTour<T extends DayCopy>(days: T[], context: string): T[] {
  const text = plainText(context).toLowerCase();
  if (!text) return days;
  const matched = PARK_SIGNATURES.filter((park) => park.tour.test(text));
  if (matched.length !== 1) return days;
  const park = matched[0];
  const otherParksNamed = PARK_SIGNATURES.some((item) => item.id !== park.id && item.tour.test(text));
  if (otherParksNamed) return days;
  return days.map((day, index) => {
    const title = plainText(day.title || '');
    const lodge = plainText(day.accommodationPlan || day.accommodation_plan || '');
    const foreignLodge =
      (/apoka/.test(lodge.toLowerCase()) && park.id !== 'kidepo') ||
      (/paraa/.test(lodge.toLowerCase()) && park.id !== 'murchison');
    const foreignDay = park.foreign.test(title.toLowerCase());
    if (!foreignDay && !foreignLodge) return day;
    const nextTitle = foreignDay ? REPLACEMENTS[park.id][index % REPLACEMENTS[park.id].length] : title;
    const nextLodge = foreignLodge ? `A lodge near ${park.place}` : lodge;
    return {
      ...day,
      title: nextTitle,
      accommodationPlan: nextLodge,
      accommodation_plan: nextLodge,
      description: writeDayDescription({
        title: nextTitle,
        place: park.place,
        lodge: nextLodge,
        index,
        total: days.length,
      }),
    };
  });
}

const HIGHLIGHT_JUNK =
  /\b(on-page|search clarity|scannab|focus|guided time|signature activity|prices?)\b/i;

export function publicHighlightLines(lines: string[], dayTitles: string[]): string[] {
  const kept = lines.map((line) => plainText(line)).filter((line) => line && !HIGHLIGHT_JUNK.test(line));
  if (kept.length >= 3) return kept;
  const activities = listActivities(dayTitles).slice(0, 4);
  return [...activities, 'Private driver-guide from pickup to drop-off', 'Lodge nights on the route', 'Meals as listed on each day'].slice(0, 6);
}
