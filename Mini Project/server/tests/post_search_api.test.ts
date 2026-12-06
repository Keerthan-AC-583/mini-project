import { describe, it, expect, beforeAll, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';

/**
 * These tests run against an in-memory fake of the database layer, so they need no database,
 * are deterministic, and never write into the dataset files of the project.
 */
const { fakePrisma, store } = vi.hoisted(() => {
  type Row = Record<string, any>;
  const store = { users: [] as Row[], posts: [] as Row[] };

  const attach = (post: Row) => ({
    ...post,
    author: store.users.find((u) => u.id === post.authorId),
    likes: [],
    savedBy: [],
    _count: { likes: 0, comments: 0 },
  });

  const fakePrisma = {
    post: {
      count: async () => store.posts.length,
      findUnique: async ({ where }: Row) => store.posts.find((p) => p.id === where.id) ?? null,
      findMany: async (args: Row = {}) => {
        let rows = [...store.posts];
        const ids: string[] | undefined = args.where?.id?.in;
        if (ids) rows = rows.filter((p) => ids.includes(p.id));
        if (args.orderBy?.createdAt === 'desc') rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        if (args.skip) rows = rows.slice(args.skip);
        if (args.take) rows = rows.slice(0, args.take);
        if (args.select) return rows.map((p) => Object.fromEntries(Object.keys(args.select).map((key) => [key, p[key]])));
        return args.include ? rows.map(attach) : rows;
      },
      create: async ({ data, include }: Row) => {
        const row = { id: `post-new-${store.posts.length + 1}`, createdAt: new Date(), ...data };
        store.posts.push(row);
        return include ? attach(row) : row;
      },
      delete: async ({ where }: Row) => {
        store.posts = store.posts.filter((p) => p.id !== where.id);
      },
    },
    user: {
      findUnique: async ({ where }: Row) => store.users.find((u) => u.email === where.email) ?? null,
    },
  };

  return { fakePrisma, store };
});

vi.mock('../src/prisma', () => ({ prisma: fakePrisma }));
vi.mock('../src/services/dataFileSyncService', () => ({
  dataFileSync: new Proxy({}, { get: () => () => undefined }),
}));

import app from '../src/app';

const PASSWORD = 'Test@12345';

const profile = (fullName: string, headline: string, graduationYear: number) => ({
  fullName,
  headline,
  department: 'CSE',
  currentSemester: null,
  graduationYear,
  profilePhoto: null,
});

const seedPost = (id: string, title: string, content: string, postType: string, minutesAgo: number, extra: Record<string, unknown> = {}) => ({
  id,
  authorId: 'u-senior',
  title,
  content,
  postType,
  companyName: null,
  jobRole: null,
  recruitmentYear: null,
  isVerifiedPlacementPost: false,
  mediaUrls: '[]',
  createdAt: new Date(Date.now() - minutesAgo * 60_000),
  ...extra,
});

const login = (email: string, loginAs?: string, password = PASSWORD) =>
  request(app).post('/api/auth/login').send({ email, password, loginAs });

let seniorToken = '';
let studentToken = '';

beforeAll(async () => {
  const passwordHash = bcrypt.hashSync(PASSWORD, 4);
  store.users = [
    { id: 'u-student', email: 'ananya.test@bmsce.ac.in', role: 'STUDENT', isActive: true, passwordHash, profile: profile('Ananya Test', 'CSE Student', 2028) },
    { id: 'u-senior', email: 'senior.test@bmsce.ac.in', role: 'SENIOR_ALUMNI', isActive: true, passwordHash, profile: profile('Senior Test', 'SDE at Acme Tech', 2023) },
  ];
  store.posts = [
    seedPost('p-sde', 'How I cracked the SDE internship', 'Focused on DSA, solved 400 LeetCode problems, practiced system design basics and mock interviews.', 'INTERNSHIP_EXPERIENCE', 10),
    seedPost('p-ml', 'Machine learning internship at a startup', 'Worked on a recommendation system using Python, scikit-learn and TF-IDF. Learned model evaluation and deployment.', 'INTERNSHIP_EXPERIENCE', 20),
    seedPost('p-churn', 'Data science project: customer churn prediction', 'Built a classification model with pandas and scikit-learn, compared random forest and logistic regression.', 'PROJECT_SHOWCASE', 30),
    seedPost('p-react', 'React and Node.js full stack project showcase', 'Built a campus marketplace with React, Node.js, Express and MongoDB. Deployed on Vercel.', 'PROJECT_SHOWCASE', 40),
    seedPost('p-dbms', 'DBMS and SQL interview questions', 'Normalization, ACID properties, joins, indexing and transactions are asked in every interview.', 'ACADEMIC_NOTES', 50),
    seedPost('p-os', 'Operating systems cheat sheet', 'Process scheduling, deadlocks, paging, memory management and semaphores explained quickly.', 'ACADEMIC_NOTES', 60),
    seedPost('p-hr', 'Placement experience: Infosys HR round', 'HR questions about strengths, weaknesses, relocation and why Infosys. Be honest and confident.', 'PLACEMENT_EXPERIENCE', 70, { companyName: 'Infosys', jobRole: 'Systems Engineer' }),
    seedPost('p-sysdesign', 'System design preparation roadmap', 'Learn load balancing, caching, database sharding, message queues and design a URL shortener.', 'CAREER_ADVICE', 80),
    seedPost('p-demo', '[DEMO POST] Sample career advice text...', "[DEMO POST] Sample career advice text for UI testing. Not a real student's account.", 'CAREER_ADVICE', 90),
  ];

  seniorToken = (await login('senior.test@bmsce.ac.in', 'SENIOR_ALUMNI')).body.token;
  studentToken = (await login('ananya.test@bmsce.ac.in', 'STUDENT')).body.token;
});

describe('GET /api/posts/search (TF-IDF smart search)', () => {
  it('ranks posts by relevance and explains the match', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'machine learning internship' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.meta).toMatchObject({ model: 'tfidf-cosine', fallback: false });
    expect(res.body.meta.indexedPosts).toBe(9);

    const [top] = res.body.data;
    expect(top.id).toBe('p-ml');
    expect(top.score).toBeGreaterThan(0.3);
    expect(top.score).toBeLessThanOrEqual(1);
    expect(top.matchedTerms.join(' ')).toMatch(/machine learning/);
    expect(res.body.keywords).toEqual(expect.arrayContaining(['machine', 'learning', 'internship']));
    expect(res.body.total).toBe(res.body.data.length);
  });

  it('returns full post objects that the existing PostCard can render', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'sql joins' });
    const post = res.body.data[0];
    expect(post.id).toBe('p-dbms');
    expect(post).toMatchObject({
      title: 'DBMS and SQL interview questions',
      postType: 'ACADEMIC_NOTES',
      likesCount: 0,
      commentsCount: 0,
      isLikedByMe: false,
      isSavedByMe: false,
      mediaUrls: [],
      author: { id: 'u-senior', fullName: 'Senior Test', role: 'SENIOR_ALUMNI' },
    });
  });

  it('adds related posts that are not already in the results', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'machine learning', limit: 1, relatedLimit: 3 });
    expect(res.body.data.map((p: any) => p.id)).toEqual(['p-ml']);
    const related = res.body.related;
    expect(related.length).toBeGreaterThan(0);
    expect(related.map((p: any) => p.id)).not.toContain('p-ml');
    expect(related[0]).toMatchObject({ relatedTo: 'Machine learning internship at a startup' });
    expect(related[0].matchedTerms.length).toBeGreaterThan(0);
  });

  it('corrects typos and reports the corrected query', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'machne lerning' });
    expect(res.body.correctedQuery).toBe('machine learning');
    expect(res.body.data[0].id).toBe('p-ml');
  });

  it('can be limited to one post type', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'built project', postType: 'PROJECT_SHOWCASE' });
    expect(res.body.data.length).toBeGreaterThan(0);
    res.body.data.forEach((p: any) => expect(p.postType).toBe('PROJECT_SHOWCASE'));
  });

  it('removes the demo-post boilerplate so demo text does not match by accident', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'real student account testing' });
    expect(res.body.data.map((p: any) => p.id)).not.toContain('p-demo');
  });

  it('falls back to plain text matching for a word fragment the model does not know', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'ocess' }); // part of "Process scheduling"
    expect(res.status).toBe(200);
    expect(res.body.meta.fallback).toBe(true);
    expect(res.body.data.map((p: any) => p.id)).toEqual(['p-os']);
    expect(res.body.data[0].score).toBe(0);
  });

  it('returns an empty list (not an error) for unknown words', async () => {
    const res = await request(app).get('/api/posts/search').query({ q: 'zzzzqqqq' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.related).toEqual([]);
  });

  it('validates the query', async () => {
    expect((await request(app).get('/api/posts/search')).status).toBe(400);
    expect((await request(app).get('/api/posts/search').query({ q: 'a' })).status).toBe(400);
    expect((await request(app).get('/api/posts/search').query({ q: 'x'.repeat(201) })).status).toBe(400);
    expect((await request(app).get('/api/posts/search').query({ q: 'sql', postType: 'NOPE' })).status).toBe(400);
  });
});

describe('GET /api/posts/:id/related', () => {
  it('returns similar posts and automatic topic keywords', async () => {
    const res = await request(app).get('/api/posts/p-ml/related').query({ limit: 3 });
    expect(res.status).toBe(200);
    expect(res.body.postId).toBe('p-ml');
    expect(res.body.topics.length).toBeGreaterThan(0);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data.map((p: any) => p.id)).not.toContain('p-ml');
    expect(res.body.data.map((p: any) => p.id)).toContain('p-churn');
  });

  it('answers 404 for a post that does not exist', async () => {
    const res = await request(app).get('/api/posts/no-such-post/related');
    expect(res.status).toBe(404);
  });
});

describe('Seniors add posts, students cannot', () => {
  const newPost = {
    title: 'Kubernetes deployment guide for beginners',
    content: 'Pods, services and ingress explained step by step, with a sample cluster you can run on your laptop.',
    postType: 'ACADEMIC_NOTES',
  };

  it('requires a login', async () => {
    expect((await request(app).post('/api/posts').send(newPost)).status).toBe(401);
  });

  it('refuses student accounts', async () => {
    const res = await request(app).post('/api/posts').set('Authorization', `Bearer ${studentToken}`).send(newPost);
    expect(res.status).toBe(403);
  });

  it('lets a senior add a post that is searchable immediately and shows up as related', async () => {
    // warm the index first, so this really tests that the index is refreshed after a new post
    const before = await request(app).get('/api/posts/search').query({ q: 'kubernetes ingress' });
    expect(before.body.data).toEqual([]);

    const created = await request(app).post('/api/posts').set('Authorization', `Bearer ${seniorToken}`).send(newPost);
    expect(created.status).toBe(201);
    expect(created.body.post.author.role).toBe('SENIOR_ALUMNI');

    const after = await request(app).get('/api/posts/search').query({ q: 'kubernetes ingress' });
    expect(after.body.data[0].id).toBe(created.body.post.id);
    expect(after.body.meta.indexedPosts).toBe(10);

    const related = await request(app).get(`/api/posts/${created.body.post.id}/related`);
    expect(related.status).toBe(200);
  });

  it('removes a deleted post from the search results', async () => {
    const found = await request(app).get('/api/posts/search').query({ q: 'kubernetes ingress' });
    const id = found.body.data[0].id;
    const del = await request(app).delete(`/api/posts/${id}`).set('Authorization', `Bearer ${seniorToken}`);
    expect(del.status).toBe(200);
    const again = await request(app).get('/api/posts/search').query({ q: 'kubernetes ingress' });
    expect(again.body.data.map((p: any) => p.id)).not.toContain(id);
  });
});

describe('existing endpoints keep working', () => {
  it('GET /api/posts still returns the feed in the same shape', async () => {
    const res = await request(app).get('/api/posts').query({ limit: 3 });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        title: expect.any(String),
        likesCount: 0,
        commentsCount: 0,
        isLikedByMe: false,
        isSavedByMe: false,
        mediaUrls: [],
        author: expect.objectContaining({ fullName: 'Senior Test', headline: 'SDE at Acme Tech', role: 'SENIOR_ALUMNI' }),
      })
    );
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 3 });
  });

  it('universal search ranks posts with the model', async () => {
    const res = await request(app).get('/api/search').query({ q: 'machine learning', category: 'posts' });
    expect(res.status).toBe(200);
    const [top] = res.body.results.posts;
    expect(top.id).toBe('p-ml');
    expect(top.score).toBeGreaterThan(0.3);
    expect(top.author.profile.fullName).toBe('Senior Test');
  });
});

describe('Student login and Senior login', () => {
  it('lets each kind of user in through their own login', async () => {
    const student = await login('ananya.test@bmsce.ac.in', 'STUDENT');
    expect(student.status).toBe(200);
    expect(student.body.user.role).toBe('STUDENT');

    const senior = await login('senior.test@bmsce.ac.in', 'SENIOR_ALUMNI');
    expect(senior.status).toBe(200);
    expect(senior.body.user.role).toBe('SENIOR_ALUMNI');
  });

  it('sends a senior who used the Student login to the right place', async () => {
    const res = await login('senior.test@bmsce.ac.in', 'STUDENT');
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false, wrongPortal: true, actualRole: 'SENIOR_ALUMNI' });
    expect(res.body.error).toMatch(/Senior login/);
    expect(res.body.token).toBeUndefined();
  });

  it('sends a student who used the Senior login to the right place', async () => {
    const res = await login('ananya.test@bmsce.ac.in', 'SENIOR_ALUMNI');
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ wrongPortal: true, actualRole: 'STUDENT' });
    expect(res.body.error).toMatch(/Student login/);
  });

  it('still works without a login type (existing clients)', async () => {
    expect((await login('senior.test@bmsce.ac.in')).status).toBe(200);
    expect((await login('ananya.test@bmsce.ac.in')).status).toBe(200);
  });

  it('does not reveal the account type when the password is wrong', async () => {
    const res = await login('senior.test@bmsce.ac.in', 'STUDENT', 'wrong-password');
    expect(res.status).toBe(401);
    expect(res.body.wrongPortal).toBeUndefined();
  });

  it('rejects an unknown login type', async () => {
    const res = await login('senior.test@bmsce.ac.in', 'ADMINISTRATOR');
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });
});
