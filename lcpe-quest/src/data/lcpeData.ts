import rawData from './lcpeRaw.json';

export type LcpeSourceType = 'book' | 'qa' | 'slides' | 'flash';

export interface ExamRef {
  y: number;
  q: number;
  sec: string;
  pp?: number;
  p?: string;
  ms?: number;
}

export interface LcpeItem {
  id: number;
  src: LcpeSourceType;
  kind: 'note' | 'qa' | 'fc';
  topic: string;
  strand: number;
  ol: boolean;
  html: string;
  words: number;
  title?: string;
  q?: string;
  verb?: string;
  section?: string;
  page?: number;
  slide?: number;
  ft?: 'mn' | 'def';
  sub?: string;
  mist?: string;
  refs?: ExamRef[];
  sx?: number;
}

export interface TopicInfo {
  id: string;
  label: string;
  shortLabel: string;
  strand: 1 | 2;
  prescribed: boolean;
}

const raw = rawData as unknown as {
  top: Record<string, [string, number]>;
  items: LcpeItem[];
  cfg?: { presc?: string[] };
};

export const TOPIC_ORDER: string[] = [
  'I',
  '1A',
  '1B',
  '2A',
  '2B',
  '2C',
  '2D',
  '3A',
  '3B',
  '3C',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
];

export const PRESCRIBED_TOPICS: string[] = raw.cfg?.presc ?? ['9', '10'];

export const TOPICS: TopicInfo[] = TOPIC_ORDER.map((id) => {
  const entry = raw.top[id];
  const full = entry ? entry[0] : id;
  const strand = (entry && entry[1] === 2 ? 2 : 1) as 1 | 2;
  return {
    id,
    label: full,
    shortLabel: full.replace(/^(Topic\s+)?/i, ''),
    strand,
    prescribed: PRESCRIBED_TOPICS.includes(id),
  };
});

export const TOPIC_MAP: Record<string, TopicInfo> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
);

export const LCPE_ITEMS: LcpeItem[] = raw.items;

export const SEARCH_SYNONYMS: Record<string, string[]> = {
  cardio: ['cardiovascular', 'cardiorespiratory', 'aerobic'],
  cardiovascular: ['cardiorespiratory', 'cardio'],
  cardiorespiratory: ['cardiovascular'],
  hrf: ['health-related', 'health related'],
  prf: ['performance-related', 'performance related'],
  rpe: ['rate of perceived exertion', 'perceived exertion'],
  mhr: ['maximum heart rate', 'max heart rate'],
  'atp-pc': ['atp', 'creatine phosphate', 'alactacid'],
  pnf: ['proprioceptive'],
  doms: ['delayed onset'],
  vo2: ['vo2', 'oxygen uptake'],
  ngb: ['national governing'],
  lsp: ['local sports partnership'],
  mvpa: ['moderate to vigorous', 'moderate-to-vigorous'],
  tue: ['therapeutic use'],
  adrv: ['anti-doping rule'],
  wada: ['world anti-doping'],
  var: ['video assistant'],
  gps: ['global positioning'],
  bmr: ['basal metabolic'],
  fitt: ['frequency', 'intensity'],
  pe: ['physical education'],
  pa: ['physical activity'],
  stamina: ['endurance'],
  diet: ['nutrition'],
  stress: ['anxiety', 'arousal'],
  confidence: ['self-efficacy', 'self confidence', 'self-confidence'],
  warmup: ['warm-up', 'warm up'],
  cooldown: ['cool-down', 'cool down'],
  carbs: ['carbohydrate'],
  steroid: ['anabolic'],
  periodisation: ['macrocycle', 'mesocycle'],
  gamesmanship: ['sportsmanship'],
  visualization: ['visualisation', 'imagery'],
  imagery: ['visualisation'],
};

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getExamPaperUrl(
  ref: ExamRef,
  level: 'hl' | 'ol' = 'hl',
  kind: 'ep' | 'ms' = 'ep'
): string {
  const folder = kind === 'ms' ? 'markingschemes' : 'exampapers';
  const code = level === 'ol' ? 'LC225GLP000EV' : 'LC225ALP000EV';
  const page = kind === 'ms' ? ref.ms || ref.pp || 1 : ref.pp || 1;
  return `https://www.examinations.ie/archive/${folder}/${ref.y}/${code}.pdf#page=${page}`;
}

export function expandSearchTerms(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const expanded = new Set<string>([q, ...tokens]);
  for (const tok of tokens) {
    const syns = SEARCH_SYNONYMS[tok];
    if (syns) {
      syns.forEach((s) => expanded.add(s));
    }
  }
  return Array.from(expanded);
}
