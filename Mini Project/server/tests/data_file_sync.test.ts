import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import app from '../src/app';

describe('Data File Synchronization Integration Tests', () => {
  let studentToken: string;
  let seniorToken: string;
  let adminToken: string;
  let seniorUserId: string;

  const rootDatasetCsvDir = path.resolve(__dirname, '..', '..', 'campus_connect_dataset', 'csv');
  const serverDataCsvDir = path.resolve(__dirname, '..', 'data', 'csv');

  beforeAll(async () => {
    // Student persona
    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@bmsce.ac.in', password: 'Student@123' });
    studentToken = studentRes.body.token;

    // Senior persona
    const seniorRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rahul.sharma@bmsce.ac.in', password: 'Senior@123' });
    seniorToken = seniorRes.body.token;
    seniorUserId = seniorRes.body.user.id;

    // Administrator persona
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@bmsce.ac.in', password: 'Admin@123', adminCode: '2028' });
    adminToken = adminRes.body.token;
  });

  it('synchronizes a newly published senior referral to jobs.csv in both dataset directories', async () => {
    const uniqueTitle = `Sync Test SDE Role ${Date.now()}`;
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${seniorToken}`)
      .send({
        title: uniqueTitle,
        companyName: 'Akamai Technologies',
        jobRole: 'Software Engineer',
        batchEligible: '2025, 2026',
        employmentType: 'Full-Time',
        location: 'Bengaluru',
        ctcOrStipend: '22 LPA',
        description: 'Test job posting for automatic data file synchronization.',
        requirements: ['C++', 'Linux', 'Networking'],
      });

    expect(res.status).toBe(201);
    const jobId = res.body.data.id;

    // Verify written to campus_connect_dataset/csv/jobs.csv
    const rootJobsCsv = path.join(rootDatasetCsvDir, 'jobs.csv');
    expect(fs.existsSync(rootJobsCsv)).toBe(true);
    const rootContent = fs.readFileSync(rootJobsCsv, 'utf8');
    expect(rootContent).toContain(jobId);
    expect(rootContent).toContain('Akamai Technologies');

    // Verify written to server/data/csv/jobs.csv
    const serverJobsCsv = path.join(serverDataCsvDir, 'jobs.csv');
    expect(fs.existsSync(serverJobsCsv)).toBe(true);
    const serverContent = fs.readFileSync(serverJobsCsv, 'utf8');
    expect(serverContent).toContain(jobId);
  });

  it('synchronizes a peer-shared interview question to interview_questions.csv', async () => {
    const uniqueQuestion = `How to optimize LRU Cache in O(1) time? ${Date.now()}`;
    const res = await request(app)
      .post('/api/questions')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        companyName: 'Oracle',
        jobRole: 'Server Technology Engineer',
        roundName: 'Technical Round 2',
        topic: 'System Design & DSA',
        difficulty: 'Hard',
        questionTitle: uniqueQuestion,
        questionDetails: 'Design an LRU cache with get and put in O(1) and handle concurrency.',
        suggestedApproach: 'Use Hash Map + Doubly Linked List with ReadWriteLock.',
      });

    expect(res.status).toBe(201);
    const questionId = res.body.data.id;

    const rootQuestionsCsv = path.join(rootDatasetCsvDir, 'interview_questions.csv');
    expect(fs.existsSync(rootQuestionsCsv)).toBe(true);
    const content = fs.readFileSync(rootQuestionsCsv, 'utf8');
    expect(content).toContain(questionId);
    expect(content).toContain('Oracle');
    expect(content).toContain('System Design & DSA');
  });

  it('synchronizes a mentorship mock interview request to mentorship_requests.csv', async () => {
    const res = await request(app)
      .post('/api/mentorship/request')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        mentorId: seniorUserId,
        type: 'MOCK_INTERVIEW',
        targetCompany: 'Google India',
        targetRole: 'Software Engineer (Campus)',
        preferredDate: new Date(Date.now() + 86400000).toISOString(),
      });

    expect(res.status).toBe(201);
    const requestId = res.body.data.id;

    const rootMentorshipCsv = path.join(rootDatasetCsvDir, 'mentorship_requests.csv');
    expect(fs.existsSync(rootMentorshipCsv)).toBe(true);
    const content = fs.readFileSync(rootMentorshipCsv, 'utf8');
    expect(content).toContain(requestId);
    expect(content).toContain('Google India');
  });

  it('synchronizes a coordinator-created placement record to placement_records.csv and updates status upon verification', async () => {
    // 1. Create a placement record
    const uniqueCompany = `QuantumScale Dynamics ${Date.now()}`;
    const createRes = await request(app)
      .post('/api/placements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        companyName: uniqueCompany,
        companyCategory: 'Product-Based',
        recruitmentYear: 2026,
        academicYear: '2025-2026',
        jobRole: 'Distributed Systems Engineer',
        employmentType: 'Full-Time',
        eligibleDepartments: ['CSE', 'ISE', 'AIML'],
        eligibleGraduationYears: [2026],
        minimumEligibilityCriteria: 'CGPA >= 8.0',
        minCgpa: 8.0,
        location: 'Bengaluru',
        offerType: 'On-Campus',
        bondPeriodYears: 0,
        requiredSkills: ['Go', 'Kubernetes', 'gRPC'],
        selectionProcess: ['Online Assessment', 'Architecture Interview', 'Bar Raiser'],
        annualCtc: 2400000,
        fixedCompensation: 2000000,
        variableCompensation: 400000,
        dataSource: 'Official BMSCE Placement Cell Import',
        verificationStatus: 'PENDING_VERIFICATION',
      });

    expect(createRes.status).toBe(201);
    const recordId = createRes.body.data.id;

    // Check presence in CSV as PENDING_VERIFICATION
    const rootPlacementCsv = path.join(rootDatasetCsvDir, 'placement_records.csv');
    let csvContent = fs.readFileSync(rootPlacementCsv, 'utf8');
    expect(csvContent).toContain(recordId);
    expect(csvContent).toContain(uniqueCompany);
    expect(csvContent).toContain('PENDING_VERIFICATION');

    // 2. Verify the record
    const verifyRes = await request(app)
      .patch(`/api/placements/${recordId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'VERIFIED',
        auditNotes: 'Verified against signed campus offer letters from recruiter.',
      });

    expect(verifyRes.status).toBe(200);

    // Check that CSV was updated in place with VERIFIED status
    csvContent = fs.readFileSync(rootPlacementCsv, 'utf8');
    expect(csvContent).toContain(recordId);
    // Find row for this recordId
    const row = csvContent.split(/\r?\n/).find((l) => l.startsWith(recordId));
    expect(row).toBeDefined();
    expect(row).toContain('VERIFIED');
  });
});
