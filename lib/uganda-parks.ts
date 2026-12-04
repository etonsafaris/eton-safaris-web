import type { RecordRow } from '@/lib/types';

export type UgandaParkGuide = {
  slug: string;
  name: string;
  location: string;
  summary: string;
  meta: string;
  body: string;
};

/** The Uganda parks named in the SEO audit. Each one has its own public page. */
export const UGANDA_PARK_GUIDES: UgandaParkGuide[] = [
  {
    slug: 'bwindi-impenetrable-national-park',
    name: 'Bwindi Impenetrable National Park',
    location: 'South-western Uganda',
    summary: 'Mountain gorilla trekking in Bwindi, with sectors at Buhoma, Ruhija, Rushaga, and Nkuringo.',
    meta: 'Bwindi Impenetrable National Park is Uganda’s main mountain gorilla forest. Trek one habituated family, then overnight at a lodge by the sector you walk.',
    body: `<p>Bwindi Impenetrable National Park, in south-western Uganda, holds roughly half of the world’s remaining mountain gorillas. Treks start from Buhoma, Ruhija, Rushaga, or Nkuringo after a ranger briefing. The walk can take from under an hour to most of the day. Time with the family is one hour.</p><p>This is a forest park, not a savannah game drive. The Kazinga Channel, tree-climbing lions, and Murchison Falls belong to other parks and are planned on other days. A short Bwindi trip is three days: the drive in, the trek, and the drive out, often with a night at Lake Bunyonyi.</p><p>Permits are issued by the Uganda Wildlife Authority and need to be requested before you travel. Porters are available at the trailhead.</p>`,
  },
  {
    slug: 'mgahinga-gorilla-national-park',
    name: 'Mgahinga Gorilla National Park',
    location: 'Kisoro, south-western Uganda',
    summary: 'Gorilla trekking on the Virunga volcanoes, with golden monkeys and a climb of Mount Gahinga or Muhabura.',
    meta: 'Mgahinga Gorilla National Park is Uganda’s smaller gorilla park, on the Virunga volcanoes beside Rwanda and DR Congo. One gorilla family, plus golden monkeys.',
    body: `<p>Mgahinga Gorilla National Park sits on the Uganda side of the Virunga volcanoes, next to Volcanoes National Park in Rwanda and Virunga in DR Congo. It has one habituated gorilla family, so permits are fewer than at Bwindi. Golden monkey tracking and a volcano walk can be added on a separate day.</p><p>Most visitors stay in Kisoro. The park is a forest trek, not a Queen Elizabeth game drive. Pair it with Bwindi only if you have a second gorilla permit and another day.</p>`,
  },
  {
    slug: 'queen-elizabeth-national-park',
    name: 'Queen Elizabeth National Park',
    location: 'Western Uganda',
    summary: 'Kazinga Channel boat cruise, Kasenyi game drives, and tree-climbing lions in the Ishasha sector.',
    meta: 'Queen Elizabeth National Park is the home of the Kazinga Channel boat cruise and the tree-climbing lions of Ishasha. Game drives stay in this park, not in Bwindi.',
    body: `<p>Queen Elizabeth National Park stretches between Lake George and Lake Edward. The Kazinga Channel boat cruise is here, along the hippos and buffalo on the bank. Kasenyi and the crater area are the usual game-drive tracks. The Ishasha sector, in the south of the park, is where the tree-climbing lions are looked for.</p><p>Those activities are not part of a Bwindi gorilla day. Bwindi is a separate forest to the south. A Queen Elizabeth stay is usually two nights so the boat and a game drive are not squeezed into the same morning as a long transfer.</p>`,
  },
  {
    slug: 'murchison-falls-national-park',
    name: 'Murchison Falls National Park',
    location: 'North-western Uganda',
    summary: 'The Nile squeezed through a gorge, with game drives north of the river and a boat to the base of the falls.',
    meta: 'Murchison Falls National Park is Uganda’s largest savannah park. See the Nile falls, a boat on the river, and game drives on the north bank. Paraa is the lodge area here.',
    body: `<p>Murchison Falls National Park is Uganda’s largest park. The Nile is forced through a slot in the rock at the top of the falls, and a boat runs from the Paraa crossing toward the base. Game drives are on the north bank, with the chance of lions, elephants, giraffe, and buffalo.</p><p>Paraa Safari Lodge is in this park. It is not a Bwindi or Kidepo lodge. The drive from Kampala takes most of a day, so the falls and the game drive need their own time after you arrive.</p>`,
  },
  {
    slug: 'kibale-national-park',
    name: 'Kibale National Park',
    location: 'Near Fort Portal, western Uganda',
    summary: 'Chimpanzee tracking in Kibale Forest, with the Bigodi wetland walk as a second, easier outing.',
    meta: 'Kibale National Park is Uganda’s chimpanzee forest near Fort Portal. The trek is its own day, separate from a gorilla permit in Bwindi or Mgahinga.',
    body: `<p>Kibale National Park is the chimpanzee tracking forest near Fort Portal. After a briefing you follow calls through the trees until a habituated group is found. The visit is about an hour. The Bigodi wetland, just outside the park, is a flat bird and monkey walk for the same day or the next morning.</p><p>A chimpanzee permit is not a gorilla permit. Travellers who want both walk Kibale on one day and Bwindi or Mgahinga on another. The park is often the stop between Murchison Falls and Queen Elizabeth.</p>`,
  },
  {
    slug: 'kidepo-valley-national-park',
    name: 'Kidepo Valley National Park',
    location: 'Karamoja, north-eastern Uganda',
    summary: 'Open-valley game drives in Narus and the Kidepo valley, far from the gorilla forests of the south-west.',
    meta: 'Kidepo Valley National Park is Uganda’s remote northern savannah. Game drives in the Narus Valley. Apoka is the lodge area here, not a stop on a Bwindi trek.',
    body: `<p>Kidepo Valley National Park lies in Karamoja, against the borders with South Sudan and Kenya. Game drives cross the Narus Valley and, when the season allows, the drier Kidepo Valley. Ostrich, zebra, buffalo, and lions are the usual search. The lodge area is Apoka.</p><p>Kidepo is not on the way to Bwindi. Reaching it from Kampala is a long drive or a flight to the airstrip. A Kidepo stay needs at least two nights of its own.</p>`,
  },
  {
    slug: 'lake-mburo-national-park',
    name: 'Lake Mburo National Park',
    location: 'South of the road to Bwindi',
    summary: 'A compact acacia park with zebra, impala, and a boat on the lake, often used on the way to Bwindi.',
    meta: 'Lake Mburo National Park is the small acacia park on the way to Bwindi. Zebra, impala, and a boat on the lake. It is a stop, not the gorilla trek.',
    body: `<p>Lake Mburo National Park is the compact park south of the Masaka–Mbarara road. It is the easiest place in Uganda to see zebra and impala, with eland, buffalo, and a boat among the papyrus. A horse ride or a guided walk is sometimes available.</p><p>Many Bwindi itineraries stop here for one night because it breaks the long drive from Entebbe. The gorilla trek is still a separate day in Bwindi, not on the lake.</p>`,
  },
];

export function ugandaParkBySlug(slug: string): UgandaParkGuide | null {
  const key = String(slug || '').trim().toLowerCase();
  return UGANDA_PARK_GUIDES.find((park) => park.slug === key) || null;
}

export function ugandaParkRecord(guide: UgandaParkGuide): RecordRow {
  return {
    id: `guide-${guide.slug}`,
    title: guide.name,
    name: guide.name,
    slug: guide.slug,
    seo_slug: guide.slug,
    country: 'Uganda',
    location: guide.location,
    description: guide.body,
    excerpt: guide.summary,
    status: 'published',
    image_url: '/images/official-default-safari.jpg',
  };
}

export function ugandaParkRecords(): RecordRow[] {
  return UGANDA_PARK_GUIDES.map(ugandaParkRecord);
}
