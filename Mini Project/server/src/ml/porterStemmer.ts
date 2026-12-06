/**
 * Porter stemmer (M. F. Porter, "An algorithm for suffix stripping", 1980).
 *
 * Reduces an English word to its stem so that different forms of the same word
 * are treated as one term by the TF-IDF model:
 *   interview, interviews, interviewing, interviewed  ->  "interview"
 *   coding, code, codes                                ->  "code"
 *   development, developer, developing                 ->  "develop"
 *
 * Input must be a lower-case word. Words shorter than 3 characters are returned unchanged.
 */

const STEP2: Record<string, string> = {
  ational: 'ate',
  tional: 'tion',
  enci: 'ence',
  anci: 'ance',
  izer: 'ize',
  bli: 'ble',
  alli: 'al',
  entli: 'ent',
  eli: 'e',
  ousli: 'ous',
  ization: 'ize',
  ation: 'ate',
  ator: 'ate',
  alism: 'al',
  iveness: 'ive',
  fulness: 'ful',
  ousness: 'ous',
  aliti: 'al',
  iviti: 'ive',
  biliti: 'ble',
  logi: 'log',
};

const STEP3: Record<string, string> = {
  icate: 'ic',
  ative: '',
  alize: 'al',
  iciti: 'ic',
  ical: 'ic',
  ful: '',
  ness: '',
};

// Porter's "measure" m of a stem is the number of vowel-consonant sequences in it: [C](VC){m}[V]
const C = '[^aeiou][^aeiouy]*'; // consonant sequence
const V = '[aeiouy][aeiou]*'; // vowel sequence

const M_GT_0 = new RegExp(`^(${C})?${V}${C}`);
const M_EQ_1 = new RegExp(`^(${C})?${V}${C}(${V})?$`);
const M_GT_1 = new RegExp(`^(${C})?${V}${C}${V}${C}`);
const HAS_VOWEL = new RegExp(`^(${C})?[aeiouy]`);
const ENDS_CVC = new RegExp(`^${C}[aeiouy][^aeiouwxy]$`); // consonant-vowel-consonant, last one not w, x or y

const STEP2_SUFFIXES = /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/;
const STEP3_SUFFIXES = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/;
const STEP4_SUFFIXES = /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/;
const STEP4_ION = /^(.+?)(s|t)(ion)$/;

export function porterStem(word: string): string {
  if (word.length < 3) return word;

  let w = word;
  const firstChar = w[0];
  if (firstChar === 'y') w = 'Y' + w.slice(1); // treat an initial y as a consonant

  // Step 1a: plurals (caresses -> caress, ponies -> poni, cats -> cat)
  if (/^(.+?)(ss|i)es$/.test(w)) {
    w = w.replace(/^(.+?)(ss|i)es$/, '$1$2');
  } else if (/^(.+?)([^s])s$/.test(w)) {
    w = w.replace(/^(.+?)([^s])s$/, '$1$2');
  }

  // Step 1b: -eed, -ed, -ing (agreed -> agre, motoring -> motor, coding -> code)
  let m = /^(.+?)eed$/.exec(w);
  if (m) {
    if (M_GT_0.test(m[1])) w = w.slice(0, -1);
  } else {
    m = /^(.+?)(ed|ing)$/.exec(w);
    if (m && HAS_VOWEL.test(m[1])) {
      w = m[1];
      if (/(at|bl|iz)$/.test(w)) w += 'e';
      else if (/([^aeiouylsz])\1$/.test(w)) w = w.slice(0, -1);
      else if (ENDS_CVC.test(w)) w += 'e';
    }
  }

  // Step 1c: terminal y -> i when the stem has a vowel (happy -> happi)
  m = /^(.+?)y$/.exec(w);
  if (m && HAS_VOWEL.test(m[1])) w = m[1] + 'i';

  // Step 2: double suffixes (relational -> relate)
  m = STEP2_SUFFIXES.exec(w);
  if (m && M_GT_0.test(m[1])) w = m[1] + STEP2[m[2]];

  // Step 3: (electrical -> electric)
  m = STEP3_SUFFIXES.exec(w);
  if (m && M_GT_0.test(m[1])) w = m[1] + STEP3[m[2]];

  // Step 4: strip remaining suffixes when the stem is long enough (m > 1)
  m = STEP4_SUFFIXES.exec(w);
  if (m) {
    if (M_GT_1.test(m[1])) w = m[1];
  } else {
    m = STEP4_ION.exec(w);
    if (m && M_GT_1.test(m[1] + m[2])) w = m[1] + m[2];
  }

  // Step 5: tidy a final -e and a double -ll
  m = /^(.+?)e$/.exec(w);
  if (m) {
    const stem = m[1];
    if (M_GT_1.test(stem) || (M_EQ_1.test(stem) && !ENDS_CVC.test(stem))) w = stem;
  }
  if (/ll$/.test(w) && M_GT_1.test(w)) w = w.slice(0, -1);

  if (firstChar === 'y') w = 'y' + w.slice(1);
  return w;
}
