import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('Role-Based Access Control & Content Integrity Tests', () => {
  let studentToken: string;
  let adminToken: string;

  beforeAll(async () => {
    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@bmsce.ac.in', password: 'Student@123' });
    studentToken = studentRes.body.token;

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@bmsce.ac.in', password: 'Admin@123', adminCode: '2028' });
    adminToken = adminRes.body.token;
  });

  it('prevents students from accessing admin-only audit logs', async () => {
    const res = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows administrator to access audit logs', async () => {
    const res = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('strictly blocks student accounts from creating posts', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Interview Experience at Acme Tech',
        content: 'Detailed 3-round interview experience with coding questions.',
        postType: 'PLACEMENT_EXPERIENCE',
        companyName: 'Acme Tech',
        jobRole: 'Frontend Developer',
        recruitmentYear: 2025,
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('restricted');
  });

  it('allows administrator to create official campus posts', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Official Placement Drive: Acme Tech Campus Drive',
        content: 'Registration is now open for eligible 6th & 8th semester students.',
        postType: 'CAMPUS_ANNOUNCEMENT',
        companyName: 'Acme Tech',
        jobRole: 'Software Engineer',
        recruitmentYear: 2026,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.post.title).toContain('Acme Tech');
  });
});
