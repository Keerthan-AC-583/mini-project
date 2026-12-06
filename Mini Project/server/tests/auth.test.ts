import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('Authentication & College Email Policy Tests', () => {
  it('allows registration with authorized @bmsce.ac.in college email', async () => {
    const timestamp = Date.now();
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Test BMSCE Student',
        email: `student.${timestamp}@bmsce.ac.in`,
        collegeId: `1BM22CS${timestamp.toString().slice(-3)}`,
        department: 'CSE',
        currentSemester: 6,
        graduationYear: 2026,
        password: 'ValidPassword@123',
        role: 'STUDENT',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(`student.${timestamp}@bmsce.ac.in`);
    expect(res.body.token).toBeDefined();
  });

  it('rejects registration with unauthorized non-college email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'External Person',
        email: 'random.outsider@gmail.com',
        collegeId: '1BM99XX999',
        department: 'CSE',
        currentSemester: 4,
        graduationYear: 2026,
        password: 'Password@123',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('College-Exclusive Platform');
  });

  it('rejects login with incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@bmsce.ac.in',
        password: 'WrongPassword123',
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('logs in successfully with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@bmsce.ac.in',
        password: 'Admin@123',
        adminCode: '2028',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.role).toBe('ADMINISTRATOR');
    expect(res.body.token).toBeDefined();
  });
});
