import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/prisma';

describe('Semester Roadmaps & Progress Tracking Tests', () => {
  let studentToken: string;
  let sampleTopicId: string;

  beforeAll(async () => {
    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@bmsce.ac.in', password: 'Student@123' });
    studentToken = studentRes.body.token;

    const topic = await prisma.roadmapTopic.findFirst();
    sampleTopicId = topic!.id;
  });

  it('retrieves 8 semesters for the BMSCE curriculum', async () => {
    const res = await request(app).get('/api/roadmaps');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    const core = res.body.data.find((r: any) => r.trackSlug === 'core-bmsce');
    expect(core.semesters.length).toBe(8);
  });

  it('retrieves detailed topics for Semester 5', async () => {
    const res = await request(app)
      .get('/api/roadmaps/semester/5')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.semesterNumber).toBe(5);
    expect(res.body.data.topics.length).toBeGreaterThan(0);
    expect(res.body.data.progressSummary).toBeDefined();
  });

  it('correctly updates and persists student roadmap progress', async () => {
    // Mark topic completed
    const markRes = await request(app)
      .patch('/api/roadmaps/progress')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        topicId: sampleTopicId,
        completed: true,
        notes: 'Revised concepts and solved practice problems.',
      });

    expect(markRes.status).toBe(200);
    expect(markRes.body.success).toBe(true);
    expect(markRes.body.data.completed).toBe(true);

    // Verify progress summary reflects progress
    const summaryRes = await request(app)
      .get('/api/roadmaps/progress/summary')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.completedTopics).toBeGreaterThan(0);
    expect(summaryRes.body.data.overallPercentage).toBeGreaterThan(0);
  });
});
