import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { AuthRequest } from '../types';
import { dataFileSync } from '../services/dataFileSyncService';

export const getMentors = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const mentors = await prisma.user.findMany({
      where: {
        role: { in: ['SENIOR_ALUMNI', 'ADMINISTRATOR', 'PLACEMENT_COORDINATOR'] },
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        role: true,
        profile: {
          select: {
            fullName: true,
            department: true,
            graduationYear: true,
            headline: true,
            bio: true,
            skills: true,
            profilePhoto: true,
            linkedinUrl: true,
            githubUrl: true,
          },
        },
        receivedMentorshipRequests: {
          where: { status: 'COMPLETED', rating: { not: null } },
          select: { rating: true },
        },
      },
    });

    const formattedMentors = mentors.map((m) => {
      const ratings = m.receivedMentorshipRequests.map((r) => r.rating || 5);
      const avgRating = ratings.length > 0 ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '5.0';

      return {
        id: m.id,
        email: m.email,
        role: m.role,
        fullName: m.profile?.fullName || 'BMSCE Alumni Mentor',
        department: m.profile?.department || 'CSE',
        graduationYear: m.profile?.graduationYear || 2024,
        headline: m.profile?.headline || 'Software Engineer & BMSCE Alum',
        bio: m.profile?.bio,
        skills: JSON.parse(m.profile?.skills || '[]'),
        profilePhoto: m.profile?.profilePhoto,
        linkedinUrl: m.profile?.linkedinUrl,
        githubUrl: m.profile?.githubUrl,
        averageRating: parseFloat(avgRating),
        sessionsCompleted: ratings.length,
      };
    });

    res.json({
      success: true,
      count: formattedMentors.length,
      data: formattedMentors,
    });
  } catch (error) {
    next(error);
  }
};

export const requestMentorship = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { mentorId, type, targetCompany, targetRole, preferredDate } = req.body;

    if (!mentorId) {
      res.status(400).json({ success: false, error: 'Mentor ID is required' });
      return;
    }

    if (mentorId === req.user.userId) {
      res.status(400).json({ success: false, error: 'You cannot request mentorship with yourself.' });
      return;
    }

    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
    });

    if (!mentor) {
      res.status(404).json({ success: false, error: 'Selected mentor not found' });
      return;
    }

    const request = await prisma.mentorshipRequest.create({
      data: {
        menteeId: req.user.userId,
        mentorId,
        type: type || 'MOCK_INTERVIEW',
        targetCompany: targetCompany || 'Top Tech Firm',
        targetRole: targetRole || 'Software Development Engineer',
        preferredDate: preferredDate ? new Date(preferredDate) : new Date(Date.now() + 48 * 3600 * 1000),
        status: 'PENDING',
      },
      include: {
        mentor: {
          select: {
            profile: { select: { fullName: true } },
          },
        },
      },
    });

    // Sync to dataset files
    dataFileSync.syncMentorshipRequest({
      id: request.id,
      menteeId: request.menteeId,
      mentorId: request.mentorId,
      type: request.type,
      targetCompany: request.targetCompany,
      targetRole: request.targetRole,
      preferredDate: request.preferredDate,
      status: request.status,
    });

    // Notify mentor
    await prisma.notification.create({
      data: {
        userId: mentorId,
        type: 'MENTORSHIP_REQUEST',
        message: `${req.user.fullName || 'A student'} requested a ${type === 'RESUME_REVIEW' ? 'Resume Review' : 'Mock Interview'} for ${targetRole || 'SDE'}.`,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Mentorship request submitted! The mentor will confirm and send a meeting link.',
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyMentorshipRequests = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    // Requests as mentee (outgoing)
    const asMentee = await prisma.mentorshipRequest.findMany({
      where: { menteeId: req.user.userId },
      include: {
        mentor: {
          select: {
            id: true,
            email: true,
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
      orderBy: { createdAt: 'desc' },
    });

    // Requests as mentor (incoming)
    const asMentor = await prisma.mentorshipRequest.findMany({
      where: { mentorId: req.user.userId },
      include: {
        mentee: {
          select: {
            id: true,
            email: true,
            collegeId: true,
            profile: {
              select: {
                fullName: true,
                department: true,
                currentSemester: true,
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
      data: {
        outgoing: asMentee,
        incoming: asMentor,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMentorshipStatus = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id } = req.params;
    const { status, meetingLink, feedbackNotes, rating } = req.body;

    const session = await prisma.mentorshipRequest.findUnique({
      where: { id },
    });

    if (!session) {
      res.status(404).json({ success: false, error: 'Session not found' });
      return;
    }

    const isMentor = session.mentorId === req.user.userId;
    const isMentee = session.menteeId === req.user.userId;

    if (!isMentor && !isMentee && req.user.role !== 'ADMINISTRATOR') {
      res.status(403).json({ success: false, error: 'Unauthorized to modify this session.' });
      return;
    }

    const updateData: any = {};
    if (status) updateData.status = status;
    if (meetingLink !== undefined) updateData.meetingLink = meetingLink;
    if (feedbackNotes !== undefined) updateData.feedbackNotes = feedbackNotes;
    if (rating !== undefined && isMentee) updateData.rating = parseInt(rating);

    const updated = await prisma.mentorshipRequest.update({
      where: { id },
      data: updateData,
    });

    // Sync updated mentorship session to dataset
    dataFileSync.syncMentorshipRequest({
      id: updated.id,
      menteeId: updated.menteeId,
      mentorId: updated.mentorId,
      type: updated.type,
      targetCompany: updated.targetCompany,
      targetRole: updated.targetRole,
      preferredDate: updated.preferredDate,
      status: updated.status,
      meetingLink: updated.meetingLink,
      feedbackNotes: updated.feedbackNotes,
      rating: updated.rating,
    });

    // Notify the other party
    const targetUserId = isMentor ? session.menteeId : session.mentorId;
    await prisma.notification.create({
      data: {
        userId: targetUserId,
        type: 'MENTORSHIP_UPDATE',
        message: `Mentorship session status updated: ${status || 'Feedback received'}`,
      },
    });

    res.json({
      success: true,
      message: 'Mentorship session updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
