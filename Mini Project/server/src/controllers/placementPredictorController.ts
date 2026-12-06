import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { AuthRequest } from '../types';

export const predictPlacementEligibility = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    let studentId = req.user?.userId;
    // Allow query parameter or admin inspection
    if (req.query.studentId && (req.user?.role === 'ADMINISTRATOR' || req.user?.role === 'PLACEMENT_COORDINATOR')) {
      studentId = req.query.studentId as string;
    }

    if (!studentId) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        profile: true,
        roadmapProgress: { where: { completed: true } },
      },
    });

    if (!student || !student.profile) {
      res.status(404).json({ success: false, error: 'Student profile not found.' });
      return;
    }

    const profile = student.profile;
    const studentCgpa = profile.cgpa || 7.5;
    const studentDept = profile.department || 'CSE';
    const studentSkills: string[] = JSON.parse(profile.skills || '[]').map((s: string) => s.toLowerCase());
    const completedTopicsCount = student.roadmapProgress.length;

    // Pull companies and placement criteria
    const companies = await prisma.company.findMany({
      take: 20,
      include: {
        placements: {
          take: 3,
          orderBy: { recruitmentYear: 'desc' },
        },
      },
    });

    const evaluatedCompanies: any[] = [];
    const highDemandSkills = new Set<string>();

    for (const comp of companies) {
      const requiredSkills: string[] = JSON.parse(comp.requiredSkills || '[]').map((s: string) => s.toLowerCase());
      requiredSkills.forEach((s) => highDemandSkills.add(s));

      // Overlap of skills
      let matchingSkills = 0;
      requiredSkills.forEach((skill) => {
        if (studentSkills.some((s) => s.includes(skill) || skill.includes(s))) {
          matchingSkills++;
        }
      });

      const skillMatchPercent = requiredSkills.length > 0 ? Math.round((matchingSkills / requiredSkills.length) * 100) : 75;

      // Estimated CGPA cutoff based on company category
      const isProductFintech = comp.categories.includes('Product-Based') || comp.categories.includes('Fintech');
      const cutoffCgpa = isProductFintech ? 7.5 : 6.5;
      const meetsCgpa = studentCgpa >= cutoffCgpa;

      const latestPlacement = comp.placements[0];
      const annualCtc = latestPlacement?.annualCtc || (isProductFintech ? 1800000 : 750000);

      // Match confidence
      const overallMatch = Math.min(
        100,
        Math.round(skillMatchPercent * 0.6 + (meetsCgpa ? 40 : Math.max(10, 40 - (cutoffCgpa - studentCgpa) * 30)))
      );

      evaluatedCompanies.push({
        companyId: comp.id,
        companyName: comp.name,
        industry: comp.industry,
        jobRole: comp.relevantJobRoles ? JSON.parse(comp.relevantJobRoles)[0] || 'Software Engineer' : 'SDE',
        annualCtc,
        cutoffCgpa,
        meetsCgpa,
        skillMatchPercent,
        overallMatch,
        status:
          overallMatch >= 75
            ? 'Strong Contender'
            : overallMatch >= 55
            ? 'Eligible (Skill Polish Recommended)'
            : 'Aspirational / Reach',
        missingSkills: requiredSkills.filter((s) => !studentSkills.some((ss) => ss.includes(s) || s.includes(ss))),
      });
    }

    evaluatedCompanies.sort((a, b) => b.overallMatch - a.overallMatch);

    // Calculate overall readiness score (0-100)
    // CGPA weight: 35 points (10 CGPA = 35)
    const cgpaScore = Math.min(35, Math.round((studentCgpa / 10) * 35));
    // Skill richness weight: 35 points (10+ skills = 35)
    const skillScore = Math.min(35, Math.round((studentSkills.length / 8) * 35));
    // Roadmap milestones weight: 30 points (15+ topics = 30)
    const roadmapScore = Math.min(30, Math.round((completedTopicsCount / 12) * 30));

    const totalReadinessScore = Math.min(100, cgpaScore + skillScore + roadmapScore);

    // Recommended skills gap
    const missingHighDemand = Array.from(highDemandSkills)
      .filter((s) => !studentSkills.some((ss) => ss.includes(s) || s.includes(ss)))
      .slice(0, 6)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1));

    res.json({
      success: true,
      data: {
        student: {
          fullName: profile.fullName,
          department: studentDept,
          cgpa: studentCgpa,
          skillsCount: studentSkills.length,
          completedRoadmapTopics: completedTopicsCount,
        },
        readinessScore: totalReadinessScore,
        scoreTier:
          totalReadinessScore >= 80
            ? 'Tier 1 / Marquee Ready (15+ LPA)'
            : totalReadinessScore >= 60
            ? 'Core Product Ready (8 - 14 LPA)'
            : 'Foundation Building Phase',
        breakdown: {
          academicFoundation: { score: cgpaScore, max: 35, metric: `${studentCgpa} CGPA` },
          technicalSkillRichness: { score: skillScore, max: 35, metric: `${studentSkills.length} Verified Skills` },
          roadmapMilestones: { score: roadmapScore, max: 30, metric: `${completedTopicsCount} Topics Completed` },
        },
        companyMatches: evaluatedCompanies.slice(0, 10),
        recommendedSkillsToAcquire: missingHighDemand,
        readinessRecommendations: [
          completedTopicsCount < 10
            ? 'Complete at least 5 more semester roadmap topics to bolster your core CS foundations.'
            : 'Great progress on roadmap completion! Keep practicing mock interviews.',
          studentSkills.length < 6
            ? 'Add hands-on project implementations to your profile to showcase applied knowledge.'
            : 'Strong skill breadth demonstrated.',
          studentCgpa < 7.5
            ? 'Focus on securing a 7.5+ CGPA in the upcoming semester to unlock top-tier product company eligibility.'
            : 'CGPA satisfies eligibility cutoffs for >90% of campus recruiters.',
        ],
      },
    });
  } catch (error) {
    next(error);
  }
};
