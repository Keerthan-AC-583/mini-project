import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { rankPostIds } from '../services/postSearchService';

const POST_AUTHOR_SELECT = {
  author: {
    select: {
      profile: { select: { fullName: true, department: true } },
    },
  },
};

/** Posts ranked by the TF-IDF model; falls back to plain text matching if the model finds nothing or fails. */
const searchPostsRanked = async (q: string): Promise<any[]> => {
  try {
    const ranked = await rankPostIds(q, 8);
    if (ranked.length > 0) {
      const rows = await prisma.post.findMany({
        where: { id: { in: ranked.map((r) => r.id) } },
        include: POST_AUTHOR_SELECT,
      });
      const byId = new Map(rows.map((row) => [row.id, row]));
      const ordered: any[] = [];
      for (const { id, score } of ranked) {
        const row = byId.get(id);
        if (row) ordered.push({ ...row, score });
      }
      if (ordered.length > 0) return ordered;
    }
  } catch (error) {
    console.error('[search] TF-IDF ranking failed, using plain text matching:', error);
  }
  return prisma.post.findMany({
    where: {
      OR: [
        { title: { contains: q } },
        { content: { contains: q } },
        { companyName: { contains: q } },
        { jobRole: { contains: q } },
      ],
    },
    take: 8,
    include: POST_AUTHOR_SELECT,
  });
};

export const universalSearch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const q = ((req.query.q as string) || '').trim();
    const category = ((req.query.category as string) || 'all').toLowerCase();

    if (!q || q.length < 2) {
      res.json({
        success: true,
        query: q,
        totalResults: 0,
        results: { companies: [], posts: [], students: [], jobs: [], questions: [] },
      });
      return;
    }

    const searchPromises: Record<string, Promise<any[]>> = {};

    // 1. Search Companies
    if (category === 'all' || category === 'companies') {
      searchPromises.companies = prisma.company.findMany({
        where: {
          OR: [
            { name: { contains: q } },
            { industry: { contains: q } },
            { description: { contains: q } },
            { requiredSkills: { contains: q } },
          ],
        },
        take: 8,
        select: {
          id: true,
          name: true,
          slug: true,
          industry: true,
          categories: true,
          logoUrl: true,
          isRecruitingAtBmsceConfirmed: true,
        },
      });
    }

    // 2. Search Posts (machine-learning ranking)
    if (category === 'all' || category === 'posts') {
      searchPromises.posts = searchPostsRanked(q);
    }

    // 3. Search Students / Alumni
    if (category === 'all' || category === 'students') {
      searchPromises.students = prisma.studentProfile.findMany({
        where: {
          OR: [
            { fullName: { contains: q } },
            { department: { contains: q } },
            { headline: { contains: q } },
            { skills: { contains: q } },
          ],
        },
        take: 8,
        select: {
          userId: true,
          fullName: true,
          department: true,
          currentSemester: true,
          graduationYear: true,
          headline: true,
          profilePhoto: true,
        },
      });
    }

    // 4. Search Jobs & Referrals
    if (category === 'all' || category === 'jobs') {
      searchPromises.jobs = prisma.jobPosting.findMany({
        where: {
          isActive: true,
          OR: [
            { title: { contains: q } },
            { companyName: { contains: q } },
            { jobRole: { contains: q } },
          ],
        },
        take: 8,
      });
    }

    // 5. Search Interview Questions
    if (category === 'all' || category === 'questions') {
      searchPromises.questions = prisma.interviewQuestion.findMany({
        where: {
          OR: [
            { questionTitle: { contains: q } },
            { companyName: { contains: q } },
            { topic: { contains: q } },
          ],
        },
        take: 8,
      });
    }

    const [companies, posts, students, jobs, questions] = await Promise.all([
      searchPromises.companies || Promise.resolve([]),
      searchPromises.posts || Promise.resolve([]),
      searchPromises.students || Promise.resolve([]),
      searchPromises.jobs || Promise.resolve([]),
      searchPromises.questions || Promise.resolve([]),
    ]);

    const totalResults = companies.length + posts.length + students.length + jobs.length + questions.length;

    res.json({
      success: true,
      query: q,
      totalResults,
      results: {
        companies,
        posts,
        students,
        jobs,
        questions,
      },
    });
  } catch (error) {
    next(error);
  }
};
