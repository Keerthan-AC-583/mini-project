import { Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { placementRecordSchema } from '../validations';
import { AuthRequest } from '../types';
import { parse } from 'csv-parse/sync';
import { dataFileSync } from '../services/dataFileSyncService';

export const getPlacements = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const {
      category,
      jobRole,
      recruitmentYear,
      department,
      employmentType,
      verificationStatus,
      includeDemo = 'true', // Default to true in dev so test records are visible, clearly flagged
      search,
      sortBy = 'recruitmentYear',
      sortOrder = 'desc',
      page = '1',
      limit = '15',
    } = req.query;

    const pageNum = parseInt(page as string, 10) || 1;
    const pageSize = parseInt(limit as string, 10) || 15;
    const skip = (pageNum - 1) * pageSize;

    const whereClause: any = {};

    // Verification status filtering
    if (verificationStatus && verificationStatus !== 'ALL') {
      whereClause.verificationStatus = verificationStatus as string;
    } else {
      if (includeDemo === 'false') {
        // Exclude DEMO data strictly
        whereClause.verificationStatus = 'VERIFIED';
      }
      // If includeDemo is true and no specific status requested, allow both VERIFIED, PENDING_VERIFICATION, and DEMO
    }

    if (category && category !== 'ALL') {
      whereClause.companyCategory = category as string;
    }

    if (jobRole && jobRole !== 'ALL') {
      whereClause.jobRole = jobRole as string;
    }

    if (recruitmentYear && recruitmentYear !== 'ALL') {
      whereClause.recruitmentYear = parseInt(recruitmentYear as string, 10);
    }

    if (employmentType && employmentType !== 'ALL') {
      whereClause.employmentType = employmentType as string;
    }

    if (department && department !== 'ALL') {
      whereClause.eligibleDepartments = { contains: department as string };
    }

    if (search) {
      const searchStr = String(search).toLowerCase();
      whereClause.OR = [
        { companyName: { contains: searchStr } },
        { jobRole: { contains: searchStr } },
        { companyCategory: { contains: searchStr } },
      ];
    }

    let orderByObj: any = { recruitmentYear: 'desc' };
    if (sortBy === 'companyName') {
      orderByObj = { companyName: sortOrder === 'asc' ? 'asc' : 'desc' };
    } else if (sortBy === 'annualCtc') {
      orderByObj = { annualCtc: sortOrder === 'asc' ? 'asc' : 'desc' };
    } else if (sortBy === 'recruitmentYear') {
      orderByObj = { recruitmentYear: sortOrder === 'asc' ? 'asc' : 'desc' };
    }

    const [total, records] = await Promise.all([
      prisma.placementRecord.count({ where: whereClause }),
      prisma.placementRecord.findMany({
        where: whereClause,
        orderBy: orderByObj,
        skip,
        take: pageSize,
        include: {
          verifiedBy: {
            select: { id: true, email: true, profile: { select: { fullName: true } } },
          },
        },
      }),
    ]);

    const formattedRecords = records.map((r) => ({
      id: r.id,
      companyId: r.companyId,
      companyName: r.companyName,
      recruitmentYear: r.recruitmentYear,
      academicYear: r.academicYear,
      companyCategory: r.companyCategory,
      jobRole: r.jobRole,
      employmentType: r.employmentType,
      eligibleDepartments: JSON.parse(r.eligibleDepartments || '[]'),
      eligibleGraduationYears: JSON.parse(r.eligibleGraduationYears || '[]'),
      minimumEligibilityCriteria: r.minimumEligibilityCriteria,
      requiredSkills: JSON.parse(r.requiredSkills || '[]'),
      selectionProcess: JSON.parse(r.selectionProcess || '[]'),
      numberSelected: r.numberSelected,
      isSalaryAvailable: r.isSalaryAvailable,
      currency: r.currency,
      annualCtc: r.annualCtc,
      fixedCompensation: r.fixedCompensation,
      variableCompensation: r.variableCompensation,
      compensationPeriod: r.compensationPeriod,
      compensationNotes: r.compensationNotes,
      internshipStipend: r.internshipStipend,
      dataSource: r.dataSource,
      verificationStatus: r.verificationStatus,
      isDemo: r.verificationStatus === 'DEMO', // Clear boolean indicator
      dateLastVerified: r.dateLastVerified,
      verifiedBy: r.verifiedBy?.profile?.fullName || r.verifiedBy?.email || null,
      createdAt: r.createdAt,
    }));

    res.json({
      success: true,
      data: formattedRecords,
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

export const getPlacementById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const record = await prisma.placementRecord.findUnique({
      where: { id },
      include: {
        company: true,
        verifiedBy: {
          select: { id: true, email: true, role: true, profile: { select: { fullName: true } } },
        },
      },
    });

    if (!record) {
      res.status(404).json({ success: false, error: 'Placement record not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        id: record.id,
        companyId: record.companyId,
        companyName: record.companyName,
        recruitmentYear: record.recruitmentYear,
        academicYear: record.academicYear,
        companyCategory: record.companyCategory,
        jobRole: record.jobRole,
        employmentType: record.employmentType,
        eligibleDepartments: JSON.parse(record.eligibleDepartments || '[]'),
        eligibleGraduationYears: JSON.parse(record.eligibleGraduationYears || '[]'),
        minimumEligibilityCriteria: record.minimumEligibilityCriteria,
        requiredSkills: JSON.parse(record.requiredSkills || '[]'),
        selectionProcess: JSON.parse(record.selectionProcess || '[]'),
        numberSelected: record.numberSelected,
        isSalaryAvailable: record.isSalaryAvailable,
        currency: record.currency,
        annualCtc: record.annualCtc,
        fixedCompensation: record.fixedCompensation,
        variableCompensation: record.variableCompensation,
        compensationPeriod: record.compensationPeriod,
        compensationNotes: record.compensationNotes,
        internshipStipend: record.internshipStipend,
        dataSource: record.dataSource,
        verificationStatus: record.verificationStatus,
        isDemo: record.verificationStatus === 'DEMO',
        dateLastVerified: record.dateLastVerified,
        verifiedBy: record.verifiedBy?.profile?.fullName || record.verifiedBy?.email || null,
        companyDetails: record.company
          ? {
              website: record.company.website,
              industry: record.company.industry,
              headquarters: record.company.headquarters,
              isRecruitingAtBmsceConfirmed: record.company.isRecruitingAtBmsceConfirmed,
            }
          : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Placement Analytics Endpoint
 * CRITICAL RULE: Never mix demo records into verified placement statistics.
 * If no verified records exist, returns verifiedStats = null with explicit disclaimer message.
 */
export const getPlacementAnalytics = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { includeDemoSample = 'true' } = req.query;

    // 1. Compute Verified Statistics (Strictly where verificationStatus === 'VERIFIED')
    const verifiedRecords = await prisma.placementRecord.findMany({
      where: { verificationStatus: 'VERIFIED' },
    });

    let verifiedStats: any = null;

    if (verifiedRecords.length > 0) {
      const companiesSet = new Set<string>();
      const categoryMap: Record<string, number> = {};
      const roleMap: Record<string, number> = {};
      const yearMap: Record<number, number> = {};
      let totalSelectedStudents = 0;
      let countWithSalary = 0;
      let totalSalary = 0;
      let highestPackage = 0;
      let lowestPackage = Infinity;
      let internshipCount = 0;
      let fullTimeCount = 0;

      for (const rec of verifiedRecords) {
        companiesSet.add(rec.companyName);
        categoryMap[rec.companyCategory] = (categoryMap[rec.companyCategory] || 0) + 1;
        roleMap[rec.jobRole] = (roleMap[rec.jobRole] || 0) + 1;
        yearMap[rec.recruitmentYear] = (yearMap[rec.recruitmentYear] || 0) + 1;

        if (rec.numberSelected) {
          totalSelectedStudents += rec.numberSelected;
        }

        if (rec.employmentType.includes('Internship')) {
          internshipCount++;
        }
        if (rec.employmentType.includes('Full-Time')) {
          fullTimeCount++;
        }

        if (rec.annualCtc && rec.annualCtc > 0) {
          countWithSalary++;
          totalSalary += rec.annualCtc;
          if (rec.annualCtc > highestPackage) highestPackage = rec.annualCtc;
          if (rec.annualCtc < lowestPackage) lowestPackage = rec.annualCtc;
        }
      }

      verifiedStats = {
        totalVerifiedRecords: verifiedRecords.length,
        companiesRepresented: companiesSet.size,
        totalSelectedStudents: totalSelectedStudents > 0 ? totalSelectedStudents : null,
        averageAnnualCtc: countWithSalary > 0 ? Math.round(totalSalary / countWithSalary) : null,
        highestAnnualCtc: highestPackage > 0 ? highestPackage : null,
        lowestAnnualCtc: lowestPackage !== Infinity ? lowestPackage : null,
        internshipCount,
        fullTimeCount,
        byCategory: Object.entries(categoryMap).map(([name, count]) => ({ name, count })),
        byJobRole: Object.entries(roleMap).map(([name, count]) => ({ name, count })),
        byYear: Object.entries(yearMap).map(([year, count]) => ({ year: parseInt(year, 10), count })),
      };
    }

    // 2. Compute Demo Dataset Analytics (Strictly tagged as synthetic sample)
    let demoStats: any = null;
    if (includeDemoSample === 'true') {
      const demoRecords = await prisma.placementRecord.findMany({
        where: { verificationStatus: 'DEMO' },
      });

      const companiesSet = new Set<string>();
      const categoryMap: Record<string, number> = {};
      const roleMap: Record<string, number> = {};
      const yearMap: Record<number, number> = {};
      let countWithSalary = 0;
      let totalSalary = 0;
      let highestPackage = 0;
      let lowestPackage = Infinity;
      let internshipCount = 0;
      let fullTimeCount = 0;

      for (const rec of demoRecords) {
        companiesSet.add(rec.companyName);
        categoryMap[rec.companyCategory] = (categoryMap[rec.companyCategory] || 0) + 1;
        roleMap[rec.jobRole] = (roleMap[rec.jobRole] || 0) + 1;
        yearMap[rec.recruitmentYear] = (yearMap[rec.recruitmentYear] || 0) + 1;

        if (rec.employmentType.includes('Internship')) internshipCount++;
        if (rec.employmentType.includes('Full-Time')) fullTimeCount++;

        if (rec.annualCtc && rec.annualCtc > 0) {
          countWithSalary++;
          totalSalary += rec.annualCtc;
          if (rec.annualCtc > highestPackage) highestPackage = rec.annualCtc;
          if (rec.annualCtc < lowestPackage) lowestPackage = rec.annualCtc;
        }
      }

      demoStats = {
        isDemoSample: true,
        disclaimer: 'SYNTHETIC SAMPLE DATA: Generated strictly for development and testing. Do not represent as official BMSCE placement outcomes.',
        totalDemoRecords: demoRecords.length,
        companiesRepresented: companiesSet.size,
        averageAnnualCtc: countWithSalary > 0 ? Math.round(totalSalary / countWithSalary) : null,
        highestAnnualCtc: highestPackage > 0 ? highestPackage : null,
        lowestAnnualCtc: lowestPackage !== Infinity ? lowestPackage : null,
        internshipCount,
        fullTimeCount,
        byCategory: Object.entries(categoryMap).map(([name, count]) => ({ name, count })),
        byJobRole: Object.entries(roleMap).map(([name, count]) => ({ name, count })),
        byYear: Object.entries(yearMap).map(([year, count]) => ({ year: parseInt(year, 10), count })),
      };
    }

    res.json({
      success: true,
      hasVerifiedData: verifiedStats !== null,
      emptyStateMessage:
        verifiedStats === null
          ? 'Verified placement data has not been added yet. The sample records shown in this section are for demonstration purposes only.'
          : null,
      verifiedStats,
      demoStats,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Import Placement Records (Admin & Placement Coordinator Only)
 * Supports CSV or JSON file data.
 * Checks required fields, detects duplicates, and marks records PENDING_VERIFICATION.
 */
export const importPlacements = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user || (req.user.role !== 'ADMINISTRATOR' && req.user.role !== 'PLACEMENT_COORDINATOR')) {
      res.status(403).json({ success: false, error: 'Unauthorized: Only Placement Coordinators and Admins can import records.' });
      return;
    }

    let recordsToProcess: any[] = [];
    let filename = 'manual_json_upload.json';
    let fileType = 'JSON';

    if (req.file) {
      filename = req.file.originalname;
      const fileExt = filename.split('.').pop()?.toLowerCase();
      fileType = fileExt === 'csv' ? 'CSV' : 'JSON';

      if (fileType === 'CSV') {
        const fileContent = req.file.buffer.toString('utf-8');
        try {
          const parsed = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
          });
          recordsToProcess = parsed;
        } catch (parseErr: any) {
          res.status(400).json({ success: false, error: `CSV Parsing error: ${parseErr.message}` });
          return;
        }
      } else {
        const fileContent = req.file.buffer.toString('utf-8');
        try {
          recordsToProcess = JSON.parse(fileContent);
        } catch (jsonErr: any) {
          res.status(400).json({ success: false, error: `Invalid JSON format: ${jsonErr.message}` });
          return;
        }
      }
    } else if (req.body.records && Array.isArray(req.body.records)) {
      recordsToProcess = req.body.records;
      filename = req.body.filename || 'direct_json_payload.json';
    } else {
      res.status(400).json({ success: false, error: 'No data file or records array provided for import.' });
      return;
    }

    const totalRows = recordsToProcess.length;
    let importedCount = 0;
    let duplicateCount = 0;
    let rejectedCount = 0;
    const errorsSummary: { row: number; error: string; data?: any }[] = [];
    const validRecordsToInsert: any[] = [];

    // Retrieve existing records to check for duplicates
    const existingRecords = await prisma.placementRecord.findMany({
      select: {
        companyName: true,
        jobRole: true,
        recruitmentYear: true,
        academicYear: true,
      },
    });

    const existingKeys = new Set(
      existingRecords.map(
        (r) => `${r.companyName.toLowerCase().trim()}|${r.jobRole.toLowerCase().trim()}|${r.recruitmentYear}|${r.academicYear.trim()}`
      )
    );

    for (let i = 0; i < totalRows; i++) {
      const raw = recordsToProcess[i];
      const rowNum = i + 1;

      // Basic required field validations
      if (!raw.companyName || !raw.jobRole || !raw.recruitmentYear) {
        rejectedCount++;
        errorsSummary.push({ row: rowNum, error: 'Missing mandatory fields: companyName, jobRole, or recruitmentYear' });
        continue;
      }

      const yearNum = parseInt(String(raw.recruitmentYear), 10);
      if (isNaN(yearNum)) {
        rejectedCount++;
        errorsSummary.push({ row: rowNum, error: `Invalid recruitmentYear value: ${raw.recruitmentYear}` });
        continue;
      }

      const acadYear = raw.academicYear ? String(raw.academicYear) : `${yearNum - 1}-${yearNum}`;
      const duplicateKey = `${String(raw.companyName).toLowerCase().trim()}|${String(raw.jobRole).toLowerCase().trim()}|${yearNum}|${acadYear.trim()}`;

      if (existingKeys.has(duplicateKey)) {
        duplicateCount++;
        errorsSummary.push({
          row: rowNum,
          error: `Duplicate record detected for ${raw.companyName} - ${raw.jobRole} (${yearNum})`,
        });
        continue;
      }

      // Add to unique keys to catch intra-batch duplicates
      existingKeys.add(duplicateKey);

      // Handle array or semicolon-separated strings
      const parseList = (val: any): string[] => {
        if (!val) return [];
        if (Array.isArray(val)) return val;
        if (typeof val === 'string') {
          return val.split(';').map((s) => s.trim()).filter(Boolean);
        }
        return [];
      };

      const parseNum = (val: any): number | null => {
        if (val === null || val === undefined || val === '') return null;
        const n = parseFloat(String(val).replace(/[^0-9.]/g, ''));
        return isNaN(n) ? null : n;
      };

      const annualCtc = parseNum(raw.annualCtc);
      const fixedComp = parseNum(raw.fixedCompensation);
      const varComp = parseNum(raw.variableCompensation);
      const stipend = parseNum(raw.internshipStipend);

      validRecordsToInsert.push({
        companyName: String(raw.companyName).trim(),
        companyCategory: raw.companyCategory ? String(raw.companyCategory).trim() : 'Product-Based',
        recruitmentYear: yearNum,
        academicYear: acadYear,
        jobRole: String(raw.jobRole).trim(),
        employmentType: raw.employmentType ? String(raw.employmentType).trim() : 'Full-Time',
        eligibleDepartments: JSON.stringify(parseList(raw.eligibleDepartments)),
        eligibleGraduationYears: JSON.stringify(parseList(raw.eligibleGraduationYears).map((y) => parseInt(y, 10)).filter((n) => !isNaN(n))),
        minimumEligibilityCriteria: raw.minimumEligibilityCriteria ? String(raw.minimumEligibilityCriteria) : null,
        requiredSkills: JSON.stringify(parseList(raw.requiredSkills)),
        selectionProcess: JSON.stringify(parseList(raw.selectionProcess)),
        numberSelected: parseNum(raw.numberSelected),
        isSalaryAvailable: annualCtc !== null || stipend !== null,
        currency: raw.currency ? String(raw.currency) : 'INR',
        annualCtc,
        fixedCompensation: fixedComp,
        variableCompensation: varComp,
        compensationPeriod: raw.compensationPeriod ? String(raw.compensationPeriod) : 'ANNUAL',
        compensationNotes: raw.compensationNotes ? String(raw.compensationNotes) : null,
        internshipStipend: stipend,
        dataSource: raw.dataSource ? String(raw.dataSource) : `Admin Import (${filename})`,
        verificationStatus: 'PENDING_VERIFICATION', // Real records NEVER automatically become VERIFIED on upload!
      });
    }

    // Execute database insert in transaction
    const importBatch = await prisma.$transaction(async (tx) => {
      const batch = await tx.placementImport.create({
        data: {
          filename,
          fileType,
          totalRows,
          importedCount: validRecordsToInsert.length,
          duplicateCount,
          rejectedCount,
          errorsSummary: JSON.stringify(errorsSummary),
          importedByUserId: req.user!.userId,
        },
      });

      for (const rec of validRecordsToInsert) {
        const created = await tx.placementRecord.create({
          data: {
            ...rec,
            importBatchId: batch.id,
          },
        });
        // Sync to dataset files
        dataFileSync.syncPlacementRecord({
          id: created.id,
          companyId: created.companyId,
          companyName: created.companyName,
          jobRole: created.jobRole,
          companyCategory: created.companyCategory,
          recruitmentYear: created.recruitmentYear,
          academicYear: created.academicYear,
          employmentType: created.employmentType,
          eligibleDepartments: created.eligibleDepartments,
          eligibleGraduationYears: created.eligibleGraduationYears,
          minimumEligibilityCriteria: created.minimumEligibilityCriteria,
          selectionProcess: created.selectionProcess,
          numberSelected: created.numberSelected,
          compensationType: created.compensationPeriod,
          annualCtc: created.annualCtc,
          fixedCompensation: created.fixedCompensation,
          variableCompensation: created.variableCompensation,
          internshipStipend: created.internshipStipend,
          compensationNotes: created.compensationNotes,
          dataSource: created.dataSource,
          verificationStatus: created.verificationStatus,
        });
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'DATA_IMPORT',
          entityType: 'PlacementImport',
          entityId: batch.id,
          details: JSON.stringify({
            filename,
            totalRows,
            importedCount: validRecordsToInsert.length,
            duplicateCount,
            rejectedCount,
          }),
        },
      });

      return batch;
    });

    res.status(201).json({
      success: true,
      message: `Data import processed: ${validRecordsToInsert.length} accepted for verification, ${duplicateCount} duplicates, ${rejectedCount} rejected.`,
      summary: {
        batchId: importBatch.id,
        filename,
        totalRows,
        importedCount: validRecordsToInsert.length,
        duplicateCount,
        rejectedCount,
        verificationStatus: 'PENDING_VERIFICATION',
        errorsSummary: errorsSummary.slice(0, 10), // first 10 for display
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Explicit Verification Action (Admin & Placement Coordinator Only)
 */
export const verifyPlacement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user || (req.user.role !== 'ADMINISTRATOR' && req.user.role !== 'PLACEMENT_COORDINATOR')) {
      res.status(403).json({ success: false, error: 'Unauthorized: Only Placement Coordinators and Admins can verify records.' });
      return;
    }

    const { id } = req.params;
    const { status, auditNotes } = req.body; // 'VERIFIED', 'REJECTED', or 'ARCHIVED'

    if (!['VERIFIED', 'REJECTED', 'ARCHIVED', 'PENDING_VERIFICATION'].includes(status)) {
      res.status(400).json({ success: false, error: 'Invalid verification status' });
      return;
    }

    const record = await prisma.placementRecord.findUnique({ where: { id } });
    if (!record) {
      res.status(404).json({ success: false, error: 'Placement record not found' });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const rec = await tx.placementRecord.update({
        where: { id },
        data: {
          verificationStatus: status,
          dateLastVerified: status === 'VERIFIED' ? new Date() : record.dateLastVerified,
          verifiedByUserId: req.user!.userId,
          auditNotes: auditNotes || record.auditNotes,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'VERIFICATION_CHANGE',
          entityType: 'PlacementRecord',
          entityId: id,
          details: JSON.stringify({
            previousStatus: record.verificationStatus,
            newStatus: status,
            auditNotes,
            companyName: record.companyName,
            jobRole: record.jobRole,
          }),
        },
      });

      return rec;
    });

    // Sync updated verification status to dataset
    dataFileSync.syncPlacementRecord({
      id: updated.id,
      companyId: updated.companyId,
      companyName: updated.companyName,
      jobRole: updated.jobRole,
      companyCategory: updated.companyCategory,
      recruitmentYear: updated.recruitmentYear,
      academicYear: updated.academicYear,
      employmentType: updated.employmentType,
      eligibleDepartments: updated.eligibleDepartments,
      eligibleGraduationYears: updated.eligibleGraduationYears,
      minimumEligibilityCriteria: updated.minimumEligibilityCriteria,
      minCgpa: updated.minCgpa,
      offerType: updated.offerType,
      location: updated.location,
      bondPeriodYears: updated.bondPeriodYears,
      selectionProcess: updated.selectionProcess,
      numberSelected: updated.numberSelected,
      compensationType: updated.compensationPeriod,
      annualCtc: updated.annualCtc,
      fixedCompensation: updated.fixedCompensation,
      variableCompensation: updated.variableCompensation,
      internshipStipend: updated.internshipStipend,
      compensationNotes: updated.compensationNotes,
      dataSource: updated.dataSource,
      verificationStatus: updated.verificationStatus,
    });

    res.json({
      success: true,
      message: `Record ${id} status successfully updated to ${status}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const createPlacement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const isAdminOrCoordinator = req.user.role === 'ADMINISTRATOR' || req.user.role === 'PLACEMENT_COORDINATOR';
    const validated = placementRecordSchema.parse(req.body);

    const initialStatus = isAdminOrCoordinator
      ? (validated.verificationStatus || 'PENDING_VERIFICATION')
      : 'PENDING_VERIFICATION';

    const record = await prisma.$transaction(async (tx) => {
      const rec = await tx.placementRecord.create({
        data: {
          companyName: validated.companyName,
          companyCategory: validated.companyCategory,
          recruitmentYear: validated.recruitmentYear,
          academicYear: validated.academicYear,
          jobRole: validated.jobRole,
          employmentType: validated.employmentType,
          eligibleDepartments: JSON.stringify(validated.eligibleDepartments),
          eligibleGraduationYears: JSON.stringify(validated.eligibleGraduationYears),
          minimumEligibilityCriteria: validated.minimumEligibilityCriteria || null,
          minCgpa: validated.minCgpa || null,
          location: validated.location || 'Bengaluru',
          bondPeriodYears: validated.bondPeriodYears !== undefined && validated.bondPeriodYears !== null ? validated.bondPeriodYears : 0,
          offerType: validated.offerType || 'On-Campus',
          requiredSkills: JSON.stringify(validated.requiredSkills),
          selectionProcess: JSON.stringify(validated.selectionProcess),
          numberSelected: validated.numberSelected || null,
          isSalaryAvailable: validated.isSalaryAvailable,
          currency: validated.currency,
          annualCtc: validated.annualCtc || null,
          fixedCompensation: validated.fixedCompensation || null,
          variableCompensation: validated.variableCompensation || null,
          compensationPeriod: validated.compensationPeriod,
          compensationNotes: validated.compensationNotes || null,
          internshipStipend: validated.internshipStipend || null,
          dataSource: validated.dataSource || (isAdminOrCoordinator ? 'Coordinator Record' : `Student Entry (${req.user!.fullName || req.user!.email})`),
          verificationStatus: initialStatus,
          dateLastVerified: initialStatus === 'VERIFIED' ? new Date() : null,
          verifiedByUserId: initialStatus === 'VERIFIED' ? req.user!.userId : null,
          auditNotes: validated.auditNotes || null,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'RECORD_CREATE',
          entityType: 'PlacementRecord',
          entityId: rec.id,
          details: JSON.stringify({ companyName: rec.companyName, jobRole: rec.jobRole, status: initialStatus }),
        },
      });

      return rec;
    });

    // Synchronize user-created placement record to dataset files
    dataFileSync.syncPlacementRecord({
      id: record.id,
      companyId: record.companyId,
      companyName: record.companyName,
      jobRole: record.jobRole,
      companyCategory: record.companyCategory,
      recruitmentYear: record.recruitmentYear,
      academicYear: record.academicYear,
      employmentType: record.employmentType,
      eligibleDepartments: record.eligibleDepartments,
      eligibleGraduationYears: record.eligibleGraduationYears,
      minimumEligibilityCriteria: record.minimumEligibilityCriteria,
      minCgpa: record.minCgpa,
      offerType: record.offerType,
      location: record.location,
      bondPeriodYears: record.bondPeriodYears,
      selectionProcess: record.selectionProcess,
      numberSelected: record.numberSelected,
      compensationType: record.compensationPeriod,
      annualCtc: record.annualCtc,
      fixedCompensation: record.fixedCompensation,
      variableCompensation: record.variableCompensation,
      internshipStipend: record.internshipStipend,
      compensationNotes: record.compensationNotes,
      dataSource: record.dataSource,
      verificationStatus: record.verificationStatus,
      skills: validated.requiredSkills,
    });

    res.status(201).json({ success: true, message: 'Placement record created', data: record });
  } catch (error) {
    next(error);
  }
};

export const updatePlacement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user || (req.user.role !== 'ADMINISTRATOR' && req.user.role !== 'PLACEMENT_COORDINATOR')) {
      res.status(403).json({ success: false, error: 'Unauthorized: Placement Coordinator or Admin required' });
      return;
    }

    const { id } = req.params;
    const body = req.body;

    const existing = await prisma.placementRecord.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Placement record not found' });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const rec = await tx.placementRecord.update({
        where: { id },
        data: {
          companyName: body.companyName !== undefined ? body.companyName : undefined,
          companyCategory: body.companyCategory !== undefined ? body.companyCategory : undefined,
          jobRole: body.jobRole !== undefined ? body.jobRole : undefined,
          recruitmentYear: body.recruitmentYear !== undefined ? parseInt(body.recruitmentYear, 10) : undefined,
          academicYear: body.academicYear !== undefined ? body.academicYear : undefined,
          employmentType: body.employmentType !== undefined ? body.employmentType : undefined,
          minimumEligibilityCriteria: body.minimumEligibilityCriteria !== undefined ? body.minimumEligibilityCriteria : undefined,
          annualCtc: body.annualCtc !== undefined ? parseFloat(body.annualCtc) : undefined,
          fixedCompensation: body.fixedCompensation !== undefined ? parseFloat(body.fixedCompensation) : undefined,
          variableCompensation: body.variableCompensation !== undefined ? parseFloat(body.variableCompensation) : undefined,
          internshipStipend: body.internshipStipend !== undefined ? parseFloat(body.internshipStipend) : undefined,
          compensationNotes: body.compensationNotes !== undefined ? body.compensationNotes : undefined,
          verificationStatus: body.verificationStatus !== undefined ? body.verificationStatus : undefined,
          auditNotes: body.auditNotes !== undefined ? body.auditNotes : undefined,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'RECORD_EDIT',
          entityType: 'PlacementRecord',
          entityId: id,
          details: JSON.stringify({ changes: body }),
        },
      });

      return rec;
    });

    // Sync updated placement record to dataset
    dataFileSync.syncPlacementRecord({
      id: updated.id,
      companyId: updated.companyId,
      companyName: updated.companyName,
      jobRole: updated.jobRole,
      companyCategory: updated.companyCategory,
      recruitmentYear: updated.recruitmentYear,
      academicYear: updated.academicYear,
      employmentType: updated.employmentType,
      eligibleDepartments: updated.eligibleDepartments,
      eligibleGraduationYears: updated.eligibleGraduationYears,
      minimumEligibilityCriteria: updated.minimumEligibilityCriteria,
      minCgpa: updated.minCgpa,
      offerType: updated.offerType,
      location: updated.location,
      bondPeriodYears: updated.bondPeriodYears,
      selectionProcess: updated.selectionProcess,
      numberSelected: updated.numberSelected,
      compensationType: updated.compensationPeriod,
      annualCtc: updated.annualCtc,
      fixedCompensation: updated.fixedCompensation,
      variableCompensation: updated.variableCompensation,
      internshipStipend: updated.internshipStipend,
      compensationNotes: updated.compensationNotes,
      dataSource: updated.dataSource,
      verificationStatus: updated.verificationStatus,
    });

    res.json({ success: true, message: 'Placement record updated', data: updated });
  } catch (error) {
    next(error);
  }
};
