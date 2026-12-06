import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';

export const getCompanies = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { category, search, page = '1', limit = '12' } = req.query;

    const pageNum = parseInt(page as string, 10) || 1;
    const pageSize = parseInt(limit as string, 10) || 12;
    const skip = (pageNum - 1) * pageSize;

    const whereClause: any = {};

    if (category && category !== 'ALL') {
      whereClause.categories = { contains: category as string };
    }

    if (search) {
      const searchStr = String(search).toLowerCase();
      whereClause.OR = [
        { name: { contains: searchStr } },
        { industry: { contains: searchStr } },
        { description: { contains: searchStr } },
      ];
    }

    const [total, companies] = await Promise.all([
      prisma.company.count({ where: whereClause }),
      prisma.company.findMany({
        where: whereClause,
        orderBy: { name: 'asc' },
        skip,
        take: pageSize,
      }),
    ]);

    const formatted = companies.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      categories: JSON.parse(c.categories || '[]'),
      industry: c.industry,
      website: c.website,
      description: c.description,
      headquarters: c.headquarters,
      isRecruitingAtBmsceConfirmed: c.isRecruitingAtBmsceConfirmed,
      relevantJobRoles: JSON.parse(c.relevantJobRoles || '[]'),
      requiredSkills: JSON.parse(c.requiredSkills || '[]'),
      offersInternship: c.offersInternship,
      offersFullTime: c.offersFullTime,
    }));

    res.json({
      success: true,
      data: formatted,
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

export const getCompanyById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const company = await prisma.company.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        placements: {
          where: { verificationStatus: 'VERIFIED' },
          take: 10,
          orderBy: { recruitmentYear: 'desc' },
        },
      },
    });

    if (!company) {
      res.status(404).json({ success: false, error: 'Company not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        id: company.id,
        name: company.name,
        slug: company.slug,
        categories: JSON.parse(company.categories || '[]'),
        industry: company.industry,
        website: company.website,
        description: company.description,
        headquarters: company.headquarters,
        isRecruitingAtBmsceConfirmed: company.isRecruitingAtBmsceConfirmed,
        relevantJobRoles: JSON.parse(company.relevantJobRoles || '[]'),
        requiredSkills: JSON.parse(company.requiredSkills || '[]'),
        interviewStages: JSON.parse(company.interviewStages || '[]'),
        preparationResources: JSON.parse(company.preparationResources || '[]'),
        offersInternship: company.offersInternship,
        offersFullTime: company.offersFullTime,
        verifiedPlacementsCount: company.placements.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCompanyCategories = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const categories = await prisma.companyCategory.findMany({
      orderBy: { orderIndex: 'asc' },
    });
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

export const getJobRoles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { category } = req.query;
    const whereClause: any = {};
    if (category && category !== 'ALL') {
      whereClause.category = category as string;
    }

    const roles = await prisma.jobRole.findMany({
      where: whereClause,
      orderBy: { title: 'asc' },
    });

    const formatted = roles.map((r) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      category: r.category,
      description: r.description,
      requiredSkills: JSON.parse(r.requiredSkills || '[]'),
      learningSequence: JSON.parse(r.learningSequence || '[]'),
      dsaTopics: JSON.parse(r.dsaTopics || '[]'),
      coreCsTopics: JSON.parse(r.coreCsTopics || '[]'),
      systemDesignTopics: JSON.parse(r.systemDesignTopics || '[]'),
      projectSuggestions: JSON.parse(r.projectSuggestions || '[]'),
      interviewStages: JSON.parse(r.interviewStages || '[]'),
      averageExperienceLevel: r.averageExperienceLevel,
    }));

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

export const getJobRoleById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const role = await prisma.jobRole.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
    });

    if (!role) {
      res.status(404).json({ success: false, error: 'Job role not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        id: role.id,
        title: role.title,
        slug: role.slug,
        category: role.category,
        description: role.description,
        requiredSkills: JSON.parse(role.requiredSkills || '[]'),
        learningSequence: JSON.parse(role.learningSequence || '[]'),
        dsaTopics: JSON.parse(role.dsaTopics || '[]'),
        coreCsTopics: JSON.parse(role.coreCsTopics || '[]'),
        systemDesignTopics: JSON.parse(role.systemDesignTopics || '[]'),
        projectSuggestions: JSON.parse(role.projectSuggestions || '[]'),
        interviewStages: JSON.parse(role.interviewStages || '[]'),
        averageExperienceLevel: role.averageExperienceLevel,
      },
    });
  } catch (error) {
    next(error);
  }
};
