import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  collegeId: z.string().min(3, 'College identifier / USN is required (e.g., 1BM22CS001)'),
  department: z.string().min(2, 'Department is required'),
  currentSemester: z.number().int().min(1).max(8),
  graduationYear: z.number().int().min(2010).max(2035),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  role: z.enum(['STUDENT', 'SENIOR_ALUMNI', 'ADMINISTRATOR', 'PLACEMENT_COORDINATOR']).optional().default('STUDENT'),
  adminCode: z.string().optional(),
  headline: z.string().max(200).optional(),
  bio: z.string().max(1000).optional(),
  skills: z.array(z.string()).optional().default([]),
  areasOfInterest: z.array(z.string()).optional().default([]),
  githubUrl: z.string().url().optional().or(z.literal('')),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  adminCode: z.string().optional(),
  // Which login tab was used. Students and seniors must use their own tab (admins are not affected).
  loginAs: z.enum(['STUDENT', 'SENIOR_ALUMNI']).optional(),
});

export const messageSchema = z.object({
  content: z.string().min(1, 'Message cannot be empty').max(2000),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  department: z.string().optional(),
  currentSemester: z.number().int().min(1).max(8).optional(),
  graduationYear: z.number().int().optional(),
  headline: z.string().max(200).optional(),
  bio: z.string().max(1500).optional(),
  skills: z.array(z.string()).optional(),
  areasOfInterest: z.array(z.string()).optional(),
  githubUrl: z.string().url().optional().or(z.literal('')),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
  portfolioUrl: z.string().url().optional().or(z.literal('')),
  twitterUrl: z.string().url().optional().or(z.literal('')),
  isPublicProfile: z.boolean().optional(),
  privacyMode: z.enum(['COLLEGE_ONLY', 'PUBLIC']).optional(),
  showCgpa: z.boolean().optional(),
  showPlacementDetails: z.boolean().optional(),
  openToWork: z.boolean().optional(),
  openToMentor: z.boolean().optional(),
  isHiring: z.boolean().optional(),
});

export const profileProjectSchema = z.object({
  title: z.string().min(2, 'Project title is required'),
  description: z.string().min(5, 'Description is required'),
  techStack: z.array(z.string()).default([]),
  githubUrl: z.string().url().optional().or(z.literal('')),
  demoUrl: z.string().url().optional().or(z.literal('')),
  imageUrl: z.string().url().optional().or(z.literal('')),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isOngoing: z.boolean().default(false),
  orderIndex: z.number().int().default(0),
});

export const profileExperienceSchema = z.object({
  type: z.enum(['INTERNSHIP', 'FULL_TIME', 'PART_TIME', 'FREELANCE', 'VOLUNTEER']).default('INTERNSHIP'),
  title: z.string().min(2, 'Job title is required'),
  companyName: z.string().min(2, 'Company name is required'),
  location: z.string().optional(),
  startDate: z.string().min(4, 'Start date is required'),
  endDate: z.string().optional(),
  isCurrent: z.boolean().default(false),
  description: z.string().max(2000).optional(),
  skills: z.array(z.string()).default([]),
  orderIndex: z.number().int().default(0),
});

export const profileCertificationSchema = z.object({
  name: z.string().min(2, 'Certification name is required'),
  issuingOrg: z.string().min(2, 'Issuing organization is required'),
  issueDate: z.string().optional(),
  expiryDate: z.string().optional(),
  credentialId: z.string().optional(),
  credentialUrl: z.string().url().optional().or(z.literal('')),
  orderIndex: z.number().int().default(0),
});

export const profileAchievementSchema = z.object({
  title: z.string().min(2, 'Achievement title is required'),
  issuer: z.string().optional(),
  date: z.string().optional(),
  description: z.string().max(1000).optional(),
  url: z.string().url().optional().or(z.literal('')),
  orderIndex: z.number().int().default(0),
});

export const profilePublicationSchema = z.object({
  title: z.string().min(2, 'Publication title is required'),
  publisher: z.string().optional(),
  publicationDate: z.string().optional(),
  url: z.string().url().optional().or(z.literal('')),
  doi: z.string().optional(),
  description: z.string().max(2000).optional(),
  authors: z.string().optional(),
  orderIndex: z.number().int().default(0),
});

export const skillEndorsementSchema = z.object({
  skill: z.string().min(1, 'Skill name is required'),
});

export const postSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  content: z.string().min(10, 'Content must be at least 10 characters'),
  postType: z.enum([
    'PLACEMENT_EXPERIENCE',
    'INTERNSHIP_EXPERIENCE',
    'PROJECT_SHOWCASE',
    'CODING_MILESTONE',
    'ACADEMIC_NOTES',
    'CAREER_ADVICE',
    'GENERAL',
    'CAMPUS_ANNOUNCEMENT',
  ]).default('GENERAL'),
  companyName: z.string().optional(),
  jobRole: z.string().optional(),
  recruitmentYear: z.number().int().optional(),
  mediaUrls: z.array(z.string().url()).optional().default([]),
});

export const commentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty').max(1000),
});

export const placementRecordSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  companyCategory: z.string().min(1, 'Company category is required'),
  recruitmentYear: z.number().int().min(2015).max(2035),
  academicYear: z.string().min(4, 'Academic year is required (e.g. 2024-2025)'),
  jobRole: z.string().min(1, 'Job role is required'),
  employmentType: z.enum(['Full-Time', 'Internship', 'Internship + PPO']),
  eligibleDepartments: z.array(z.string()).default([]),
  eligibleGraduationYears: z.array(z.number()).default([]),
  minimumEligibilityCriteria: z.string().optional(),
  requiredSkills: z.array(z.string()).default([]),
  selectionProcess: z.array(z.string()).default([]),
  numberSelected: z.number().int().positive().nullable().optional(),
  isSalaryAvailable: z.boolean().default(false),
  currency: z.string().default('INR'),
  annualCtc: z.number().positive().nullable().optional(),
  fixedCompensation: z.number().positive().nullable().optional(),
  variableCompensation: z.number().nullable().optional(),
  compensationPeriod: z.enum(['ANNUAL', 'MONTHLY']).default('ANNUAL'),
  compensationNotes: z.string().optional(),
  internshipStipend: z.number().positive().nullable().optional(),
  location: z.string().optional(),
  bondPeriodYears: z.number().nullable().optional(),
  offerType: z.string().optional(),
  minCgpa: z.number().nullable().optional(),
  dataSource: z.string().min(1, 'Data source is required'),
  verificationStatus: z.enum(['DEMO', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'ARCHIVED']).default('PENDING_VERIFICATION'),
  auditNotes: z.string().optional(),
});
