import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('New Features Integration Tests (Roadmap Phase 1 - 4)', () => {
  let studentToken: string;
  let seniorToken: string;
  let createdJobId: string;
  let createdQuestionId: string;

  beforeAll(async () => {
    // Student Persona login
    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@bmsce.ac.in', password: 'Student@123' });
    studentToken = studentRes.body.token;

    // Senior / Alum Persona login
    const seniorRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rahul.sharma@bmsce.ac.in', password: 'Senior@123' });
    seniorToken = seniorRes.body.token;
  });

  describe('OpenAPI / Swagger Documentation', () => {
    it('serves OpenAPI 3.0 JSON specification at /api/docs.json', async () => {
      const res = await request(app).get('/api/docs.json');
      expect(res.status).toBe(200);
      expect(res.body.openapi).toBe('3.0.3');
      expect(res.body.info.title).toContain('Campus Connect');
      expect(res.body.paths['/api/auth/register']).toBeDefined();
    });

    it('serves Swagger UI at /api/docs', async () => {
      const res = await request(app).get('/api/docs/');
      expect(res.status).toBe(200);
      expect(res.text).toContain('swagger-ui');
    });
  });

  describe('Job and Referral Board', () => {
    it('allows senior to publish a new job and referral opening', async () => {
      const res = await request(app)
        .post('/api/jobs')
        .set('Authorization', `Bearer ${seniorToken}`)
        .send({
          title: 'Associate Software Engineer - Cloud',
          companyName: 'Cisco Systems',
          jobRole: 'Cloud Developer',
          batchEligible: '2025, 2026',
          employmentType: 'Full-Time',
          location: 'Bengaluru (Cessna Business Park)',
          ctcOrStipend: '18 - 24 LPA',
          description: 'Hiring for our Cloud Security team in Bengaluru. Direct senior referral available for BMSCE students.',
          requirements: ['Python', 'Docker', 'AWS', 'DSA'],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      createdJobId = res.body.data.id;
    });

    it('lists published openings with filter support', async () => {
      const res = await request(app).get('/api/jobs');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.count).toBeGreaterThan(0);
    });

    it('allows student to submit a referral request', async () => {
      const res = await request(app)
        .post(`/api/jobs/${createdJobId}/referral-request`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          resumeUrl: 'https://example.com/priya-patel-resume.pdf',
          referralNote: 'Hi Rahul, I have 8.8 CGPA and extensive Docker & Python project work.',
          cgpa: 8.8,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('blocks duplicate referral requests for the same opening', async () => {
      const res = await request(app)
        .post(`/api/jobs/${createdJobId}/referral-request`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          referralNote: 'Trying again...',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Mock Interview and Mentorship System', () => {
    let mentorId: string;
    let mentorshipRequestId: string;

    it('lists available alumni and faculty mentors', async () => {
      const res = await request(app).get('/api/mentorship/mentors');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      // Find Rahul Sharma (the senior logged in) or use his ID
      const rahulMentor = res.body.data.find((m: any) => m.email === 'rahul.sharma@bmsce.ac.in') || res.body.data[0];
      mentorId = rahulMentor.id;
    });

    it('allows student to book a mock interview session', async () => {
      const res = await request(app)
        .post('/api/mentorship/request')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          mentorId,
          type: 'MOCK_INTERVIEW',
          targetCompany: 'Google',
          targetRole: 'Software Development Engineer',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      mentorshipRequestId = res.body.data.id;
    });

    it('fetches outgoing and incoming mentorship requests', async () => {
      const res = await request(app)
        .get('/api/mentorship/my-requests')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.outgoing.length).toBeGreaterThan(0);
    });

    it('allows mentor to update session status and meeting link', async () => {
      const res = await request(app)
        .patch(`/api/mentorship/${mentorshipRequestId}/status`)
        .set('Authorization', `Bearer ${seniorToken}`)
        .send({
          status: 'ACCEPTED',
          meetingLink: 'https://meet.google.com/bms-ce-demo',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Placement Readiness & Eligibility Predictor', () => {
    it('evaluates student profile and returns placement readiness score & company matches', async () => {
      const res = await request(app)
        .get('/api/placements/predict-eligibility')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.readinessScore).toBeGreaterThanOrEqual(0);
      expect(res.body.data.readinessScore).toBeLessThanOrEqual(100);
      expect(res.body.data.breakdown).toBeDefined();
      expect(Array.isArray(res.body.data.companyMatches)).toBe(true);
    });
  });

  describe('Interview Question Bank', () => {
    it('allows peer or student to contribute an interview question', async () => {
      const res = await request(app)
        .post('/api/questions')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          companyName: 'Microsoft',
          jobRole: 'SDE 1',
          roundName: 'Technical Round 2',
          topic: 'DSA',
          difficulty: 'Medium',
          questionTitle: 'Design an LRU Cache with O(1) Get and Put',
          questionDetails: 'Asked to implement LRU cache using Doubly Linked List and Hash Map with full corner case handling.',
          suggestedApproach: 'Use DoublyLinkedList nodes stored as values in Map<Key, Node>.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      createdQuestionId = res.body.data.id;
    });

    it('fetches interview questions with search and filter options', async () => {
      const res = await request(app).get('/api/questions?topic=DSA');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('allows upvoting a helpful interview question', async () => {
      const res = await request(app).post(`/api/questions/${createdQuestionId}/upvote`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.upvotes).toBe(1);
    });
  });

  describe('Universal Multi-Entity Search', () => {
    it('searches simultaneously across companies, posts, students, jobs, and questions', async () => {
      const res = await request(app).get('/api/search?q=Developer');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.results).toBeDefined();
      expect(res.body.results.jobs).toBeDefined();
      expect(res.body.results.students).toBeDefined();
    });
  });

  describe('Real-Time Notifications System', () => {
    it('retrieves user notifications and unread counter', async () => {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${seniorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.unreadCount).toBe('number');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('marks all notifications as read', async () => {
      const res = await request(app)
        .post('/api/notifications/read-all')
        .set('Authorization', `Bearer ${seniorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
