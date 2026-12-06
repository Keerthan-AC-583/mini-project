import { Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { AuthRequest } from '../types';

export const getAuditLogs = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const logs = await prisma.auditLog.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            profile: { select: { fullName: true } },
          },
        },
      },
    });

    const formatted = logs.map((l) => ({
      id: l.id,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      details: (() => {
        try {
          return JSON.parse(l.details);
        } catch {
          return l.details;
        }
      })(),
      performedBy: l.user?.profile?.fullName || l.user?.email || 'System',
      userRole: l.user?.role,
      createdAt: l.createdAt,
    }));

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

export const getPendingVerifications = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const pending = await prisma.placementRecord.findMany({
      where: { verificationStatus: 'PENDING_VERIFICATION' },
      orderBy: { createdAt: 'desc' },
      include: {
        importBatch: {
          select: { filename: true, createdAt: true },
        },
      },
    });

    const formatted = pending.map((r) => ({
      id: r.id,
      companyName: r.companyName,
      companyCategory: r.companyCategory,
      recruitmentYear: r.recruitmentYear,
      academicYear: r.academicYear,
      jobRole: r.jobRole,
      employmentType: r.employmentType,
      annualCtc: r.annualCtc,
      fixedCompensation: r.fixedCompensation,
      internshipStipend: r.internshipStipend,
      dataSource: r.dataSource,
      createdAt: r.createdAt,
      importFilename: r.importBatch?.filename,
    }));

    res.json({ success: true, count: formatted.length, data: formatted });
  } catch (error) {
    next(error);
  }
};

export const getReports = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const reports = await prisma.report.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: {
          select: { id: true, email: true, profile: { select: { fullName: true } } },
        },
        reportedPost: {
          select: { id: true, title: true, content: true, authorId: true },
        },
      },
    });

    res.json({ success: true, data: reports });
  } catch (error) {
    next(error);
  }
};

export const resolveReport = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, adminNotes, removePost } = req.body; // status: 'RESOLVED' or 'DISMISSED'

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    if (removePost && report.reportedPostId) {
      await prisma.post.delete({ where: { id: report.reportedPostId } });
    }

    const updated = await prisma.report.update({
      where: { id },
      data: {
        status: status || 'RESOLVED',
        adminNotes: adminNotes || null,
      },
    });

    res.json({ success: true, message: 'Report resolved', data: updated });
  } catch (error) {
    next(error);
  }
};

export const getCollegeConfig = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const config = await prisma.collegeConfig.findUnique({
      where: { id: 'bmsce-config' },
    });
    res.json({
      success: true,
      data: {
        id: config?.id,
        collegeName: config?.collegeName,
        collegeShortName: config?.collegeShortName,
        allowedEmailDomains: JSON.parse(config?.allowedEmailDomains || '["bmsce.ac.in"]'),
        strictDomainCheck: config?.strictDomainCheck,
        allowDemoDataMode: config?.allowDemoDataMode,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCollegeConfig = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { allowedEmailDomains, strictDomainCheck, allowDemoDataMode } = req.body;

    const updated = await prisma.collegeConfig.update({
      where: { id: 'bmsce-config' },
      data: {
        allowedEmailDomains: allowedEmailDomains ? JSON.stringify(allowedEmailDomains) : undefined,
        strictDomainCheck: strictDomainCheck !== undefined ? strictDomainCheck : undefined,
        allowDemoDataMode: allowDemoDataMode !== undefined ? allowDemoDataMode : undefined,
      },
    });

    res.json({
      success: true,
      message: 'College configuration updated',
      data: {
        ...updated,
        allowedEmailDomains: JSON.parse(updated.allowedEmailDomains),
      },
    });
  } catch (error) {
    next(error);
  }
};
