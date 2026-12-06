import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/prisma';

describe('Real College Placement Data Import & Duplicate Handling Tests', () => {
  let adminToken: string;

  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@bmsce.ac.in', password: 'Admin@123', adminCode: '2028' });
    adminToken = adminRes.body.token;
  });

  it('imports valid records with status PENDING_VERIFICATION and detects duplicate records', async () => {
    const uniqueCompany = `TestCompany_${Date.now()}`;
    const payload = {
      filename: 'official_test_batch.json',
      records: [
        {
          companyName: uniqueCompany,
          companyCategory: 'Product-Based',
          recruitmentYear: 2025,
          academicYear: '2024-2025',
          jobRole: 'Systems Software Engineer',
          employmentType: 'Full-Time',
          eligibleDepartments: ['CSE', 'ISE'],
          annualCtc: 1500000,
          fixedCompensation: 1250000,
          dataSource: 'BMSCE Placement Office Drive Notification',
        },
        // Duplicate row in same batch
        {
          companyName: uniqueCompany,
          companyCategory: 'Product-Based',
          recruitmentYear: 2025,
          academicYear: '2024-2025',
          jobRole: 'Systems Software Engineer',
          employmentType: 'Full-Time',
          annualCtc: 1500000,
          dataSource: 'BMSCE Placement Office Drive Notification',
        },
        // Invalid row with missing role
        {
          companyName: 'Incomplete Corp',
          recruitmentYear: 2025,
        },
      ],
    };

    const res = await request(app)
      .post('/api/placements/admin/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.summary.importedCount).toBe(1);
    expect(res.body.summary.duplicateCount).toBe(1);
    expect(res.body.summary.rejectedCount).toBe(1);
    expect(res.body.summary.verificationStatus).toBe('PENDING_VERIFICATION');

    // Verify imported record in database
    const imported = await prisma.placementRecord.findFirst({
      where: { companyName: uniqueCompany },
    });

    expect(imported).toBeDefined();
    // Prompt rule: Real records must NOT automatically become VERIFIED merely because an admin uploaded them
    expect(imported?.verificationStatus).toBe('PENDING_VERIFICATION');

    // Cleanup
    if (imported) {
      await prisma.placementRecord.delete({ where: { id: imported.id } });
    }
  });

  it('rejects import if caller is not an administrator or coordinator', async () => {
    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@bmsce.ac.in', password: 'Student@123' });
    const studentToken = studentRes.body.token;

    const res = await request(app)
      .post('/api/placements/admin/import')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ records: [] });

    expect(res.status).toBe(403);
  });
});
