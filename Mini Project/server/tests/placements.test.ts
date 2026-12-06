import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/prisma';

describe('Placement Records & Separation of Demo Data Tests', () => {
  let adminToken: string;
  let studentToken: string;

  beforeAll(async () => {
    // Login as admin
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@bmsce.ac.in', password: 'Admin@123', adminCode: '2028' });
    adminToken = adminRes.body.token;

    // Login as student
    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@bmsce.ac.in', password: 'Student@123' });
    studentToken = studentRes.body.token;
  });

  it('guarantees demo records NEVER count toward verified placement statistics', async () => {
    // Count total demo records in DB
    const demoCount = await prisma.placementRecord.count({
      where: { verificationStatus: 'DEMO' },
    });
    expect(demoCount).toBeGreaterThan(0);

    // Call analytics endpoint
    const res = await request(app).get('/api/placements/analytics');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // If there are zero verified records, verifiedStats must be null and clear disclaimer provided
    const verifiedCountInDb = await prisma.placementRecord.count({
      where: { verificationStatus: 'VERIFIED' },
    });

    if (verifiedCountInDb === 0) {
      expect(res.body.verifiedStats).toBeNull();
      expect(res.body.hasVerifiedData).toBe(false);
      expect(res.body.emptyStateMessage).toContain('Verified placement data has not been added yet');
    } else {
      expect(res.body.verifiedStats.totalVerifiedRecords).toBe(verifiedCountInDb);
      // Demo records must not be added to verified records
      expect(res.body.verifiedStats.totalVerifiedRecords).not.toBe(demoCount);
    }

    // Demo stats must be strictly tagged as synthetic sample
    if (res.body.demoStats) {
      expect(res.body.demoStats.isDemoSample).toBe(true);
      expect(res.body.demoStats.disclaimer).toContain('SYNTHETIC SAMPLE DATA');
    }
  });

  it('unverified salary information is not shown as verified college package', async () => {
    // Create an unverified record with salary
    const testRec = await prisma.placementRecord.create({
      data: {
        companyName: 'Test Unverified Corp',
        companyCategory: 'Product-Based',
        recruitmentYear: 2026,
        academicYear: '2025-2026',
        jobRole: 'Software Engineer',
        employmentType: 'Full-Time',
        annualCtc: 5000000, // 50 LPA
        isSalaryAvailable: true,
        dataSource: 'Unverified test record',
        verificationStatus: 'PENDING_VERIFICATION',
      },
    });

    // Check analytics - 50 LPA must NOT alter official verified stats
    const analyticsRes = await request(app).get('/api/placements/analytics');
    if (analyticsRes.body.verifiedStats) {
      expect(analyticsRes.body.verifiedStats.highestAnnualCtc).not.toBe(5000000);
    }

    // Cleanup
    await prisma.placementRecord.delete({ where: { id: testRec.id } });
  });

  it('allows verified coordinator or admin to explicitly verify a pending record', async () => {
    // Create pending record
    const pendingRec = await prisma.placementRecord.create({
      data: {
        companyName: 'BMSCE Official Drive Recruiter',
        companyCategory: 'Product-Based',
        recruitmentYear: 2025,
        academicYear: '2024-2025',
        jobRole: 'Graduate Engineer',
        employmentType: 'Full-Time',
        annualCtc: 1200000,
        isSalaryAvailable: true,
        dataSource: 'Official BMSCE Placement Cell Archive',
        verificationStatus: 'PENDING_VERIFICATION',
      },
    });

    // Student cannot verify
    const studentAttempt = await request(app)
      .post(`/api/placements/admin/${pendingRec.id}/verify`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ status: 'VERIFIED', auditNotes: 'Student trying to verify' });
    expect(studentAttempt.status).toBe(403);

    // Admin explicitly verifies
    const adminVerify = await request(app)
      .post(`/api/placements/admin/${pendingRec.id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'VERIFIED', auditNotes: 'Verified via official BMSCE offer letters' });

    expect(adminVerify.status).toBe(200);
    expect(adminVerify.body.success).toBe(true);
    expect(adminVerify.body.data.verificationStatus).toBe('VERIFIED');
    expect(adminVerify.body.data.dateLastVerified).toBeDefined();

    // Cleanup
    await prisma.placementRecord.delete({ where: { id: pendingRec.id } });
  });
});
