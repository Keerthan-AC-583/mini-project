import { analyze, isExpandable, isTopicTerm, stemWord, tokenize, topicName, topicsOf, topicTerm, Token } from './textProcessing';

/**
 * TF-IDF text model with cosine similarity.
 *
 * "Training" (fit) learns two things from the post collection:
 *   1. the vocabulary (every distinct word / two-word phrase after stemming), and
 *   2. the IDF weight of every term:  idf(t) = ln((1 + N) / (1 + df(t))) + 1
 *      (N = number of posts, df(t) = number of posts that contain t), so rare, descriptive
 *      terms such as "kubernetes" weigh more than words that appear everywhere.
 *
 * Every post becomes a vector:  weight(t) = tf(t) * idf(t),  tf(t) = 1 + ln(count),
 * then scaled to unit length. The query goes through exactly the same pipeline, and
 * cosine similarity (a dot product of two unit vectors) ranks the posts: 1.0 = same
 * topic, 0 = nothing in common. The same similarity between two posts gives "related posts".
 */

export interface TfidfField {
  text: string;
  /** How strongly this field counts (title = 3, content = 1, ...). */
  weight: number;
}

export interface TfidfDocument {
  id: string;
  fields: TfidfField[];
}

export interface RankedDocument {
  id: string;
  /** Cosine similarity, 0..1. */
  score: number;
  /** Readable keywords that explain the match. */
  terms: string[];
}

export interface SearchOutcome {
  hits: RankedDocument[];
  /** Keywords of the query that the model understood (after typo correction). */
  queryTerms: string[];
  /** Only set when at least one word of the query was auto-corrected. */
  correctedQuery: string | null;
}

export interface RankingOptions {
  topK?: number;
  minScore?: number;
  /** Optional filter, e.g. restrict to one post type. */
  allow?: (docId: string) => boolean;
}

type SparseVector = Map<string, number>;

/** A topic found in a text counts like a word mentioned this many times. */
const TOPIC_WEIGHT = 4;

const round3 = (value: number): number => Math.round(Math.min(1, value) * 1000) / 1000;

/** Sub-linear term frequency: repeating a word helps, but with diminishing returns. */
const termFrequency = (count: number): number => (count <= 1 ? count : 1 + Math.log(count));

/** Adds unigrams and bigrams (two-word phrases such as "system design") of one text field. */
function addTerms(counts: Map<string, number>, tokens: Token[], weight: number): void {
  for (let i = 0; i < tokens.length; i++) {
    const stem = tokens[i].stem;
    counts.set(stem, (counts.get(stem) ?? 0) + weight);
    if (i > 0) {
      const bigram = `${tokens[i - 1].stem}_${stem}`;
      counts.set(bigram, (counts.get(bigram) ?? 0) + weight);
    }
  }
}

/** Edit distance where swapping two neighbouring letters counts as one edit ("lerning" -> "learning"). */
export function editDistance(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[a.length][b.length];
}

export class TfidfModel {
  private docIds: string[] = [];
  private docIndex = new Map<string, number>();
  private vectors: SparseVector[] = [];
  private idf = new Map<string, number>();
  /** Inverted index: term -> [document number, weight]. Lets a query touch only the posts that share a term. */
  private postings = new Map<string, Array<[number, number]>>();
  private surfaces = new Map<string, Map<string, number>>();
  /** For every document: stem -> the word as it was written in that document (for readable keywords). */
  private docSurfaces: Array<Map<string, string>> = [];
  private bestSurfaceCache = new Map<string, string>();
  /** Distinct words seen in the posts, grouped by first letter: candidates for typo correction. */
  private wordsByInitial = new Map<string, Array<{ word: string; count: number }>>();

  get size(): number {
    return this.docIds.length;
  }

  get vocabularySize(): number {
    return this.idf.size;
  }

  has(docId: string): boolean {
    return this.docIndex.has(docId);
  }

  /** Learns vocabulary + IDF weights from the documents and builds one vector per document. */
  fit(documents: TfidfDocument[]): this {
    this.docIds = [];
    this.docIndex.clear();
    this.vectors = [];
    this.idf.clear();
    this.postings.clear();
    this.surfaces.clear();
    this.docSurfaces = [];
    this.bestSurfaceCache.clear();
    this.wordsByInitial.clear();

    const termCounts: Array<Map<string, number>> = [];
    const documentFrequency = new Map<string, number>();

    for (const doc of documents) {
      if (this.docIndex.has(doc.id)) continue;
      const counts = new Map<string, number>();
      const written = new Map<string, string>();
      const topics = new Set<string>();
      for (const field of doc.fields) {
        const tokens = analyze(field.text);
        tokens.forEach((token) => {
          this.recordSurface(token);
          if (!written.has(token.stem)) written.set(token.stem, token.surface);
        });
        addTerms(counts, tokens, field.weight);
        topicsOf(tokens).forEach((topic) => topics.add(topic));
      }
      topics.forEach((topic) => counts.set(topicTerm(topic), TOPIC_WEIGHT));
      this.docSurfaces.push(written);
      this.docIndex.set(doc.id, this.docIds.length);
      this.docIds.push(doc.id);
      termCounts.push(counts);
      for (const term of counts.keys()) {
        documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
      }
    }

    const n = this.docIds.length;
    for (const [term, df] of documentFrequency) {
      this.idf.set(term, Math.log((1 + n) / (1 + df)) + 1);
    }
    for (const forms of this.surfaces.values()) {
      for (const [word, count] of forms) {
        if (word.length < 4 || !/^[a-z]+$/.test(word)) continue;
        const bucket = this.wordsByInitial.get(word[0]);
        if (bucket) bucket.push({ word, count });
        else this.wordsByInitial.set(word[0], [{ word, count }]);
      }
    }

    termCounts.forEach((counts, docNumber) => {
      const vector = this.weigh(counts);
      this.vectors.push(vector);
      for (const [term, weight] of vector) {
        const posting = this.postings.get(term);
        if (posting) posting.push([docNumber, weight]);
        else this.postings.set(term, [[docNumber, weight]]);
      }
    });

    return this;
  }

  /** Ranks documents by similarity to a free-text query. */
  search(query: string, options: RankingOptions = {}): SearchOutcome {
    const { topK = 10, minScore = 0.05, allow } = options;
    const prepared = this.prepareQuery(query);
    if (prepared.vector.size === 0) {
      return { hits: [], queryTerms: prepared.terms, correctedQuery: prepared.correctedQuery };
    }

    const scores = this.score(prepared.vector, undefined, allow);
    const hits = this.rank(scores, topK, minScore).map(([docNumber, score]) => ({
      id: this.docIds[docNumber],
      score: round3(score),
      terms: this.explain(
        prepared.vector,
        this.vectors[docNumber],
        6,
        (stem) => prepared.surfaces.get(stem) ?? this.docSurfaces[docNumber].get(stem) ?? this.bestSurface(stem),
        prepared.order
      ),
    }));

    return { hits, queryTerms: prepared.terms, correctedQuery: prepared.correctedQuery };
  }

  /** Documents most similar to an existing document (content-based "related posts"). */
  related(docId: string, options: RankingOptions = {}): RankedDocument[] {
    const docNumber = this.docIndex.get(docId);
    if (docNumber === undefined) return [];
    // Post-to-post cosine values are naturally low (posts share few words), so the default cut-off is small.
    const { topK = 5, minScore = 0.03, allow } = options;
    const vector = this.vectors[docNumber];
    const scores = this.score(vector, docNumber, allow);
    return this.rank(scores, topK, minScore).map(([other, score]) => ({
      id: this.docIds[other],
      score: round3(score),
      terms: this.explain(vector, this.vectors[other], 5, (stem) => this.docSurfaces[other].get(stem) ?? this.bestSurface(stem)),
    }));
  }

  /** Most distinctive words of a document (automatic topic keywords). */
  keywords(docId: string, limit = 5): string[] {
    const docNumber = this.docIndex.get(docId);
    if (docNumber === undefined) return [];
    const n = this.docIds.length;
    const entries = [...this.vectors[docNumber].entries()]
      .filter(([term]) => !term.includes('_'))
      .filter(([term]) => n < 10 || (this.postings.get(term)?.length ?? 0) / n <= 0.5)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const topics = entries.filter(([term]) => isTopicTerm(term)).slice(0, 2);
    const words = entries.filter(([term]) => !isTopicTerm(term));
    return [...topics, ...words]
      .slice(0, limit)
      .map(([term]) => (isTopicTerm(term) ? topicName(term) : this.bestSurfaceFor(term, docNumber)));
  }

  // ---------------------------------------------------------------- internals

  private weigh(counts: Map<string, number>): SparseVector {
    const vector: SparseVector = new Map();
    let squares = 0;
    for (const [term, count] of counts) {
      const idf = this.idf.get(term);
      if (idf === undefined) continue;
      const weight = termFrequency(count) * idf;
      vector.set(term, weight);
      squares += weight * weight;
    }
    const norm = Math.sqrt(squares) || 1;
    for (const [term, weight] of vector) vector.set(term, weight / norm);
    return vector;
  }

  private prepareQuery(query: string): {
    vector: SparseVector;
    terms: string[];
    correctedQuery: string | null;
    /** stem -> the word to show for it (the user's own wording, or the corrected spelling). */
    surfaces: Map<string, string>;
    /** term -> position in the query, used to order explanations naturally. */
    order: Map<string, number>;
  } {
    const kept: Token[] = [];
    const analyzed: Token[] = []; // every word of the query, even words that no post uses
    const corrections = new Map<string, string>(); // typed word -> corrected word

    for (const raw of tokenize(query)) {
      const fromAbbreviation = isExpandable(raw);
      for (const token of analyze(raw)) {
        analyzed.push(token);
        if (this.idf.has(token.stem)) {
          kept.push(token);
          continue;
        }
        // Not a word of any post: it may be a typo. (Never guess for the words an abbreviation expands to.)
        const fixed = fromAbbreviation ? null : this.correct(token.surface);
        if (fixed) {
          corrections.set(raw, fixed);
          kept.push({ stem: stemWord(fixed), surface: fixed });
        }
        // Words the model has never seen (and cannot correct) cannot match any post, so they are ignored.
      }
    }

    const counts = new Map<string, number>();
    addTerms(counts, kept, 1);
    // Topic words count even when no post contains the word itself ("devops" finds docker / kubernetes posts)
    const knownTopic = (topic: string) => this.idf.has(topicTerm(topic));
    topicsOf([...analyzed, ...kept])
      .filter(knownTopic)
      .forEach((topic) => counts.set(topicTerm(topic), 1));
    const vector = this.weigh(counts);

    const surfaces = new Map<string, string>();
    const order = new Map<string, number>();
    const terms: string[] = [];
    kept.forEach((token, position) => {
      if (!surfaces.has(token.stem)) {
        surfaces.set(token.stem, token.surface);
        order.set(token.stem, position);
        terms.push(token.surface);
      }
      if (position > 0) {
        const bigram = `${kept[position - 1].stem}_${token.stem}`;
        if (!order.has(bigram)) order.set(bigram, position - 0.5);
      }
    });

    // The user's own topic words are understood keywords too, even if no post uses that exact word
    for (const token of analyzed) {
      if (!surfaces.has(token.stem) && topicsOf([token]).some(knownTopic) && !terms.includes(token.surface)) {
        terms.push(token.surface);
      }
    }

    const correctedQuery =
      corrections.size > 0
        ? tokenize(query)
            .map((raw) => corrections.get(raw) ?? raw)
            .join(' ')
        : null;

    return { vector, terms, correctedQuery, surfaces, order };
  }

  /**
   * Closest word seen in the posts for a probably mistyped word, or null when nothing is close enough.
   * Short words are never "corrected" (too ambiguous): up to 1 edit for 5-7 letters, 2 edits for 8+.
   */
  private correct(word: string): string | null {
    if (word.length < 5 || !/^[a-z]+$/.test(word)) return null;
    const maxEdits = word.length >= 8 ? 2 : 1;
    let best: { word: string; count: number } | null = null;
    let bestDistance = Infinity;

    for (const candidate of this.wordsByInitial.get(word[0]) ?? []) {
      if (Math.abs(candidate.word.length - word.length) > maxEdits) continue;
      const distance = editDistance(word, candidate.word);
      if (distance > maxEdits) continue;
      if (distance < bestDistance || (distance === bestDistance && best !== null && candidate.count > best.count)) {
        best = candidate;
        bestDistance = distance;
      }
    }
    return best ? best.word : null;
  }

  /** Dot product of a unit vector with every document, using the inverted index. */
  private score(vector: SparseVector, exclude?: number, allow?: (docId: string) => boolean): Map<number, number> {
    const scores = new Map<number, number>();
    for (const [term, weight] of vector) {
      const posting = this.postings.get(term);
      if (!posting) continue;
      for (const [docNumber, docWeight] of posting) {
        if (docNumber === exclude) continue;
        scores.set(docNumber, (scores.get(docNumber) ?? 0) + weight * docWeight);
      }
    }
    if (allow) {
      for (const docNumber of [...scores.keys()]) {
        if (!allow(this.docIds[docNumber])) scores.delete(docNumber);
      }
    }
    return scores;
  }

  private rank(scores: Map<number, number>, topK: number, minScore: number): Array<[number, number]> {
    return [...scores.entries()]
      .filter(([, score]) => score >= minScore)
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, topK);
  }

  /**
   * The shared terms that contribute most to the similarity of two vectors, as readable keywords.
   * Phrases ("machine learning") come first, then single words that are not already part of a phrase.
   */
  private explain(
    a: SparseVector,
    b: SparseVector,
    limit: number,
    surfaceFor: (stem: string) => string,
    order?: Map<string, number>
  ): string[] {
    const [small, large] = a.size <= b.size ? [a, b] : [b, a];
    const shared: Array<[string, number]> = [];
    for (const [term, weight] of small) {
      const other = large.get(term);
      if (other !== undefined) shared.push([term, weight * other]);
    }
    const key = (value: number) => Math.round(value * 1e6);
    const position = (term: string) => order?.get(term) ?? Number.MAX_SAFE_INTEGER;
    shared.sort((x, y) => key(y[1]) - key(x[1]) || position(x[0]) - position(y[0]) || x[0].localeCompare(y[0]));

    const chosen: string[] = [];
    const covered = new Set<string>();
    for (const [term] of shared) {
      if (!term.includes('_') || chosen.length >= 2) continue;
      const parts = term.split('_');
      if (parts.some((part) => covered.has(part))) continue;
      chosen.push(term);
      parts.forEach((part) => covered.add(part));
    }
    for (const [term] of shared) {
      if (!term.includes('_') && !covered.has(term)) chosen.push(term);
    }
    const readable = chosen.map((term) => (isTopicTerm(term) ? topicName(term) : term.split('_').map(surfaceFor).join(' ')));
    return [...new Set(readable)].slice(0, limit); // a topic can have the same name as a phrase: show it once
  }

  private recordSurface(token: Token): void {
    let forms = this.surfaces.get(token.stem);
    if (!forms) {
      forms = new Map();
      this.surfaces.set(token.stem, forms);
    }
    forms.set(token.surface, (forms.get(token.surface) ?? 0) + 1);
  }

  /** Most common original spelling of a stem ("learn" -> "learning"). */
  private bestSurface(stem: string): string {
    const cached = this.bestSurfaceCache.get(stem);
    if (cached !== undefined) return cached;
    let best = stem;
    let bestCount = -1;
    for (const [form, count] of this.surfaces.get(stem) ?? []) {
      if (count > bestCount || (count === bestCount && form.length < best.length)) {
        best = form;
        bestCount = count;
      }
    }
    this.bestSurfaceCache.set(stem, best);
    return best;
  }

  /** Word to show for a stem: as written in this document, else the most common spelling overall. */
  private bestSurfaceFor(term: string, docNumber: number): string {
    return this.docSurfaces[docNumber].get(term) ?? this.bestSurface(term);
  }
}
