import { porterStem } from './porterStemmer';

/**
 * Text analysis pipeline used by the TF-IDF model (the same pipeline is applied to every
 * post and to every search query, so both end up in the same vector space):
 *
 *   raw text -> normalise -> split into words -> expand abbreviations (ML -> machine learning)
 *            -> drop stop-words -> stem (interviews -> interview)
 */

export interface Token {
  /** Stemmed form: this is the term that goes into the TF-IDF vector. */
  stem: string;
  /** Word as it appeared in the text: used to show readable keywords in the UI. */
  surface: string;
}

const STOP_WORDS = new Set(
  (
    'a about above after again against all also am an and any are as at be because been before being below between ' +
    'both but by can could did do does doing down during each few for from further had has have having he her here ' +
    'hers him his how i if in into is it its itself just me more most my no nor not of off on once only or other our ' +
    'ours out over own same she should so some such than that the their theirs them then there these they this those ' +
    'through to too under until up very was we were what when where which while who whom why will with would you ' +
    'your yours yourself yourselves get got let lets us one two like etc also will shall may might must ' +
    'http https www com html ' +
    // domain stop-words: common in post titles/advice but never the topic of a post
    'roadmap weekend day days week weeks tips guide basics beginner beginners start started starting step steps ' +
    'student students college free'
  ).split(' ')
);

/**
 * Abbreviations used in placement / campus conversations. They are expanded in both posts and
 * queries, so a student searching "ML internship" also finds a post about "machine learning intern".
 */
const EXPANSIONS: Record<string, string[]> = {
  ml: ['machine', 'learning'],
  ai: ['artificial', 'intelligence'],
  dl: ['deep', 'learning'],
  nlp: ['natural', 'language', 'processing'],
  dsa: ['data', 'structures', 'algorithms'],
  oop: ['object', 'oriented', 'programming'],
  oops: ['object', 'oriented', 'programming'],
  dbms: ['database', 'management', 'system'],
  os: ['operating', 'system'],
  cn: ['computer', 'networks'],
  sde: ['software', 'development', 'engineer'],
  swe: ['software', 'engineer'],
  oa: ['online', 'assessment'],
  ppo: ['pre', 'placement', 'offer'],
  hr: ['human', 'resources'],
  js: ['javascript'],
  ts: ['typescript'],
  cse: ['computer', 'science', 'engineering'],
  ise: ['information', 'science', 'engineering'],
  ece: ['electronics', 'communication', 'engineering'],
};

/** Porter leaves a few very common words of this domain in two different stems; unify them. */
const STEM_OVERRIDES: Record<string, string> = {
  experienced: 'experi',
  experiencing: 'experi',
};

/** Technology names that must keep their spelling (a plural-stripping stemmer would turn "nodejs" into "nodej"). */
const NO_STEM = /^(?:[a-z]+js|aws|ios|gcp|css|cicd|cpp|csharp|dotnet)$/;

/** Lower-cases, rewrites tech names that contain symbols (c++, c#, node.js) and strips punctuation. */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/c\+\+/g, ' cpp ')
    .replace(/c#/g, ' csharp ')
    .replace(/\.net\b/g, ' dotnet ')
    .replace(/\b(node|next)\s*\.?\s*js\b/g, '$1js')
    .replace(/\b(react|vue|express)\s*\.?\s*js\b/g, '$1')
    .replace(/ci\s*\/\s*cd/g, ' cicd ')
    .replace(/ui\s*\/\s*ux/g, ' ui ux ')
    .replace(/['\u2019]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Splits text into normalised words (no stop-word removal, no stemming). */
export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(' ') : [];
}

export function stemWord(word: string): string {
  if (Object.prototype.hasOwnProperty.call(STEM_OVERRIDES, word)) return STEM_OVERRIDES[word];
  if (NO_STEM.test(word)) return word;
  return /^[a-z]+$/.test(word) ? porterStem(word) : word;
}

export function isExpandable(word: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXPANSIONS, word);
}

/** Full pipeline: text -> list of tokens (stop-words removed, abbreviations expanded, stemmed). */
export function analyze(text: string): Token[] {
  const tokens: Token[] = [];
  for (const raw of tokenize(text)) {
    const words = isExpandable(raw) ? EXPANSIONS[raw] : [raw];
    for (const word of words) {
      if (word.length < 2 || word.length > 40 || STOP_WORDS.has(word)) continue;
      tokens.push({ stem: stemWord(word), surface: word });
    }
  }
  return tokens;
}

/**
 * Topic vocabulary (domain knowledge for a campus placement platform).
 *
 * When a text contains one of the words of a topic, the topic itself is added to the text as an extra term.
 * Posts about docker, kubernetes and aws then share the term "devops cloud" and are recognised as related
 * even when they have no word in common, and searching for a topic word ("security", "devops") also finds them.
 * Edit the lists below to teach the model more topics. Words are matched after stemming, so avoid words whose stem is
 * also an everyday word ("paging" and "page" share a stem; "regression" is also used in testing).
 */
const TOPIC_WORDS: Record<string, string> = {
  'machine learning':
    'machine artificial intelligence neural tensorflow pytorch scikit sklearn pandas numpy kaggle mlflow cnn lstm idf classification recommender tokenization stemming',
  'web development':
    'web frontend backend fullstack mern react nodejs express javascript typescript html css vercel netlify api',
  'devops cloud': 'devops cloud docker kubernetes minikube k8s cicd jenkins terraform ansible aws azure gcp ec2 lambda container',
  security: 'security cybersecurity owasp xss csrf injection ctf cryptography forensics exploitation vulnerability bcrypt',
  mobile: 'mobile android ios flutter kotlin swift dart playstore',
  'embedded iot': 'embedded iot esp32 arduino mqtt microcontroller sensor raspberry i2c uart',
  'databases analytics': 'sql database postgresql mongodb etl airflow warehouse dashboard tableau analytics analyst normalization indexing transactions',
  'placement preparation': 'interview leetcode structures algorithms dynamic aptitude mock resume recruiter shortlisted placement placements codeforces icpc competitive',
  'computer science core': 'operating deadlock deadlocks semaphore semaphores mutex tcp udp http https dns osi tls',
};

const TOPICS_BY_STEM = new Map<string, string[]>();
for (const [topic, words] of Object.entries(TOPIC_WORDS)) {
  for (const word of words.split(' ')) {
    const stem = stemWord(word);
    const topics = TOPICS_BY_STEM.get(stem);
    if (topics) {
      if (!topics.includes(topic)) topics.push(topic);
    } else {
      TOPICS_BY_STEM.set(stem, [topic]);
    }
  }
}

/** Topics found in a list of tokens, e.g. [docker, pipeline] -> ["devops cloud"]. */
export function topicsOf(tokens: Token[]): string[] {
  const found = new Set<string>();
  for (const token of tokens) {
    for (const topic of TOPICS_BY_STEM.get(token.stem) ?? []) found.add(topic);
  }
  return [...found];
}

/** Term that represents a topic inside the TF-IDF vectors ("@" never occurs in normal words). */
export const topicTerm = (topic: string): string => `@${topic.replace(/ /g, '-')}`;

export const isTopicTerm = (term: string): boolean => term.startsWith('@');

/** Readable name of a topic term: "@devops-cloud" -> "devops cloud". */
export const topicName = (term: string): string => term.slice(1).replace(/-/g, ' ');
