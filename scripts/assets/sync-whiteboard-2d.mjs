import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const ASSETS_DIR = path.join(ROOT, 'public', 'assets', 'whiteboard-2d');
const OUT_FILE = path.join(ROOT, 'lib', 'whiteboard', 'whiteboard2dManifest.json');

const CATEGORY_RULES = [
  {
    category: 'business-finance',
    match: /\b(business|bank|money|cash|wallet|coin|gold|investment|compound|interest|savings|debt|inflation|insurance|taxes|stock|market|real-estate|corporate|office|employee|career|job|interview|resignation|partnership|teamwork|meeting|negotiation|presentation|workload|promotion)\b/i,
  },
  {
    category: 'fitness-health',
    match: /\b(gym|barbell|dumbbell|kettlebell|treadmill|cable|bench|squat|deadlift|plank|pull-up|push-up|battle-ropes|boxing|weight-training|exercise|running|cycling|protein|doctor|heart|lungs|brain|digestive|water|sleeping|meditation|brushing|happiness|stress|anxiety|confidence|nutrition|cooking|breakfast)\b/i,
  },
  {
    category: 'creator-media',
    match: /\b(camera|vlogger|youtube|podcast|microphone|ring-light|green-screen|editing|timeline|thumbnail|uploading|streaming|influencer|subscriber|analytics|content|social-media|video-calling|headphones|listening-music|smartphone)\b/i,
  },
  {
    category: 'technology-ai',
    match: /\b(ai|robot|automation|cloud|network|database|cybersecurity|laptop|digital|internet|mechanical-gears|solar-energy|wind-energy)\b/i,
  },
  {
    category: 'science-nature',
    match: /\b(dna|atom|science|microscope|photosynthesis|solar-system|earth|geography|water-cycle|mountains|nature|gardening|recycling|ancient|historical|compass)\b/i,
  },
  {
    category: 'travel-places',
    match: /\b(airplane|bicycle|driving|motorcycling|public-transport|transportation|travelling|house|home|building|castle|ship)\b/i,
  },
  {
    category: 'emotions-people',
    match: /\b(asking|thinking|pointing|explaining|confusion|conflict|competition|comparison|decision|helping|friendship|family|working|student|education|reading|book|notes|planning|time-management|achievement|climbing|target|goals|task|puzzle|ideas|innovation|investigation|research)\b/i,
  },
];

const SYNONYM_MAP = {
  ai: ['artificial intelligence', 'machine learning', 'bot', 'smart'],
  money: ['cash', 'currency', 'dollar', 'wealth', 'income', 'finance'],
  savings: ['save', 'piggy bank', 'reserve', 'budget', 'frugal'],
  investment: ['invest', 'roi', 'wealth', 'portfolio', 'assets'],
  compound: ['exponential', 'multiply', 'long term', 'interest'],
  growth: ['scale', 'increase', 'progress', 'uptrend', 'expand'],
  gym: ['workout', 'fitness', 'strength', 'training'],
  stress: ['burnout', 'overwhelm', 'pressure', 'worry'],
  brain: ['mind', 'neuroscience', 'focus', 'memory', 'intelligence'],
  cloud: ['server', 'saas', 'hosting', 'network'],
  time: ['clock', 'schedule', 'deadline', 'productivity', 'routine'],
  habit: ['routine', 'consistency', 'daily', 'discipline'],
  house: ['home', 'property', 'housing', 'family'],
  video: ['youtube', 'reel', 'creator', 'filming'],
};

function inferCategory(slug) {
  for (const rule of CATEGORY_RULES) {
    if (rule.match.test(slug)) return rule.category;
  }
  return 'lifestyle-habits';
}

function buildKeywords(slug) {
  const words = slug.split('-').filter((w) => w.length > 1);
  const kw = new Set(words);
  for (const w of words) {
    const syns = SYNONYM_MAP[w];
    if (syns) {
      for (const s of syns) kw.add(s);
    }
  }
  return Array.from(kw);
}

function toTitle(slug) {
  return slug
    .split('-')
    .map((w) => (w === 'ai' || w === 'dna' ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function main() {
  if (!fs.existsSync(ASSETS_DIR)) {
    throw new Error(`Missing directory: ${ASSETS_DIR}`);
  }
  const files = fs
    .readdirSync(ASSETS_DIR)
    .filter((f) => /\.(png|webp)$/i.test(f))
    .sort();

  const items = files.map((file) => {
    const id = file.replace(/\.(png|webp)$/i, '');
    const category = inferCategory(id);
    const title = toTitle(id);
    const keywords = buildKeywords(id);
    return {
      id,
      file,
      url: `/assets/whiteboard-2d/${file}`,
      title,
      category,
      keywords,
      description: `Hand-drawn 2D whiteboard illustration of ${title} (${category.replace('-', ' & ')}).`,
    };
  });

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ version: 1, count: items.length, items }, null, 2));
  console.log(`[whiteboard-2d:sync] Indexed ${items.length} illustrations -> ${path.relative(ROOT, OUT_FILE)}`);
}

main();

