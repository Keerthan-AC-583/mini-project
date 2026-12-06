import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/prisma';

describe('Admin Security Passcode (2028) & 1-to-1 Messaging Tests', () => {
  let studentToken: string;
  let seniorToken: string;
  let priyaId: string;
  let rahulId: string;

  beforeAll(async () => {
    // Login Priya (Student)
    const priyaRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@bmsce.ac.in', password: 'Student@123' });
    studentToken = priyaRes.body.token;
    priyaId = priyaRes.body.user.id;

    // Login Rahul (Senior)
    const rahulRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rahul.sharma@bmsce.ac.in', password: 'Senior@123' });
    seniorToken = rahulRes.body.token;
    rahulId = rahulRes.body.user.id;
  });

  describe('Admin Security Passcode 2028 Enforcement', () => {
    it('rejects admin login without security passcode 2028', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@bmsce.ac.in',
          password: 'Admin@123',
          adminCode: '9999', // wrong code
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.requiresAdminCode).toBe(true);
      expect(res.body.error).toContain('2028');
    });

    it('allows admin login when security passcode 2028 is provided', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@bmsce.ac.in',
          password: 'Admin@123',
          adminCode: '2028', // correct code
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('ADMINISTRATOR');
    });

    it('rejects admin registration if passcode 2028 is missing or incorrect', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Unauthorized Admin',
          email: 'fakeadmin@bmsce.ac.in',
          collegeId: '1BM-ADMIN-FAKE',
          department: 'CSE',
          currentSemester: 8,
          graduationYear: 2024,
          password: 'Password@123',
          role: 'ADMINISTRATOR',
          adminCode: '1234', // wrong code
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('2028');
    });

    it('rejects persona switch to admin without passcode 2028', async () => {
      const res = await request(app)
        .post('/api/auth/switch-account')
        .send({ role: 'ADMINISTRATOR' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('allows persona switch to admin with passcode 2028', async () => {
      const res = await request(app)
        .post('/api/auth/switch-account')
        .send({ role: 'ADMINISTRATOR', adminCode: '2028' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('ADMINISTRATOR');
    });
  });

  describe('1-to-1 Junior & Senior Messaging Rules', () => {
    it('allows messaging between connected junior and senior', async () => {
      // Priya and Rahul are pre-seeded as ACCEPTED connections
      const res = await request(app)
        .post(`/api/messages/${rahulId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ content: 'Hello Rahul! Wanted to ask about BluePeak Systems interview process.' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message.content).toContain('BluePeak Systems');
      expect(res.body.message.senderId).toBe(priyaId);
      expect(res.body.message.receiverId).toBe(rahulId);
    });

    it('retrieves conversation thread for accepted connection', async () => {
      const res = await request(app)
        .get(`/api/messages/${rahulId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.isConnected).toBe(true);
      expect(res.body.messages.length).toBeGreaterThan(0);
    });

    it('blocks messaging if connection is NOT accepted by the recipient', async () => {
      // Create a student who is NOT connected to Rahul
      const unconnectedUser = await prisma.user.create({
        data: {
          email: `newstudent.${Date.now()}@bmsce.ac.in`,
          passwordHash: 'dummy',
          role: 'STUDENT',
          collegeId: `1BM23CS${Date.now().toString().slice(-4)}`,
        },
      });

      const loginRes = await request(app)
        .post('/api/auth/switch-account')
        .send({ role: 'STUDENT' });
      // Now attempt to message Rahul without connection
      // We manually sign a token for unconnectedUser or send request
      const jwt = await import('jsonwebtoken');
      const token = jwt.sign(
        { userId: unconnectedUser.id, email: unconnectedUser.email, role: 'STUDENT', fullName: 'Unconnected' },
        process.env.JWT_SECRET || 'super-secret-jwt-key-for-bmsce-campus-connect-2026'
      );

      const msgAttempt = await request(app)
        .post(`/api/messages/${rahulId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ content: 'Trying to message without connection' });

      expect(msgAttempt.status).toBe(403);
      expect(msgAttempt.body.success).toBe(false);
      expect(msgAttempt.body.error).toContain('has been accepted');

      // Cleanup
      await prisma.user.delete({ where: { id: unconnectedUser.id } });
    });
  });
});
