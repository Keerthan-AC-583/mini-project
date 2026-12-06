import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';

export const getResources = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { category, track, semester, search } = req.query;

    const whereClause: any = {};

    if (category && category !== 'ALL') {
      whereClause.category = category as string;
    }

    if (track && track !== 'ALL') {
      whereClause.track = track as string;
    }

    if (semester && semester !== 'ALL') {
      whereClause.semesterNumber = parseInt(semester as string, 10);
    }

    if (search) {
      const searchStr = String(search).toLowerCase();
      whereClause.OR = [
        { title: { contains: searchStr } },
        { description: { contains: searchStr } },
        { tags: { contains: searchStr } },
      ];
    }

    const resources = await prisma.learningResource.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });

    const formatted = resources.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      track: r.track,
      semesterNumber: r.semesterNumber,
      url: r.url,
      resourceType: r.resourceType,
      description: r.description,
      tags: JSON.parse(r.tags || '[]'),
      isOfficialCollegeResource: r.isOfficialCollegeResource,
      createdAt: r.createdAt,
    }));

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

export const getResourceById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const resource = await prisma.learningResource.findUnique({
      where: { id },
    });

    if (!resource) {
      res.status(404).json({ success: false, error: 'Learning resource not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        id: resource.id,
        title: resource.title,
        category: resource.category,
        track: resource.track,
        semesterNumber: resource.semesterNumber,
        url: resource.url,
        resourceType: resource.resourceType,
        description: resource.description,
        tags: JSON.parse(resource.tags || '[]'),
        isOfficialCollegeResource: resource.isOfficialCollegeResource,
        createdAt: resource.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
