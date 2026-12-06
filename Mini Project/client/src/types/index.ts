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

export type PrivacyMode = 'COLLEGE_ONLY' | 'PUBLIC';

export interface ProfileProject {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  githubUrl?: string;
  demoUrl?: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  isOngoing: boolean;
  orderIndex: number;
}

export interface ProfileExperience {
  id: string;
  type: 'INTERNSHIP' | 'FULL_TIME' | 'PART_TIME' | 'FREELANCE' | 'VOLUNTEER';
  title: string;
  companyName: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  description?: string;
  skills: string[];
  orderIndex: number;
}

export interface ProfileCertification {
  id: string;
  name: string;
  issuingOrg: string;
  issueDate?: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  orderIndex: number;
}

export interface ProfileAchievement {
  id: string;
  title: string;
  issuer?: string;
  date?: string;
  description?: string;
  url?: string;
  orderIndex: number;
}

export interface ProfilePublication {
  id: string;
  title: string;
  publisher?: string;
  publicationDate?: string;
  url?: string;
  doi?: string;
  description?: string;
  authors?: string;
  orderIndex: number;
}

export interface SkillEndorsementGroup {
  count: number;
  weight: number;
  endorsers?: { id: string; fullName?: string; role: string; isVerifiedAlumni: boolean }[];
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  collegeId?: string;
  fullName: string;
  department: string;
  currentSemester: number;
  graduationYear: number;
  headline?: string;
  bio?: string;
  profilePhoto?: string;
  skills: string[];
  areasOfInterest: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  twitterUrl?: string;
  isPublicProfile?: boolean;
  privacyMode?: PrivacyMode;
  openToWork?: boolean;
  openToMentor?: boolean;
  isHiring?: boolean;
}

export interface ChatMessage {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  isSender: boolean;
  isRead: boolean;
  createdAt: string;
}

export interface Conversation {
  user: {
    id: string;
    fullName: string;
    headline?: string;
    department?: string;
    currentSemester?: number;
    graduationYear?: number;
    role: UserRole;
    profilePhoto?: string;
  };
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
    isSender: boolean;
    isRead: boolean;
  } | null;
  unreadCount: number;
  connectedSince: string;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  postType: PostType;
  companyName?: string;
  jobRole?: string;
  recruitmentYear?: number;
  isVerifiedPlacementPost: boolean;
  mediaUrls: string[];
  likesCount: number;
  commentsCount: number;
  isLikedByMe: boolean;
  isSavedByMe: boolean;
  createdAt: string;
  author: {
    id: string;
    fullName: string;
    headline?: string;
    department?: string;
    currentSemester?: number;
    graduationYear?: number;
    role: UserRole;
    profilePhoto?: string;
  };
}

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    fullName: string;
    headline?: string;
    role: UserRole;
    profilePhoto?: string;
  };
}

export interface StudentProfile {
  id: string;
  role: UserRole;
  collegeId?: string;
  fullName: string;
  department: string;
  currentSemester: number;
  graduationYear: number;
  headline?: string;
  bio?: string;
  profilePhoto?: string;
  skills: string[];
  areasOfInterest: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  twitterUrl?: string;
  cgpa?: number | null;
  isPublicProfile?: boolean;
  privacyMode?: PrivacyMode;
  openToWork?: boolean;
  openToMentor?: boolean;
  isHiring?: boolean;
  projects?: ProfileProject[];
  experiences?: ProfileExperience[];
  certifications?: ProfileCertification[];
  achievements?: ProfileAchievement[];
  publications?: ProfilePublication[];
  endorsementsBySkill?: Record<string, SkillEndorsementGroup>;
  completenessScore?: number;
  completenessNudges?: string[];
  connectionStatus?: string | null;
  isRequester?: boolean;
  recentPosts?: any[];
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  categories: string[];
  industry: string;
  website?: string;
  description: string;
  headquarters?: string;
  isRecruitingAtBmsceConfirmed: boolean;
  relevantJobRoles: string[];
  requiredSkills: string[];
  interviewStages?: string[];
  preparationResources?: string[];
  offersInternship: boolean;
  offersFullTime: boolean;
  verifiedPlacementsCount?: number;
}

export interface JobRole {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  requiredSkills: string[];
  learningSequence: string[];
  dsaTopics: string[];
  coreCsTopics: string[];
  systemDesignTopics: string[];
  projectSuggestions: string[];
  interviewStages: string[];
  averageExperienceLevel: string;
}

export interface RoadmapTopic {
  id: string;
  category: 'ACADEMIC' | 'PROGRAMMING' | 'DEVELOPMENT' | 'CAREER_PREP' | 'ADVANCED';
  title: string;
  description: string;
  resources: { title: string; url: string; type: string }[];
  projectSuggestions: string[];
  prerequisites: string[];
  estimatedHours: number;
  orderIndex: number;
  isCompleted: boolean;
  completedAt?: string | null;
  notes?: string | null;
}

export interface SemesterRoadmap {
  id: string;
  semesterNumber: number;
  title: string;
  description: string;
  focusGoal: string;
  progressSummary: {
    totalTopics: number;
    completedTopics: number;
    progressPercentage: number;
  };
  topics: RoadmapTopic[];
}

export interface PlacementRecord {
  id: string;
  companyId?: string;
  companyName: string;
  recruitmentYear: number;
  academicYear: string;
  companyCategory: string;
  jobRole: string;
  employmentType: string;
  eligibleDepartments: string[];
  eligibleGraduationYears: number[];
  minimumEligibilityCriteria?: string;
  requiredSkills: string[];
  selectionProcess: string[];
  numberSelected?: number | null;
  isSalaryAvailable: boolean;
  currency: string;
  annualCtc?: number | null;
  fixedCompensation?: number | null;
  variableCompensation?: number | null;
  compensationPeriod: string;
  compensationNotes?: string;
  internshipStipend?: number | null;
  dataSource: string;
  verificationStatus: VerificationStatus;
  isDemo: boolean;
  dateLastVerified?: string | null;
  verifiedBy?: string | null;
  createdAt: string;
  companyDetails?: any;
}

export interface LearningResource {
  id: string;
  title: string;
  category: string;
  track: string;
  semesterNumber?: number;
  url: string;
  resourceType: string;
  description: string;
  tags: string[];
  isOfficialCollegeResource: boolean;
}

export interface InterviewQuestion {
  id: string;
  companyName: string;
  jobRole: string;
  roundName: string;
  topic: string;
  difficulty: string;
  questionTitle: string;
  questionDetails: string;
  suggestedApproach?: string | null;
  peerAuthorName: string;
  isVerified: boolean;
  upvotes: number;
  createdAt: string;
}

/** A post returned by the machine-learning (TF-IDF) search endpoints. */
export interface SearchedPost extends Post {
  /** TF-IDF cosine similarity between 0 and 1 (higher = closer match). */
  score: number;
  /** Keywords that explain why the post matched. */
  matchedTerms: string[];
  /** For related posts: the search result this post is most similar to. */
  relatedTo?: string;
}

export interface SmartSearchResponse {
  success: boolean;
  query: string;
  /** Set when a typo in the query was corrected automatically. */
  correctedQuery: string | null;
  /** Keywords the model understood from the query. */
  keywords: string[];
  total: number;
  data: SearchedPost[];
  related: SearchedPost[];
  meta: { model: string; indexedPosts: number; fallback: boolean };
}
