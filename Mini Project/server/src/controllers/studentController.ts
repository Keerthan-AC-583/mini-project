import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import {
  updateProfileSchema,
  profileProjectSchema,
  profileExperienceSchema,
  profileCertificationSchema,
  profileAchievementSchema,
  profilePublicationSchema,
  skillEndorsementSchema,
} from '../validations';
import { AuthRequest } from '../types';
import { dataFileSync } from '../services/dataFileSyncService';

// ─────────────────────────────────────────────────────────────────────────────
// Profile completeness calculation helper
// ─────────────────────────────────────────────────────────────────────────────
function calcCompleteness(profile: any, counts: Record<string, number>): { score: number; nudges: string[] } {
  const nudges: string[] = [];
  let score = 0;

  // Basic fields (50 pts total)
  if (profile.headline) score += 10; else nudges.push('Add a headline to describe yourself');
  if (profile.bio && profile.bio.length > 50) score += 10; else nudges.push('Write an About section (at least 50 chars)');
  if (JSON.parse(profile.skills || '[]').length >= 3) score += 10; else nudges.push('Add at least 3 skills');
  if (profile.githubUrl) score += 5; else nudges.push('Link your GitHub profile');
  if (profile.linkedinUrl) score += 5; else nudges.push('Link your LinkedIn profile');
  if (profile.cgpa) score += 5; else nudges.push('Add your CGPA');
  if (profile.profilePhoto) score += 5; else nudges.push('Upload a profile photo');

  // Rich sections (50 pts total)
  if (counts.projects >= 1) score += 15; else nudges.push('Add at least 1 project with GitHub/demo link');
  if (counts.projects >= 2) score += 5; else if (counts.projects === 1) nudges.push('Add 1 more project to reach 90%');
  if (counts.experiences >= 1) score += 10; else nudges.push('Add an internship or work experience');
  if (counts.certifications >= 1) score += 10; else nudges.push('Add a certification (AWS, Google, etc.)');
  if (counts.achievements >= 1) score += 5; else nudges.push('Add an achievement or award');
  if (counts.publications >= 1) score += 5; else nudges.push('Add a publication or blog post');

  return { score: Math.min(score, 100), nudges: nudges.slice(0, 3) };
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /students — List students (network directory)
// ─────────────────────────────────────────────────────────────────────────────
export const getStudents = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { department, semester, graduationYear, role, search, page = '1', limit = '12' } = req.query;

    const pageNum = parseInt(page as string, 10) || 1;
    const pageSize = parseInt(limit as string, 10) || 12;
    const skip = (pageNum - 1) * pageSize;

    const whereClause: any = {
      isActive: true,
      profile: {
        isPublicProfile: true,
      },
    };

    if (role) {
      whereClause.role = role as string;
    }

    if (department) {
      whereClause.profile.department = department as string;
    }

    if (semester) {
      whereClause.profile.currentSemester = parseInt(semester as string, 10);
    }

    if (graduationYear) {
      whereClause.profile.graduationYear = parseInt(graduationYear as string, 10);
    }

    if (search) {
      const searchStr = String(search).toLowerCase();
      whereClause.OR = [
        { profile: { fullName: { contains: searchStr } } },
        { profile: { headline: { contains: searchStr } } },
        { profile: { skills: { contains: searchStr } } },
      ];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where: whereClause }),
      prisma.user.findMany({
        where: whereClause,
        include: {
          profile: {
            include: {
              skillEndorsements: true,
            },
          },
        },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const currentUserId = req.user?.userId;
    let connections: any[] = [];
    if (currentUserId) {
      connections = await prisma.connection.findMany({
        where: {
          OR: [{ requesterId: currentUserId }, { receiverId: currentUserId }],
        },
      });
    }

    const students = users.map((u) => {
      const conn = connections.find(
        (c) =>
          (c.requesterId === u.id && c.receiverId === currentUserId) ||
          (c.receiverId === u.id && c.requesterId === currentUserId)
      );

      return {
        id: u.id,
        role: u.role,
        collegeId: u.collegeId,
        fullName: u.profile?.fullName,
        department: u.profile?.department,
        currentSemester: u.profile?.currentSemester,
        graduationYear: u.profile?.graduationYear,
        headline: u.profile?.headline,
        bio: u.profile?.bio,
        profilePhoto: u.profile?.profilePhoto,
        skills: JSON.parse(u.profile?.skills || '[]'),
        areasOfInterest: JSON.parse(u.profile?.areasOfInterest || '[]'),
        githubUrl: u.profile?.githubUrl,
        linkedinUrl: u.profile?.linkedinUrl,
        openToWork: u.profile?.openToWork ?? false,
        openToMentor: u.profile?.openToMentor ?? false,
        isHiring: u.profile?.isHiring ?? false,
        endorsementsCount: u.profile?.skillEndorsements?.length ?? 0,
        connectionStatus: conn ? conn.status : null,
        isRequester: conn ? conn.requesterId === currentUserId : false,
      };
    });

    res.json({
      success: true,
      data: students,
      pagination: {
        total,
        page: pageNum,
        totalPages: Math.ceil(total / pageSize),
        limit: pageSize,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /students/:id — Full profile by user ID
// ─────────────────────────────────────────────────────────────────────────────
export const getStudentById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: {
          include: {
            projects: { orderBy: { orderIndex: 'asc' } },
            experiences: { orderBy: { orderIndex: 'asc' } },
            certifications: { orderBy: { orderIndex: 'asc' } },
            achievements: { orderBy: { orderIndex: 'asc' } },
            publications: { orderBy: { orderIndex: 'asc' } },
            skillEndorsements: {
              include: {
                endorser: { select: { id: true, role: true, profile: { select: { fullName: true, profilePhoto: true } } } },
              },
            },
          },
        },
        posts: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            likes: true,
            _count: { select: { comments: true } },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      res.status(404).json({ success: false, error: 'Student profile not found' });
      return;
    }

    const currentUserId = req.user?.userId;
    let connectionStatus = null;
    let isRequester = false;

    if (currentUserId && currentUserId !== id) {
      const conn = await prisma.connection.findFirst({
        where: {
          OR: [
            { requesterId: currentUserId, receiverId: id },
            { requesterId: id, receiverId: currentUserId },
          ],
        },
      });
      if (conn) {
        connectionStatus = conn.status;
        isRequester = conn.requesterId === currentUserId;
      }
    }

    const p = user.profile;
    const counts = {
      projects: p?.projects?.length ?? 0,
      experiences: p?.experiences?.length ?? 0,
      certifications: p?.certifications?.length ?? 0,
      achievements: p?.achievements?.length ?? 0,
      publications: p?.publications?.length ?? 0,
    };

    const { score: completenessScore, nudges: completenessNudges } = p
      ? calcCompleteness(p, counts)
      : { score: 0, nudges: [] };

    // Group endorsements by skill
    const endorsementsBySkill: Record<string, { count: number; weight: number; endorsers: any[] }> = {};
    if (p?.skillEndorsements) {
      for (const e of p.skillEndorsements) {
        if (!endorsementsBySkill[e.skill]) {
          endorsementsBySkill[e.skill] = { count: 0, weight: 0, endorsers: [] };
        }
        // Alumni/Coordinator endorsements carry more weight (1.5x)
        const w =
          e.endorserRole === 'SENIOR_ALUMNI' || e.endorserRole === 'PLACEMENT_COORDINATOR' ? 1.5 : 1.0;
        endorsementsBySkill[e.skill].count += 1;
        endorsementsBySkill[e.skill].weight += w;
        endorsementsBySkill[e.skill].endorsers.push({
          id: e.endorser.id,
          fullName: e.endorser.profile?.fullName,
          role: e.endorserRole,
          isVerifiedAlumni:
            e.endorserRole === 'SENIOR_ALUMNI' || e.endorserRole === 'PLACEMENT_COORDINATOR',
        });
      }
    }

    res.json({
      success: true,
      student: {
        id: user.id,
        role: user.role,
        collegeId: user.collegeId,
        fullName: p?.fullName,
        department: p?.department,
        currentSemester: p?.currentSemester,
        graduationYear: p?.graduationYear,
        headline: p?.headline,
        bio: p?.bio,
        profilePhoto: p?.profilePhoto,
        skills: JSON.parse(p?.skills || '[]'),
        areasOfInterest: JSON.parse(p?.areasOfInterest || '[]'),
        githubUrl: p?.githubUrl,
        linkedinUrl: p?.linkedinUrl,
        portfolioUrl: p?.portfolioUrl,
        twitterUrl: p?.twitterUrl,
        cgpa: p?.showCgpa ? p?.cgpa : null,
        isPublicProfile: p?.isPublicProfile,
        privacyMode: p?.privacyMode ?? 'COLLEGE_ONLY',
        openToWork: p?.openToWork ?? false,
        openToMentor: p?.openToMentor ?? false,
        isHiring: p?.isHiring ?? false,
        projects: p?.projects ?? [],
        experiences: p?.experiences ?? [],
        certifications: p?.certifications ?? [],
        achievements: p?.achievements ?? [],
        publications: p?.publications ?? [],
        endorsementsBySkill,
        completenessScore,
        completenessNudges: currentUserId === id ? completenessNudges : [],
        connectionStatus,
        isRequester,
        recentPosts: user.posts.map((post) => ({
          id: post.id,
          title: post.title,
          content: post.content,
          postType: post.postType,
          companyName: post.companyName,
          jobRole: post.jobRole,
          recruitmentYear: post.recruitmentYear,
          isVerifiedPlacementPost: post.isVerifiedPlacementPost,
          likesCount: post.likes.length,
          commentsCount: post._count.comments,
          createdAt: post.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /students/username/:username — Public profile by collegeId (USN slug)
// ─────────────────────────────────────────────────────────────────────────────
export const getStudentByUsername = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { username } = req.params;

    const user = await prisma.user.findUnique({
      where: { collegeId: username.toUpperCase() },
      include: {
        profile: {
          include: {
            projects: { orderBy: { orderIndex: 'asc' } },
            experiences: { orderBy: { orderIndex: 'asc' } },
            certifications: { orderBy: { orderIndex: 'asc' } },
            achievements: { orderBy: { orderIndex: 'asc' } },
            publications: { orderBy: { orderIndex: 'asc' } },
            skillEndorsements: {
              include: {
                endorser: { select: { id: true, role: true, profile: { select: { fullName: true } } } },
              },
            },
          },
        },
      },
    });

    if (!user || !user.isActive || !user.profile) {
      res.status(404).json({ success: false, error: 'Profile not found' });
      return;
    }

    const p = user.profile;

    // Privacy check
    if (!p.isPublicProfile) {
      res.status(403).json({ success: false, error: 'This profile is private' });
      return;
    }

    const endorsementsBySkill: Record<string, { count: number; weight: number }> = {};
    for (const e of p.skillEndorsements) {
      if (!endorsementsBySkill[e.skill]) endorsementsBySkill[e.skill] = { count: 0, weight: 0 };
      const w = e.endorserRole === 'SENIOR_ALUMNI' || e.endorserRole === 'PLACEMENT_COORDINATOR' ? 1.5 : 1.0;
      endorsementsBySkill[e.skill].count += 1;
      endorsementsBySkill[e.skill].weight += w;
    }

    res.json({
      success: true,
      student: {
        id: user.id,
        role: user.role,
        collegeId: user.collegeId,
        fullName: p.fullName,
        department: p.department,
        graduationYear: p.graduationYear,
        headline: p.headline,
        bio: p.bio,
        profilePhoto: p.profilePhoto,
        skills: JSON.parse(p.skills || '[]'),
        areasOfInterest: JSON.parse(p.areasOfInterest || '[]'),
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        portfolioUrl: p.portfolioUrl,
        twitterUrl: p.twitterUrl,
        cgpa: p.showCgpa ? p.cgpa : null,
        openToWork: p.openToWork,
        openToMentor: p.openToMentor,
        isHiring: p.isHiring,
        privacyMode: p.privacyMode,
        projects: p.projects,
        experiences: p.experiences,
        certifications: p.certifications,
        achievements: p.achievements,
        publications: p.publications,
        endorsementsBySkill,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /students/:id — Update core profile fields
// ─────────────────────────────────────────────────────────────────────────────
export const updateStudentProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const targetUserId = req.params.id;
    if (req.user.userId !== targetUserId && req.user.role !== 'ADMINISTRATOR') {
      res.status(403).json({ success: false, error: 'You are only authorized to update your own profile.' });
      return;
    }

    const validated = updateProfileSchema.parse(req.body);

    const updateData: any = {};
    if (validated.fullName !== undefined) updateData.fullName = validated.fullName;
    if (validated.department !== undefined) updateData.department = validated.department;
    if (validated.currentSemester !== undefined) updateData.currentSemester = validated.currentSemester;
    if (validated.graduationYear !== undefined) updateData.graduationYear = validated.graduationYear;
    if (validated.headline !== undefined) updateData.headline = validated.headline;
    if (validated.bio !== undefined) updateData.bio = validated.bio;
    if (validated.skills !== undefined) updateData.skills = JSON.stringify(validated.skills);
    if (validated.areasOfInterest !== undefined) updateData.areasOfInterest = JSON.stringify(validated.areasOfInterest);
    if (validated.githubUrl !== undefined) updateData.githubUrl = validated.githubUrl || null;
    if (validated.linkedinUrl !== undefined) updateData.linkedinUrl = validated.linkedinUrl || null;
    if (validated.portfolioUrl !== undefined) updateData.portfolioUrl = validated.portfolioUrl || null;
    if (validated.twitterUrl !== undefined) updateData.twitterUrl = validated.twitterUrl || null;
    if (validated.isPublicProfile !== undefined) updateData.isPublicProfile = validated.isPublicProfile;
    if (validated.privacyMode !== undefined) updateData.privacyMode = validated.privacyMode;
    if (validated.showCgpa !== undefined) updateData.showCgpa = validated.showCgpa;
    if (validated.showPlacementDetails !== undefined) updateData.showPlacementDetails = validated.showPlacementDetails;
    if (validated.openToWork !== undefined) updateData.openToWork = validated.openToWork;
    if (validated.openToMentor !== undefined) updateData.openToMentor = validated.openToMentor;
    if (validated.isHiring !== undefined) updateData.isHiring = validated.isHiring;

    const updatedProfile = await prisma.studentProfile.update({
      where: { userId: targetUserId },
      data: updateData,
    });

    dataFileSync.syncNewStudentProfile({
      id: updatedProfile.id,
      userId: updatedProfile.userId,
      department: updatedProfile.department,
      currentSemester: updatedProfile.currentSemester,
      graduationYear: updatedProfile.graduationYear,
      headline: updatedProfile.headline,
      bio: updatedProfile.bio,
      skills: JSON.parse(updatedProfile.skills || '[]'),
      areasOfInterest: JSON.parse(updatedProfile.areasOfInterest || '[]'),
      githubUrl: updatedProfile.githubUrl,
      linkedinUrl: updatedProfile.linkedinUrl,
      portfolioUrl: updatedProfile.portfolioUrl,
      twitterUrl: (updatedProfile as any).twitterUrl,
      openToWork: (updatedProfile as any).openToWork,
      openToMentor: (updatedProfile as any).openToMentor,
      isHiring: (updatedProfile as any).isHiring,
      privacyMode: (updatedProfile as any).privacyMode,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      profile: {
        ...updatedProfile,
        skills: JSON.parse(updatedProfile.skills || '[]'),
        areasOfInterest: JSON.parse(updatedProfile.areasOfInterest || '[]'),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PROJECTS CRUD
// ─────────────────────────────────────────────────────────────────────────────
export const addProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) { res.status(404).json({ success: false, error: 'Profile not found' }); return; }
    const data = profileProjectSchema.parse(req.body);
    const project = await prisma.profileProject.create({
      data: { profileId: profile.id, ...data, techStack: JSON.stringify(data.techStack) },
    });
    dataFileSync.syncProfileProject({ id: project.id, profileId: project.profileId, title: project.title, description: project.description, techStack: data.techStack, githubUrl: project.githubUrl, demoUrl: project.demoUrl, startDate: project.startDate, endDate: project.endDate, isOngoing: project.isOngoing });
    res.status(201).json({ success: true, project: { ...project, techStack: JSON.parse(project.techStack) } });
  } catch (error) { next(error); }
};

export const updateProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { projectId } = req.params;
    const existing = await prisma.profileProject.findUnique({ where: { id: projectId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    const data = profileProjectSchema.partial().parse(req.body);
    const updateData: any = { ...data };
    if (data.techStack) updateData.techStack = JSON.stringify(data.techStack);
    const project = await prisma.profileProject.update({ where: { id: projectId }, data: updateData });
    dataFileSync.syncProfileProject({ id: project.id, profileId: project.profileId, title: project.title, description: project.description, techStack: JSON.parse(project.techStack), githubUrl: project.githubUrl, demoUrl: project.demoUrl, startDate: project.startDate, endDate: project.endDate, isOngoing: project.isOngoing });
    res.json({ success: true, project: { ...project, techStack: JSON.parse(project.techStack) } });
  } catch (error) { next(error); }
};

export const deleteProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { projectId } = req.params;
    const existing = await prisma.profileProject.findUnique({ where: { id: projectId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    await prisma.profileProject.delete({ where: { id: projectId } });
    res.json({ success: true, message: 'Project deleted' });
  } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPERIENCE CRUD
// ─────────────────────────────────────────────────────────────────────────────
export const addExperience = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) { res.status(404).json({ success: false, error: 'Profile not found' }); return; }
    const data = profileExperienceSchema.parse(req.body);
    const exp = await prisma.profileExperience.create({
      data: { profileId: profile.id, ...data, skills: JSON.stringify(data.skills) },
    });
    dataFileSync.syncProfileExperience({ id: exp.id, profileId: exp.profileId, type: exp.type, title: exp.title, companyName: exp.companyName, location: exp.location, startDate: exp.startDate, endDate: exp.endDate, isCurrent: exp.isCurrent, description: exp.description, skills: data.skills });
    res.status(201).json({ success: true, experience: { ...exp, skills: JSON.parse(exp.skills) } });
  } catch (error) { next(error); }
};

export const updateExperience = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { expId } = req.params;
    const existing = await prisma.profileExperience.findUnique({ where: { id: expId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    const data = profileExperienceSchema.partial().parse(req.body);
    const updateData: any = { ...data };
    if (data.skills) updateData.skills = JSON.stringify(data.skills);
    const exp = await prisma.profileExperience.update({ where: { id: expId }, data: updateData });
    dataFileSync.syncProfileExperience({ id: exp.id, profileId: exp.profileId, type: exp.type, title: exp.title, companyName: exp.companyName, location: exp.location, startDate: exp.startDate, endDate: exp.endDate, isCurrent: exp.isCurrent, description: exp.description, skills: JSON.parse(exp.skills) });
    res.json({ success: true, experience: { ...exp, skills: JSON.parse(exp.skills) } });
  } catch (error) { next(error); }
};

export const deleteExperience = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { expId } = req.params;
    const existing = await prisma.profileExperience.findUnique({ where: { id: expId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    await prisma.profileExperience.delete({ where: { id: expId } });
    res.json({ success: true, message: 'Experience deleted' });
  } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// CERTIFICATIONS CRUD
// ─────────────────────────────────────────────────────────────────────────────
export const addCertification = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) { res.status(404).json({ success: false, error: 'Profile not found' }); return; }
    const data = profileCertificationSchema.parse(req.body);
    const cert = await prisma.profileCertification.create({ data: { profileId: profile.id, ...data } });
    dataFileSync.syncProfileCertification({ id: cert.id, profileId: cert.profileId, name: cert.name, issuingOrg: cert.issuingOrg, issueDate: cert.issueDate, expiryDate: cert.expiryDate, credentialId: cert.credentialId, credentialUrl: cert.credentialUrl });
    res.status(201).json({ success: true, certification: cert });
  } catch (error) { next(error); }
};

export const updateCertification = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { certId } = req.params;
    const existing = await prisma.profileCertification.findUnique({ where: { id: certId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    const data = profileCertificationSchema.partial().parse(req.body);
    const cert = await prisma.profileCertification.update({ where: { id: certId }, data });
    dataFileSync.syncProfileCertification({ id: cert.id, profileId: cert.profileId, name: cert.name, issuingOrg: cert.issuingOrg, issueDate: cert.issueDate, expiryDate: cert.expiryDate, credentialId: cert.credentialId, credentialUrl: cert.credentialUrl });
    res.json({ success: true, certification: cert });
  } catch (error) { next(error); }
};

export const deleteCertification = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { certId } = req.params;
    const existing = await prisma.profileCertification.findUnique({ where: { id: certId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    await prisma.profileCertification.delete({ where: { id: certId } });
    res.json({ success: true, message: 'Certification deleted' });
  } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// ACHIEVEMENTS CRUD
// ─────────────────────────────────────────────────────────────────────────────
export const addAchievement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) { res.status(404).json({ success: false, error: 'Profile not found' }); return; }
    const data = profileAchievementSchema.parse(req.body);
    const item = await prisma.profileAchievement.create({ data: { profileId: profile.id, ...data } });
    dataFileSync.syncProfileAchievement({ id: item.id, profileId: item.profileId, title: item.title, issuer: item.issuer, date: item.date, description: item.description, url: item.url });
    res.status(201).json({ success: true, achievement: item });
  } catch (error) { next(error); }
};

export const updateAchievement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { achId } = req.params;
    const existing = await prisma.profileAchievement.findUnique({ where: { id: achId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    const data = profileAchievementSchema.partial().parse(req.body);
    const item = await prisma.profileAchievement.update({ where: { id: achId }, data });
    dataFileSync.syncProfileAchievement({ id: item.id, profileId: item.profileId, title: item.title, issuer: item.issuer, date: item.date, description: item.description, url: item.url });
    res.json({ success: true, achievement: item });
  } catch (error) { next(error); }
};

export const deleteAchievement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { achId } = req.params;
    const existing = await prisma.profileAchievement.findUnique({ where: { id: achId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    await prisma.profileAchievement.delete({ where: { id: achId } });
    res.json({ success: true, message: 'Achievement deleted' });
  } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUBLICATIONS CRUD
// ─────────────────────────────────────────────────────────────────────────────
export const addPublication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) { res.status(404).json({ success: false, error: 'Profile not found' }); return; }
    const data = profilePublicationSchema.parse(req.body);
    const item = await prisma.profilePublication.create({ data: { profileId: profile.id, ...data } });
    dataFileSync.syncProfilePublication({ id: item.id, profileId: item.profileId, title: item.title, publisher: item.publisher, publicationDate: item.publicationDate, url: item.url, doi: item.doi, description: item.description, authors: item.authors });
    res.status(201).json({ success: true, publication: item });
  } catch (error) { next(error); }
};

export const updatePublication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { pubId } = req.params;
    const existing = await prisma.profilePublication.findUnique({ where: { id: pubId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    const data = profilePublicationSchema.partial().parse(req.body);
    const item = await prisma.profilePublication.update({ where: { id: pubId }, data });
    dataFileSync.syncProfilePublication({ id: item.id, profileId: item.profileId, title: item.title, publisher: item.publisher, publicationDate: item.publicationDate, url: item.url, doi: item.doi, description: item.description, authors: item.authors });
    res.json({ success: true, publication: item });
  } catch (error) { next(error); }
};

export const deletePublication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { pubId } = req.params;
    const existing = await prisma.profilePublication.findUnique({ where: { id: pubId }, include: { profile: true } });
    if (!existing || existing.profile.userId !== req.user.userId) {
      res.status(403).json({ success: false, error: 'Not authorized' }); return;
    }
    await prisma.profilePublication.delete({ where: { id: pubId } });
    res.json({ success: true, message: 'Publication deleted' });
  } catch (error) { next(error); }
};

// ─────────────────────────────────────────────────────────────────────────────
// SKILL ENDORSEMENTS
// ─────────────────────────────────────────────────────────────────────────────
export const endorseSkill = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { id: targetUserId } = req.params;

    if (req.user.userId === targetUserId) {
      res.status(400).json({ success: false, error: 'You cannot endorse your own skills' });
      return;
    }

    const profile = await prisma.studentProfile.findUnique({ where: { userId: targetUserId } });
    if (!profile) { res.status(404).json({ success: false, error: 'Profile not found' }); return; }

    const { skill } = skillEndorsementSchema.parse(req.body);

    // Verify the skill is on the user's profile
    const profileSkills: string[] = JSON.parse(profile.skills || '[]');
    if (!profileSkills.includes(skill)) {
      res.status(400).json({ success: false, error: 'Skill is not on this user\'s profile' });
      return;
    }

    const endorsement = await prisma.skillEndorsement.upsert({
      where: { profileId_endorserId_skill: { profileId: profile.id, endorserId: req.user.userId, skill } },
      update: {},
      create: {
        profileId: profile.id,
        endorserId: req.user.userId,
        endorserRole: req.user.role,
        skill,
      },
    });

    dataFileSync.syncSkillEndorsement({ id: endorsement.id, profileId: endorsement.profileId, endorserId: endorsement.endorserId, endorserRole: endorsement.endorserRole, skill: endorsement.skill });
    res.status(201).json({ success: true, endorsement });
  } catch (error) { next(error); }
};

export const removeEndorsement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: 'Auth required' }); return; }
    const { id: targetUserId } = req.params;
    const { skill } = req.body;

    const profile = await prisma.studentProfile.findUnique({ where: { userId: targetUserId } });
    if (!profile) { res.status(404).json({ success: false, error: 'Profile not found' }); return; }

    await prisma.skillEndorsement.deleteMany({
      where: { profileId: profile.id, endorserId: req.user.userId, skill },
    });

    res.json({ success: true, message: 'Endorsement removed' });
  } catch (error) { next(error); }
};
