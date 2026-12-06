import { describe, it, expect } from 'vitest';
import { TfidfModel, TfidfDocument, analyze, editDistance, porterStem } from '../src/ml';

describe('Porter stemmer', () => {
  const cases: Array<[string, string]> = [
    // examples from Porter's original paper
    ['caresses', 'caress'],
    ['ponies', 'poni'],
    ['cats', 'cat'],
    ['agreed', 'agre'],
    ['plastered', 'plaster'],
    ['motoring', 'motor'],
    ['sing', 'sing'],
    ['conflated', 'conflat'],
    ['troubled', 'troubl'],
    ['sized', 'size'],
    ['hopping', 'hop'],
    ['falling', 'fall'],
    ['happy', 'happi'],
    ['relational', 'relat'],
    ['conditional', 'condit'],
    ['generalization', 'gener'],
    ['electrical', 'electr'],
    ['hopeful', 'hope'],
    ['goodness', 'good'],
    ['adjustment', 'adjust'],
    ['adoption', 'adopt'],
    ['controll', 'control'],
    ['roll', 'roll'],
  ];
  it.each(cases)('stems %s -> %s', (word, stem) => {
    expect(porterStem(word)).toBe(stem);
  });

  it('maps different forms of the same word to one stem', () => {
    const forms = ['interview', 'interviews', 'interviewing', 'interviewed'].map(porterStem);
    expect(new Set(forms).size).toBe(1);
    expect(new Set(['code', 'coding', 'codes'].map(porterStem)).size).toBe(1);
    expect(new Set(['develop', 'developer', 'developing', 'development'].map(porterStem)).size).toBe(1);
  });
});

describe('text analyzer', () => {
  it('removes stop-words and stems the rest', () => {
    const stems = analyze('How to crack the interviews at a product company').map((t) => t.stem);
    expect(stems).toEqual(['crack', 'interview', 'product', 'compani']);
  });

  it('expands placement abbreviations', () => {
    const stems = analyze('ML and DSA').map((t) => t.stem);
    expect(stems).toEqual(expect.arrayContaining(['machin', 'learn', 'data', 'structur', 'algorithm']));
    expect(stems).not.toContain('ml');
  });

  it('keeps technology names that contain symbols', () => {
    const stems = analyze('C++, C# and Node.js').map((t) => t.stem);
    expect(stems).toEqual(['cpp', 'csharp', 'nodejs']);
  });

  it('returns nothing for empty or stop-word-only text', () => {
    expect(analyze('')).toEqual([]);
    expect(analyze('the of and to')).toEqual([]);
  });

  it('does not break on words that look like object properties', () => {
    expect(() => analyze('constructor toString __proto__ hasOwnProperty')).not.toThrow();
  });
});

describe('editDistance', () => {
  it('counts insertions, substitutions and swaps as one edit', () => {
    expect(editDistance('learn', 'lern')).toBe(1);
    expect(editDistance('learn', 'laern')).toBe(1);
    expect(editDistance('react', 'raect')).toBe(1);
    expect(editDistance('abc', 'abc')).toBe(0);
  });
});

const doc = (id: string, title: string, content: string, extra = ''): TfidfDocument => ({
  id,
  fields: [
    { text: title, weight: 3 },
    { text: extra, weight: 2 },
    { text: content, weight: 1 },
  ],
});

const corpus: TfidfDocument[] = [
  doc('sde', 'How I cracked the Google SDE internship', 'Focused on DSA, solved 400 LeetCode problems, practiced system design basics and mock interviews.'),
  doc('ml', 'Machine learning internship at a startup', 'Worked on a recommendation system using Python, scikit-learn and TF-IDF. Learned model evaluation and deployment.'),
  doc('churn', 'Data science project: customer churn prediction', 'Built a classification model with pandas and scikit-learn, compared random forest and logistic regression.'),
  doc('resume', 'Resume tips for freshers', 'Keep it one page, highlight projects, add GitHub links and quantify your impact.'),
  doc('react', 'React and Node.js full stack project showcase', 'Built a campus marketplace with React, Node.js, Express and MongoDB. Deployed on Vercel.'),
  doc('dbms', 'DBMS and SQL interview questions', 'Normalization, ACID properties, joins, indexing and transactions are asked in every interview.'),
  doc('os', 'Operating systems cheat sheet', 'Process scheduling, deadlocks, paging, memory management and semaphores explained quickly.'),
  doc('hr', 'Placement experience: Infosys HR round', 'HR questions about strengths, weaknesses, relocation and why Infosys. Be honest and confident.'),
  doc('sysdesign', 'System design preparation roadmap', 'Learn load balancing, caching, database sharding, message queues and design a URL shortener.'),
  doc('oss', 'Open source contribution guide', 'Start with good first issues on GitHub, read the contributing guide and send small pull requests.'),
];

const model = new TfidfModel().fit(corpus);

describe('TfidfModel.search', () => {
  it('ranks the most relevant post first', () => {
    expect(model.search('machine learning internship').hits[0].id).toBe('ml');
    expect(model.search('sql joins and indexing').hits[0].id).toBe('dbms');
    expect(model.search('deadlock and paging').hits[0].id).toBe('os');
    expect(model.search('hr round questions').hits[0].id).toBe('hr');
  });

  it('matches different word forms (stemming)', () => {
    expect(model.search('interviews').hits.map((h) => h.id)).toEqual(expect.arrayContaining(['sde', 'dbms']));
    expect(model.search('deployed').hits[0].id).toBe('react');
  });

  it('understands abbreviations on both sides', () => {
    // "ML" in the query, "machine learning" in the post
    expect(model.search('ML').hits[0].id).toBe('ml');
    // "DSA" in the post, "data structures" in the query
    expect(model.search('data structures').hits[0].id).toBe('sde');
  });

  it('rewards phrase matches and title matches', () => {
    const hits = model.search('system design').hits.map((h) => h.id);
    expect(hits[0]).toBe('sysdesign'); // in the title
    expect(hits).toContain('sde'); // only mentioned in the content
  });

  it('corrects small typos and tells the user what it searched for', () => {
    const outcome = model.search('machne lerning intrnship');
    expect(outcome.correctedQuery).toBe('machine learning internship');
    expect(outcome.hits[0].id).toBe('ml');
  });

  it('does not "correct" short words or valid words that no post uses', () => {
    // "test" must not become "text", "testing" must not become "text", "real" must not become "read"
    const typoModel = new TfidfModel().fit([doc('t', 'Sample career advice text', 'Plain text about reading.')]);
    expect(typoModel.search('test').correctedQuery).toBeNull();
    expect(typoModel.search('testing').correctedQuery).toBeNull();
    expect(typoModel.search('real').correctedQuery).toBeNull();
    expect(typoModel.search('testing').hits).toEqual([]);
  });

  it('never "corrects" the words an abbreviation expands to', () => {
    const outcome = model.search('NLP');
    expect(outcome.correctedQuery).toBeNull();
  });

  it('does not report a correction when nothing was misspelled', () => {
    expect(model.search('machine learning').correctedQuery).toBeNull();
  });

  it('explains every hit with readable keywords that came from the query', () => {
    const [top] = model.search('machine learning internship').hits;
    expect(top.terms.length).toBeGreaterThan(0);
    expect(top.terms.join(' ')).toMatch(/machine learning/);
    expect(top.terms.join(' ')).toMatch(/internship/);
  });

  it('returns scores between 0 and 1, sorted from best to worst', () => {
    const { hits } = model.search('github projects and resume');
    expect(hits.length).toBeGreaterThan(1);
    hits.forEach((h) => {
      expect(h.score).toBeGreaterThan(0);
      expect(h.score).toBeLessThanOrEqual(1);
    });
    const scores = hits.map((h) => h.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it('respects topK, minScore and the allow filter', () => {
    expect(model.search('project', { topK: 2 }).hits.length).toBeLessThanOrEqual(2);
    expect(model.search('project', { minScore: 0.99 }).hits).toEqual([]);
    const onlyResume = model.search('project github', { allow: (id) => id === 'resume' }).hits;
    expect(onlyResume.map((h) => h.id)).toEqual(['resume']);
  });

  it('returns no hits for empty, stop-word or unknown queries', () => {
    expect(model.search('').hits).toEqual([]);
    expect(model.search('the and of').hits).toEqual([]);
    expect(model.search('zzzzqqqq').hits).toEqual([]);
  });

  it('works on an empty model', () => {
    const empty = new TfidfModel().fit([]);
    expect(empty.search('anything').hits).toEqual([]);
    expect(empty.related('x')).toEqual([]);
  });
});

describe('TfidfModel.related', () => {
  it('finds posts on the same topic and never returns the post itself', () => {
    const related = model.related('ml', { topK: 3 });
    expect(related.length).toBeGreaterThan(0);
    expect(related.map((r) => r.id)).not.toContain('ml');
    // the data-science post shares scikit-learn / model with the ML post
    expect(related.map((r) => r.id)).toContain('churn');
  });

  it('explains why two posts are related', () => {
    const related = model.related('ml', { topK: 5 }).find((r) => r.id === 'churn');
    expect(related?.terms.join(' ')).toMatch(/scikit|model/);
  });

  it('gives an unrelated post a low score or no entry', () => {
    const related = model.related('os', { topK: 10, minScore: 0.01 });
    const resume = related.find((r) => r.id === 'resume');
    expect(resume?.score ?? 0).toBeLessThan(0.1);
  });

  it('returns an empty list for an unknown post id', () => {
    expect(model.related('does-not-exist')).toEqual([]);
  });

  it('treats identical posts as maximally similar', () => {
    const twins = new TfidfModel().fit([
      doc('a', 'Kubernetes deployment guide', 'Pods, services and ingress explained.'),
      doc('b', 'Kubernetes deployment guide', 'Pods, services and ingress explained.'),
      doc('c', 'Cooking pasta', 'Boil water and add salt.'),
    ]);
    expect(twins.related('a')[0]).toMatchObject({ id: 'b', score: 1 });
  });
});

describe('TfidfModel.keywords', () => {
  it('returns the most distinctive words of a post', () => {
    const words = model.keywords('dbms', 5).join(' ');
    expect(words).toMatch(/sql|normalization|joins|indexing|transactions/);
  });
  it('returns an empty list for an unknown post', () => {
    expect(model.keywords('nope')).toEqual([]);
  });
});

describe('topic vocabulary', () => {
  const topicModel = new TfidfModel().fit([
    doc('docker', 'Docker basics', 'Build an image and run a container.'),
    doc('k8s', 'Kubernetes cluster setup', 'Pods and deployments on minikube.'),
    doc('pasta', 'Cooking pasta', 'Boil water, add salt and cook for ten minutes.'),
    doc('xss', 'Cross site scripting', 'Escape user input to stop XSS attacks.'),
  ]);

  it('relates posts on the same topic even when they share no word', () => {
    const related = topicModel.related('docker', { topK: 3 });
    expect(related.map((r) => r.id)).toContain('k8s');
    expect(related.find((r) => r.id === 'k8s')?.terms).toContain('devops cloud');
    expect(related.map((r) => r.id)).not.toContain('pasta');
  });

  it('finds posts by topic name', () => {
    const ids = topicModel.search('devops').hits.map((h) => h.id);
    expect(ids).toEqual(expect.arrayContaining(['docker', 'k8s']));
    expect(ids).not.toContain('pasta');
    expect(topicModel.search('security').hits[0].id).toBe('xss');
  });

  it('lists the topic first among the keywords of a post', () => {
    expect(topicModel.keywords('docker', 3)[0]).toBe('devops cloud');
  });
});
