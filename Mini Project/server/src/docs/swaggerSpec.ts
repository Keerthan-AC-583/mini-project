export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Campus Connect (BMSCE) REST API',
    version: '2.0.0',
    description: `
**Campus Connect** is a college-exclusive professional networking and placement intelligence platform tailored specifically for **BMS College of Engineering (BMSCE), Bengaluru**.

### Key Architectural Pillars:
* **Zero-Fabrication Data Separation**: Clear partition between \`DEMO\` synthetic test data and official coordinator-\`VERIFIED\` placement intelligence.
* **College-Exclusive RBAC**: Domain-enforced access for BMSCE students, alumni, placement coordinators, and administrators.
* **Two-Stage Import Workflow**: Uploaded spreadsheets enter \`PENDING_VERIFICATION\` and require explicit audit approval.
* **Security & Governance**: Rate-limiting, brute-force login lockout, 6-digit email OTPs, expiring reset tokens, and immutable audit logs.
    `,
    contact: {
      name: 'BMSCE Campus Connect Engineering Team',
      email: 'placement@bmsce.ac.in',
      url: 'https://bmsce.ac.in',
    },
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Provide your JWT bearer token in the Authorization header: `Bearer <token>`',
      },
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
        description: 'HTTP-only session cookie automatically set by authentication endpoints.',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: { type: 'string', example: 'Descriptive error message' },
        },
      },
      SuccessMessage: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operation completed successfully' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email', example: 'priya.patel@bmsce.ac.in' },
          role: { type: 'string', enum: ['STUDENT', 'SENIOR_ALUMNI', 'PLACEMENT_COORDINATOR', 'ADMINISTRATOR'] },
          collegeId: { type: 'string', example: '1BM22CS101' },
          isEmailVerified: { type: 'boolean', example: true },
        },
      },
      PlacementRecord: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          companyName: { type: 'string', example: 'Google' },
          recruitmentYear: { type: 'integer', example: 2025 },
          academicYear: { type: 'string', example: '2024-2025' },
          jobRole: { type: 'string', example: 'Software Development Engineer' },
          companyCategory: { type: 'string', example: 'Product-Based' },
          employmentType: { type: 'string', enum: ['Full-Time', 'Internship', 'Internship + PPO'] },
          eligibleDepartments: { type: 'array', items: { type: 'string' }, example: ['CSE', 'ISE', 'AIML'] },
          annualCtc: { type: 'number', example: 3200000 },
          fixedCompensation: { type: 'number', example: 2400000 },
          variableCompensation: { type: 'number', example: 800000 },
          internshipStipend: { type: 'number', example: 100000 },
          verificationStatus: { type: 'string', enum: ['DEMO', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'ARCHIVED'] },
          dataSource: { type: 'string', example: 'BMSCE Placement Cell Official Record' },
        },
      },
      JobPosting: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          title: { type: 'string', example: 'Software Engineer - Backend (Referral)' },
          companyName: { type: 'string', example: 'Cisco' },
          jobRole: { type: 'string', example: 'Backend Developer' },
          batchEligible: { type: 'string', example: '2024, 2025' },
          employmentType: { type: 'string', example: 'Full-Time' },
          location: { type: 'string', example: 'Bengaluru' },
          ctcOrStipend: { type: 'string', example: '18 - 22 LPA' },
          description: { type: 'string' },
          requirements: { type: 'array', items: { type: 'string' } },
        },
      },
      EligibilityPrediction: {
        type: 'object',
        properties: {
          readinessScore: { type: 'integer', example: 88, description: 'Percentage placement readiness (0-100)' },
          status: { type: 'string', example: 'Strongly Placement Ready' },
          studentProfile: {
            type: 'object',
            properties: {
              cgpa: { type: 'number', example: 8.85 },
              department: { type: 'string', example: 'CSE' },
              skillsCount: { type: 'integer', example: 12 },
              roadmapTopicsCompleted: { type: 'integer', example: 28 },
            },
          },
          eligibleCompanies: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                companyName: { type: 'string', example: 'Microsoft' },
                jobRole: { type: 'string', example: 'SDE 1' },
                annualCtc: { type: 'number', example: 2800000 },
                matchScore: { type: 'integer', example: 92 },
                status: { type: 'string', example: 'Eligible & Highly Recommended' },
              },
            },
          },
          recommendedSkillsToAcquire: {
            type: 'array',
            items: { type: 'string' },
            example: ['System Design', 'Redis', 'Docker'],
          },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        summary: 'Health Check & Platform Status',
        responses: {
          200: { description: 'API server is active and healthy.' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Register New Student or Coordinator Account',
        description: 'Requires authorized @bmsce.ac.in college email.',
        responses: {
          201: { description: 'User successfully registered and JWT returned.' },
          400: { description: 'Email domain rejected or validation error.' },
          409: { description: 'Duplicate email or USN.' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Authenticate User & Issue Session Token',
        description: 'Includes automated brute force lockout after 5 failed attempts.',
        responses: {
          200: { description: 'Authenticated successfully.' },
          401: { description: 'Invalid credentials.' },
          429: { description: 'Account locked due to excessive failed attempts.' },
        },
      },
    },
    '/api/auth/send-otp': {
      post: {
        summary: 'Send 6-digit Verification OTP to BMSCE Email',
        responses: {
          200: { description: 'OTP dispatched with 10-minute expiry.' },
          400: { description: 'Invalid email domain.' },
        },
      },
    },
    '/api/auth/verify-otp': {
      post: {
        summary: 'Verify 6-digit Signup OTP',
        responses: {
          200: { description: 'Email verified successfully.' },
          400: { description: 'Invalid or expired OTP code.' },
        },
      },
    },
    '/api/auth/forgot-password': {
      post: {
        summary: 'Request Expiring Password Reset Token',
        responses: {
          200: { description: 'Password reset link generated (15 min validity).' },
        },
      },
    },
    '/api/auth/reset-password': {
      post: {
        summary: 'Reset Password Using Verified Token',
        responses: {
          200: { description: 'Password successfully updated.' },
          400: { description: 'Invalid or expired token.' },
        },
      },
    },
    '/api/placements': {
      get: {
        summary: 'List Placement Records with Governance Filters',
        parameters: [
          { name: 'year', in: 'query', schema: { type: 'integer' } },
          { name: 'department', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Filtered placement records returned.' },
        },
      },
    },
    '/api/placements/analytics': {
      get: {
        summary: 'Official Placement Analytics (Zero-Fabrication Protected)',
        description: 'Calculates statistics strictly from VERIFIED records. Synthetic DEMO records are never included.',
        responses: {
          200: { description: 'Verified analytics returned or disclaimer if no verified data exists yet.' },
        },
      },
    },
    '/api/placements/predict-eligibility': {
      post: {
        summary: 'Placement Eligibility & Readiness Score Predictor',
        description: 'Calculates placement readiness score (0-100%) and matched corporate opportunities based on CGPA, skills, and roadmap progress.',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          200: {
            description: 'Readiness evaluation and company match breakdown.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/EligibilityPrediction' } } },
          },
        },
      },
    },
    '/api/jobs': {
      get: {
        summary: 'List Job & Senior Referral Openings',
        parameters: [
          { name: 'role', in: 'query', schema: { type: 'string' } },
          { name: 'type', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Active job openings and senior referral posts.' },
        },
      },
      post: {
        summary: 'Post New Job / Referral Opportunity (Alumni & Coordinators)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          201: { description: 'Job listing posted.' },
        },
      },
    },
    '/api/jobs/{id}/referral-request': {
      post: {
        summary: 'Submit Referral Request for an Opening',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Referral request dispatched to senior / alumni.' },
        },
      },
    },
    '/api/mentorship/mentors': {
      get: {
        summary: 'List Available Alumni Mentors for Mock Interviews & Resume Reviews',
        responses: {
          200: { description: 'List of alumni mentors with tech stack and availability.' },
        },
      },
    },
    '/api/mentorship/request': {
      post: {
        summary: 'Book 1:1 Mock Interview or Resume Review',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          201: { description: 'Mentorship session requested.' },
        },
      },
    },
    '/api/search': {
      get: {
        summary: 'Universal Full-Text / Multi-Entity Search',
        parameters: [
          { name: 'q', in: 'query', required: true, schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string', enum: ['all', 'companies', 'posts', 'students', 'resources', 'jobs'] } },
        ],
        responses: {
          200: { description: 'Consolidated search results across all platform domains.' },
        },
      },
    },
  },
};
