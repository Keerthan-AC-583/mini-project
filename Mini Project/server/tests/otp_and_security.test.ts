import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('Email OTP & Security Lockout Tests', () => {
  const testEmail = `verify.${Date.now()}@bmsce.ac.in`;
  let receivedOtp = '';

  it('sends an OTP to a valid @bmsce.ac.in email', async () => {
    const res = await request(app)
      .post('/api/auth/send-otp')
      .send({ email: testEmail });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.devOtpPreview).toBeDefined();
    expect(res.body.devOtpPreview.length).toBe(6);
    receivedOtp = res.body.devOtpPreview;
  });

  it('rejects OTP request for non-BMSCE email address', async () => {
    const res = await request(app)
      .post('/api/auth/send-otp')
      .send({ email: 'outsider@gmail.com' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('College-Exclusive Platform');
  });

  it('rejects an incorrect OTP code', async () => {
    const res = await request(app)
      .post('/api/auth/verify-otp')
      .send({ email: testEmail, otp: '000000' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('successfully verifies a valid OTP code', async () => {
    const res = await request(app)
      .post('/api/auth/verify-otp')
      .send({ email: testEmail, otp: receivedOtp });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('initiates forgot-password and resets password with expiring token', async () => {
    // Admin account exists
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'admin@bmsce.ac.in' });

    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.success).toBe(true);
    expect(forgotRes.body.resetToken).toBeDefined();

    const resetToken = forgotRes.body.resetToken;

    // Reset password
    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: resetToken,
        newPassword: 'Admin@123', // maintain original password for other tests
      });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.success).toBe(true);
  });

  it('locks out account after 5 consecutive failed login attempts', async () => {
    const attackTargetEmail = `lockout.test.${Date.now()}@bmsce.ac.in`;

    // 4 failed attempts should return 401 with remaining attempts
    for (let i = 0; i < 4; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: attackTargetEmail, password: 'BadPassword' });
      expect(res.status).toBe(401);
    }

    // 5th failed attempt triggers lockout (429)
    const fifthRes = await request(app)
      .post('/api/auth/login')
      .send({ email: attackTargetEmail, password: 'BadPassword' });
    expect(fifthRes.status).toBe(429);
    expect(fifthRes.body.isLocked).toBe(true);
    expect(fifthRes.body.error).toContain('locked');
  });
});
