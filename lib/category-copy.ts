import { destinationPublicPath } from '@/lib/cms-routes';
import { getRecordTitle, pickPlainText, pickString } from '@/lib/data';
import type { RecordRow } from '@/lib/types';

function clip(text: string, max: number) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trim()}…`;
}

export function categoryCardDescription(category: RecordRow, countryName: string) {
  const stored = pickPlainText(category, ['description', 'excerpt', 'summary', 'content']);
  if (stored.length >= 40) return clip(stored, 180);
  const title = getRecordTitle(category);
  const country = countryName || pickString(category, ['country']) || 'this destination';
  return `Plan ${title} in ${country} with Eton Safaris — private guiding, park logistics, and lodges matched to your travel style.`;
}

function categoryArticle(title: string, countryName: string, countrySlug: string): string {
  const countryHref = destinationPublicPath(countrySlug);
  const name = title || `${countryName} safaris`;
  const lower = name.toLowerCase();
  const quote = '/request-a-quote';
  if (/gorilla/.test(lower)) {
    return `<p>${name} is a permit trip. In Uganda the forests are Bwindi Impenetrable National Park and Mgahinga Gorilla National Park. Rwanda uses Volcanoes National Park. A trek starts with a ranger briefing, then a walk that can take from under an hour to most of the day. Time with the family is one hour.</p>
<p>Permits are limited and are requested before you travel. The Uganda Wildlife Authority sets the fee and the rules. Porters can be hired at the trailhead. Fitness varies by sector: some groups are close to the park gate, others are deeper in the forest. Tell us how you walk and we match the sector.</p>
<p>A three-day trip is usually the transfer in, the trek, and the transfer out, often with a night at Lake Bunyonyi. Five and seven days add Kibale Forest for chimpanzees or Queen Elizabeth for the Kazinga Channel. Those activities stay in their own parks. They are not part of the gorilla day.</p>
<p>The best months are the drier spells, June to August and December to February, though the forest can be walked all year. Lodges sit at Buhoma, Ruhija, Rushaga, Nkuringo, and Kisoro. We keep the trek morning clear of a second activity.</p>
<p>See the <a href="${countryHref}">${countryName} safari tours</a> or <a href="${quote}">request a quote</a> with your dates and group size.</p>`;
  }
  if (/chimp/.test(lower)) {
    return `<p>${name} is a forest walk, not a gorilla trek. In Uganda the main site is Kibale National Park. Rwanda uses Nyungwe. You meet a ranger, then follow calls through the trees until a habituated group is found. The visit lasts about an hour.</p>
<p>Chimpanzee permits are separate from gorilla permits. Many travellers do Kibale first and continue to Bwindi or Mgahinga, or do Nyungwe and then Volcanoes. The two walks are on different days and in different parks.</p>
<p>The trail can be muddy and uneven. Closed shoes and a light rain jacket are enough for most people. We leave the afternoon free at the lodge after the walk.</p>
<p>Read the <a href="${countryHref}">${countryName} safari tours</a> or <a href="${quote}">request a quote</a> and we will check permit space for your dates.</p>`;
  }
  if (/wildlife/.test(lower)) {
    return `<p>${name} is built around game drives and, where the park has water, a boat. In Uganda that means Queen Elizabeth, Murchison Falls, Kidepo Valley, and Lake Mburo. Queen Elizabeth has the Kazinga Channel and the tree-climbing lions of Ishasha. Murchison has the Nile gorge and the northern game tracks. Kidepo is the open valley in the north-east. Lake Mburo is the compact park south of the road to Bwindi.</p>
<p>These parks are not gorilla forests. A wildlife day is a morning drive, a rest, and sometimes an afternoon drive or a boat. Gorilla trekking, if you want it, is added as its own day in Bwindi or Mgahinga.</p>
<p>Three days suits one park. Five to seven days suits two. Ten days can link Murchison, Kibale, and Queen Elizabeth. We do not put a Kazinga cruise on a Bwindi day, or a Murchison lodge on a Kidepo night.</p>
<p>Browse <a href="${countryHref}">${countryName} safari tours</a> or <a href="${quote}">request a quote</a> with the parks you want to see.</p>`;
  }
  return `<p>${name} in ${countryName} is planned as a private route: one main activity on a full day, a lodge that matches that park, and a transfer that does not swallow the morning.</p>
<p>Tell us the month, the number of travellers, and whether you want gorillas, chimpanzees, a game park, or a mix. We only add an activity in a destination that actually offers it.</p>
<p>Continue with <a href="${countryHref}">${countryName} safari tours</a> or <a href="${quote}">request a quote</a>.</p>`;
}

export function categoryPageHtml(category: RecordRow, countryName: string, countrySlug: string) {
  const stored = pickPlainText(category, ['description', 'excerpt', 'summary', 'content', 'about']);
  const title = getRecordTitle(category);
  const words = stored.split(/\s+/).filter(Boolean).length;
  if (words >= 220) {
    return stored
      .split(/\n{2,}/)
      .map((block) => `<p>${block}</p>`)
      .join('');
  }
  return categoryArticle(title, countryName, countrySlug);
}
