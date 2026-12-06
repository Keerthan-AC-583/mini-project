import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { postSchema } from '../src/validations';
import { TfidfModel } from '../src/ml';
import { toDocument, stripBoilerplate } from '../src/services/postDocument';
import { SENIOR_POSTS, DEMO_TAG } from '../prisma/seedData/seniorPosts';

describe('seed data: sample senior posts', () => {
  it('has unique titles and every post passes the same validation as the create-post API', () => {
    const titles = SENIOR_POSTS.map((p) => p.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const post of SENIOR_POSTS) {
      const result = postSchema.safeParse({
        title: post.title,
        content: post.content + DEMO_TAG,
        postType: post.postType,
        companyName: post.companyName,
        jobRole: post.jobRole,
        recruitmentYear: post.recruitmentYear,
      });
      expect(result.success, post.title).toBe(true);
    }
  });

  it('is written by senior accounts that exist in the project dataset', () => {
    const csv = fs.readFileSync(path.resolve(__dirname, '..', 'data', 'csv', 'users.csv'), 'utf-8');
    const users: Array<{ email: string; role: string }> = parse(csv, { columns: true, bom: true, skip_empty_lines: true });
    const seniors = new Set(users.filter((u) => u.role === 'SENIOR_ALUMNI').map((u) => u.email.toLowerCase()));
    for (const post of SENIOR_POSTS) {
      expect(seniors.has(post.author.toLowerCase()), `${post.author} is not a senior in users.csv`).toBe(true);
    }
  });

  it('marks every post as demo content', () => {
    expect(DEMO_TAG).toMatch(/DEMO POST/);
  });
});

describe('TF-IDF search over the sample senior posts', () => {
  const rows = SENIOR_POSTS.map((p, i) => ({
    id: `s${i}`,
    title: p.title,
    content: p.content + DEMO_TAG,
    postType: p.postType,
    companyName: p.companyName ?? null,
    jobRole: p.jobRole ?? null,
  }));
  const titleOf = new Map(rows.map((r) => [r.id, r.title]));
  const model = new TfidfModel().fit(rows.map(toDocument));
  const top = (query: string, n = 1) => model.search(query, { topK: n }).hits.map((h) => titleOf.get(h.id));

  it.each([
    ['machine learning internship', 'Machine learning internship: what I actually worked on'],
    ['tf-idf cosine similarity', 'Movie recommender using TF-IDF and cosine similarity'],
    ['docker kubernetes', 'Docker and Kubernetes in one weekend: a student roadmap'],
    ['github actions pipeline', 'CI/CD pipeline with GitHub Actions for your mini project'],
    ['sql joins window functions', 'SQL joins and window functions: interview cheat sheet'],
    ['react node postgresql', 'Full stack project with React, Node.js and PostgreSQL: lessons learned'],
    ['capture the flag', 'Capture the flag for beginners: how to start'],
    ['flutter', 'Flutter vs React Native for a college project'],
    ['esp32 mqtt sensor', 'IoT home monitoring project using ESP32 and MQTT'],
    ['resume', 'Resume tips that got me shortlisted'],
    ['deadlock paging', 'Operating systems quick revision: scheduling, deadlocks and paging'],
    ['tcp udp http', 'Computer networks interview questions: TCP, UDP and HTTP'],
    ['system design', 'System design basics for freshers'],
    ['selenium testing', 'Software testing career: manual vs automation with Selenium'],
    ['airflow etl pipeline', 'ETL pipeline project using Python and Apache Airflow'],
    ['pull request open source', 'Open source contribution for beginners: your first pull request'],
  ])('"%s" finds the right post first', (query, expected) => {
    expect(top(query)[0]).toBe(expected);
  });

  it('understands abbreviations and typos on real text', () => {
    expect(top('ML')[0]).toMatch(/machine learning|Movie recommender|NLP|Deep learning/i);
    expect(top('kuberentes docker')[0]).toBe('Docker and Kubernetes in one weekend: a student roadmap');
    expect(model.search('machne lerning').correctedQuery).toBe('machine learning');
  });

  it('finds the placement experiences with company and role words', () => {
    expect(top('BluePeak SDE interview')[0]).toBe('Software development engineer interview at BluePeak Systems');
    expect(top('data analyst')[0]).toBe('Data analyst interview experience: Excel, SQL and dashboards');
  });

  it('groups the machine-learning posts together as related posts', () => {
    const recommenderId = rows.find((r) => r.title.startsWith('Movie recommender'))!.id;
    const related = model.related(recommenderId, { topK: 3 }).map((r) => titleOf.get(r.id)!);
    expect(related.some((t) => /NLP basics|machine learning|Deep learning/i.test(t))).toBe(true);
  });

  it('relates DevOps posts to each other rather than to unrelated topics', () => {
    const dockerId = rows.find((r) => r.title.startsWith('Docker and Kubernetes'))!.id;
    const related = model.related(dockerId, { topK: 3 }).map((r) => titleOf.get(r.id)!);
    expect(related.some((t) => /CI\/CD|AWS/i.test(t))).toBe(true);
  });

  it('removes the demo tag (and the legacy demo-post boilerplate) before training', () => {
    expect(stripBoilerplate('Hello world.' + DEMO_TAG)).not.toMatch(/demo post|sample content|mini project/i);
    expect(
      stripBoilerplate("[DEMO POST] Sample career advice text for UI testing. Not a real student's account.").replace(/\s+/g, ' ').trim()
    ).toBe('Sample career advice');
    const doc = toDocument({ id: 'x', title: 'T', content: 'Docker basics.' + DEMO_TAG, postType: 'ACADEMIC_NOTES', companyName: null, jobRole: null });
    expect(doc.fields.map((f) => f.text).join(' ')).not.toMatch(/DEMO POST/);
  });
});
