import { Request } from 'express';

export type UserRole = 'STUDENT' | 'SENIOR_ALUMNI' | 'PLACEMENT_COORDINATOR' | 'ADMINISTRATOR';

export type VerificationStatus = 'DEMO' | 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'ARCHIVED';

export type PostType =
  | 'PLACEMENT_EXPERIENCE'
  | 'INTERNSHIP_EXPERIENCE'
  | 'PROJECT_SHOWCASE'
  | 'CODING_MILESTONE'
  | 'ACADEMIC_NOTES'
  | 'CAREER_ADVICE'
  | 'GENERAL';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}
