import { Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { AuthRequest } from '../types';
import { dataFileSync } from '../services/dataFileSyncService';

export const getRoadmaps = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const roadmaps = await prisma.roadmap.findMany({
      include: {
        semesters: {
          orderBy: { semesterNumber: 'asc' },
          select: {
            id: true,
            semesterNumber: true,
            title: true,
            description: true,
            focusGoal: true,
            _count: { select: { topics: true } },
          },
        },
      },
      orderBy: { isDefault: 'desc' },
    });

    res.json({ success: true, data: roadmaps });
  } catch (error) {
    next(error);
  }
};

export const getSemesterRoadmap = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { semester } = req.params;
    const semNumber = parseInt(semester, 10);
    const userId = req.user?.userId;

    if (isNaN(semNumber) || semNumber < 1 || semNumber > 8) {
      res.status(400).json({ success: false, error: 'Semester must be a number between 1 and 8' });
      return;
    }

    const semesterData = await prisma.roadmapSemester.findFirst({
      where: { semesterNumber: semNumber },
      include: {
        topics: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!semesterData) {
      res.status(404).json({ success: false, error: `Roadmap for Semester ${semNumber} not found` });
      return;
    }

    // Retrieve user progress if logged in
    let userProgressMap: Record<string, { completed: boolean; completedAt: Date | null; notes: string | null }> = {};
    if (userId) {
      const topicIds = semesterData.topics.map((t) => t.id);
      const progressRecords = await prisma.studentRoadmapProgress.findMany({
        where: {
          userId,
          topicId: { in: topicIds },
        },
      });
      progressRecords.forEach((p) => {
        userProgressMap[p.topicId] = {
          completed: p.completed,
          completedAt: p.completedAt,
          notes: p.notes,
        };
      });
    }

    const topicsWithProgress = semesterData.topics.map((t) => ({
      id: t.id,
      category: t.category,
      title: t.title,
      description: t.description,
      resources: JSON.parse(t.resources || '[]'),
      projectSuggestions: JSON.parse(t.projectSuggestions || '[]'),
      prerequisites: JSON.parse(t.prerequisites || '[]'),
      estimatedHours: t.estimatedHours,
      orderIndex: t.orderIndex,
      isCompleted: userProgressMap[t.id]?.completed || false,
      completedAt: userProgressMap[t.id]?.completedAt || null,
      notes: userProgressMap[t.id]?.notes || null,
    }));

    const totalTopics = topicsWithProgress.length;
    const completedTopics = topicsWithProgress.filter((t) => t.isCompleted).length;
    const progressPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    res.json({
      success: true,
      data: {
        id: semesterData.id,
        semesterNumber: semesterData.semesterNumber,
        title: semesterData.title,
        description: semesterData.description,
        focusGoal: semesterData.focusGoal,
        progressSummary: {
          totalTopics,
          completedTopics,
          progressPercentage,
        },
        topics: topicsWithProgress,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateTopicProgress = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { topicId, completed, notes } = req.body;
    const userId = req.user.userId;

    if (!topicId) {
      res.status(400).json({ success: false, error: 'topicId is required' });
      return;
    }

    const topic = await prisma.roadmapTopic.findUnique({ where: { id: topicId } });
    if (!topic) {
      res.status(404).json({ success: false, error: 'Topic not found' });
      return;
    }

    const progress = await prisma.studentRoadmapProgress.upsert({
      where: {
        userId_topicId: { userId, topicId },
      },
      update: {
        completed: Boolean(completed),
        completedAt: completed ? new Date() : null,
        notes: notes !== undefined ? notes : undefined,
      },
      create: {
        userId,
        topicId,
        completed: Boolean(completed),
        completedAt: completed ? new Date() : null,
        notes: notes || null,
      },
    });

    dataFileSync.syncRoadmapProgress({
      id: progress.id,
      userId: progress.userId,
      topicId: progress.topicId,
      completed: progress.completed,
      completedAt: progress.completedAt,
    });

    res.json({
      success: true,
      message: completed ? 'Topic marked as completed!' : 'Topic marked as pending',
      data: progress,
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentProgressSummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const userId = req.user.userId;

    const defaultRoadmap = await prisma.roadmap.findFirst({
      where: { isDefault: true },
      select: { id: true },
    });

    const semesters = await prisma.roadmapSemester.findMany({
      where: defaultRoadmap ? { roadmapId: defaultRoadmap.id } : undefined,
      include: {
        topics: {
          select: { id: true },
        },
      },
      orderBy: { semesterNumber: 'asc' },
    });

    const userCompleted = await prisma.studentRoadmapProgress.findMany({
      where: {
        userId,
        completed: true,
      },
      select: { topicId: true },
    });

    const completedSet = new Set(userCompleted.map((u) => u.topicId));

    let totalAllTopics = 0;
    let totalAllCompleted = 0;

    const semesterProgress = semesters.map((s) => {
      const semTotal = s.topics.length;
      const semCompleted = s.topics.filter((t) => completedSet.has(t.id)).length;
      totalAllTopics += semTotal;
      totalAllCompleted += semCompleted;

      return {
        semesterNumber: s.semesterNumber,
        title: s.title,
        totalTopics: semTotal,
        completedTopics: semCompleted,
        percentage: semTotal > 0 ? Math.round((semCompleted / semTotal) * 100) : 0,
      };
    });

    const calculatedPct = totalAllTopics > 0 ? Math.round((totalAllCompleted / totalAllTopics) * 100) : 0;
    const overallPercentage = totalAllCompleted > 0 && calculatedPct === 0 ? 1 : calculatedPct;

    res.json({
      success: true,
      data: {
        overallPercentage,
        totalTopics: totalAllTopics,
        completedTopics: totalAllCompleted,
        semesters: semesterProgress,
      },
    });
  } catch (error) {
    next(error);
  }
};
