import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { AuthRequest } from '../types';
import { dataFileSync } from '../services/dataFileSyncService';

export const getInterviewQuestions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { company, topic, difficulty, round, search } = req.query;

    const where: any = {};

    if (company && typeof company === 'string') {
      where.companyName = { contains: company };
    }

    if (topic && typeof topic === 'string' && topic !== 'ALL') {
      where.topic = topic;
    }

    if (difficulty && typeof difficulty === 'string' && difficulty !== 'ALL') {
      where.difficulty = difficulty;
    }

    if (round && typeof round === 'string') {
      where.roundName = { contains: round };
    }

    if (search && typeof search === 'string') {
      where.OR = [
        { questionTitle: { contains: search } },
        { questionDetails: { contains: search } },
        { companyName: { contains: search } },
        { topic: { contains: search } },
      ];
    }

    const questions = await prisma.interviewQuestion.findMany({
      where,
      orderBy: [{ upvotes: 'desc' }, { createdAt: 'desc' }],
    });

    res.json({
      success: true,
      count: questions.length,
      data: questions,
    });
  } catch (error) {
    next(error);
  }
};

export const addInterviewQuestion = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const {
      companyName,
      jobRole,
      roundName,
      topic,
      difficulty,
      questionTitle,
      questionDetails,
      suggestedApproach,
    } = req.body;

    if (!companyName || !questionTitle || !questionDetails) {
      res.status(400).json({
        success: false,
        error: 'Company name, question title, and question details are required.',
      });
      return;
    }

    const authorName = req.user?.fullName || 'BMSCE Student (Peer-Shared)';

    const question = await prisma.interviewQuestion.create({
      data: {
        companyName,
        jobRole: jobRole || 'Software Development Engineer',
        roundName: roundName || 'Technical Round 1',
        topic: topic || 'DSA',
        difficulty: difficulty || 'Medium',
        questionTitle,
        questionDetails,
        suggestedApproach: suggestedApproach || null,
        peerAuthorName: authorName,
        isVerified: req.user?.role === 'PLACEMENT_COORDINATOR' || req.user?.role === 'ADMINISTRATOR',
        upvotes: 0,
      },
    });

    // Synchronize newly added interview question to dataset files (interview_questions.csv & collections)
    dataFileSync.syncInterviewQuestion({
      id: question.id,
      companyName: question.companyName,
      jobRole: question.jobRole,
      roundName: question.roundName,
      topic: question.topic,
      difficulty: question.difficulty,
      questionTitle: question.questionTitle,
      questionDetails: question.questionDetails,
      suggestedApproach: question.suggestedApproach,
      peerAuthorName: question.peerAuthorName,
      isVerified: question.isVerified,
      upvotes: question.upvotes,
    });

    res.status(201).json({
      success: true,
      message: 'Interview question added to the BMSCE preparation question bank!',
      data: question,
    });
  } catch (error) {
    next(error);
  }
};

export const upvoteQuestion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const question = await prisma.interviewQuestion.update({
      where: { id },
      data: { upvotes: { increment: 1 } },
    });

    // Synchronize upvoted question to dataset files
    dataFileSync.syncInterviewQuestion({
      id: question.id,
      companyName: question.companyName,
      jobRole: question.jobRole,
      roundName: question.roundName,
      topic: question.topic,
      difficulty: question.difficulty,
      questionTitle: question.questionTitle,
      questionDetails: question.questionDetails,
      suggestedApproach: question.suggestedApproach,
      peerAuthorName: question.peerAuthorName,
      isVerified: question.isVerified,
      upvotes: question.upvotes,
    });

    res.json({
      success: true,
      upvotes: question.upvotes,
    });
  } catch (error) {
    next(error);
  }
};
