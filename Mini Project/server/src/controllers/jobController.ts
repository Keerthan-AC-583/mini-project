import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { AuthRequest } from '../types';
import { dataFileSync } from '../services/dataFileSyncService';

export const getJobs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { type, search, role } = req.query;

    const where: any = { isActive: true };

    if (type && typeof type === 'string' && type !== 'ALL') {
      where.employmentType = type;
    }

    if (role && typeof role === 'string') {
      where.jobRole = { contains: role };
    }

    if (search && typeof search === 'string') {
      where.OR = [
        { title: { contains: search } },
        { companyName: { contains: search } },
        { jobRole: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const jobs = await prisma.jobPosting.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        postedBy: {
          select: {
            id: true,
            email: true,
            role: true,
            profile: {
              select: {
                fullName: true,
                headline: true,
                department: true,
                graduationYear: true,
                profilePhoto: true,
              },
            },
          },
        },
      },
    });

    const formattedJobs = jobs.map((job) => ({
      ...job,
      requirements: JSON.parse(job.requirements || '[]'),
    }));

    res.json({
      success: true,
      count: formattedJobs.length,
      data: formattedJobs,
    });
  } catch (error) {
    next(error);
  }
};

export const getJobById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const job = await prisma.jobPosting.findUnique({
      where: { id },
      include: {
        postedBy: {
          select: {
            id: true,
            email: true,
            role: true,
            profile: {
              select: {
                fullName: true,
                headline: true,
                department: true,
                profilePhoto: true,
              },
            },
          },
        },
      },
    });

    if (!job) {
      res.status(404).json({ success: false, error: 'Job opening not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        ...job,
        requirements: JSON.parse(job.requirements || '[]'),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createJob = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const {
      title,
      companyName,
      jobRole,
      batchEligible,
      employmentType,
      location,
      ctcOrStipend,
      description,
      requirements,
      referralLink,
      deadline,
    } = req.body;

    if (!title || !companyName || !jobRole || !description) {
      res.status(400).json({
        success: false,
        error: 'Title, company name, job role, and description are required.',
      });
      return;
    }

    const job = await prisma.jobPosting.create({
      data: {
        title,
        companyName,
        jobRole,
        batchEligible: batchEligible || '2024, 2025, 2026',
        employmentType: employmentType || 'Full-Time',
        location: location || 'Bengaluru',
        ctcOrStipend: ctcOrStipend || null,
        description,
        requirements: JSON.stringify(Array.isArray(requirements) ? requirements : []),
        referralLink: referralLink || null,
        deadline: deadline ? new Date(deadline) : null,
        postedById: req.user.userId,
      },
    });

    // Synchronize to dataset data files (jobs.csv and MongoDB collections)
    dataFileSync.syncJobPosting({
      id: job.id,
      title: job.title,
      companyName: job.companyName,
      jobRole: job.jobRole,
      batchEligible: job.batchEligible,
      employmentType: job.employmentType,
      location: job.location,
      ctcOrStipend: job.ctcOrStipend,
      description: job.description,
      requirements: Array.isArray(requirements) ? requirements : [],
      postedById: job.postedById,
      applicantsCount: 0,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Job / Referral opening published successfully!',
      data: {
        ...job,
        requirements: JSON.parse(job.requirements || '[]'),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const requestReferral = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id: jobId } = req.params;
    const { resumeUrl, referralNote, cgpa } = req.body;

    const job = await prisma.jobPosting.findUnique({
      where: { id: jobId },
      include: { postedBy: true },
    });

    if (!job || !job.isActive) {
      res.status(404).json({ success: false, error: 'Job opening is no longer active' });
      return;
    }

    if (job.postedById === req.user.userId) {
      res.status(400).json({ success: false, error: 'You cannot request a referral for a post you created.' });
      return;
    }

    const existingApp = await prisma.jobApplication.findUnique({
      where: {
        jobId_applicantId: {
          jobId,
          applicantId: req.user.userId,
        },
      },
    });

    if (existingApp) {
      res.status(409).json({ success: false, error: 'You have already submitted a referral request for this opening.' });
      return;
    }

    const application = await prisma.$transaction(async (tx) => {
      const appRecord = await tx.jobApplication.create({
        data: {
          jobId,
          applicantId: req.user!.userId,
          resumeUrl: resumeUrl || null,
          referralNote: referralNote || '',
          cgpa: cgpa ? parseFloat(cgpa) : null,
          status: 'PENDING',
        },
      });

      await tx.jobPosting.update({
        where: { id: jobId },
        data: { applicantsCount: { increment: 1 } },
      });

      // Dispatch in-app notification to the senior who posted the opening
      await tx.notification.create({
        data: {
          userId: job.postedById,
          type: 'REFERRAL_REQUEST',
          message: `${req.user!.fullName || 'A student'} requested a referral for ${job.title} at ${job.companyName}`,
        },
      });

      return appRecord;
    });

    // Synchronize referral request to dataset files (job_applications.csv and collections)
    dataFileSync.syncJobApplication({
      id: application.id,
      jobId: application.jobId,
      applicantId: application.applicantId,
      resumeUrl: application.resumeUrl,
      referralNote: application.referralNote,
      cgpa: application.cgpa,
      status: application.status,
    });

    res.status(201).json({
      success: true,
      message: 'Referral request dispatched directly to senior! You will receive an update once reviewed.',
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

export const getJobApplications = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id: jobId } = req.params;
    const job = await prisma.jobPosting.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      res.status(404).json({ success: false, error: 'Job opening not found' });
      return;
    }

    // Only creator or admin can view applications
    if (job.postedById !== req.user.userId && req.user.role !== 'ADMINISTRATOR' && req.user.role !== 'PLACEMENT_COORDINATOR') {
      res.status(403).json({ success: false, error: 'Unauthorized to view applications for this listing' });
      return;
    }

    const applications = await prisma.jobApplication.findMany({
      where: { jobId },
      include: {
        applicant: {
          select: {
            id: true,
            email: true,
            collegeId: true,
            profile: {
              select: {
                fullName: true,
                department: true,
                currentSemester: true,
                graduationYear: true,
                cgpa: true,
                skills: true,
                githubUrl: true,
                linkedinUrl: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    next(error);
  }
};

export const updateApplicationStatus = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { appId } = req.params;
    const { status } = req.body;

    const application = await prisma.jobApplication.findUnique({
      where: { id: appId },
      include: { job: true },
    });

    if (!application) {
      res.status(404).json({ success: false, error: 'Application not found' });
      return;
    }

    if (application.job.postedById !== req.user.userId && req.user.role !== 'ADMINISTRATOR') {
      res.status(403).json({ success: false, error: 'Unauthorized to update this application' });
      return;
    }

    const updated = await prisma.jobApplication.update({
      where: { id: appId },
      data: { status },
    });

    // Synchronize status update to dataset files
    dataFileSync.syncJobApplication({
      id: updated.id,
      jobId: updated.jobId,
      applicantId: updated.applicantId,
      resumeUrl: updated.resumeUrl,
      referralNote: updated.referralNote,
      cgpa: updated.cgpa,
      status: updated.status,
    });

    // Notify applicant
    await prisma.notification.create({
      data: {
        userId: updated.applicantId,
        type: 'REFERRAL_UPDATE',
        message: `Your referral application for ${application.job.title} at ${application.job.companyName} was updated to ${status}.`,
      },
    });

    res.json({
      success: true,
      message: `Application marked as ${status}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
