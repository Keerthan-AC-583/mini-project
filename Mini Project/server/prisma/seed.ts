import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function loadCsv(fileName: string): any[] {
  const primaryPath = path.resolve(__dirname, '..', 'data', 'csv', fileName);
  const fallbackPath = path.resolve(__dirname, '..', '..', 'campus_connect_dataset', 'csv', fileName);
  const targetPath = fs.existsSync(primaryPath) ? primaryPath : fallbackPath;

  if (!fs.existsSync(targetPath)) {
    console.warn(`[Seed Warning] CSV file not found: ${fileName}`);
    return [];
  }
  const rawContent = fs.readFileSync(targetPath, 'utf8');
  const normalized = rawContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return parse(normalized, { columns: true, skip_empty_lines: true, trim: true, bom: true, relax_column_count: true });
}

async function main() {
  console.log('=== SEEDING CAMPUS CONNECT WITH AUTHENTIC DATASET ===');

  // 1. Clean up existing data in correct FK order
  console.log('Cleaning existing records...');
  await prisma.message.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.report.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.savedPost.deleteMany();
  await prisma.like.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.connection.deleteMany();
  await prisma.studentRoadmapProgress.deleteMany();
  await prisma.placementRecord.deleteMany();
  await prisma.placementImport.deleteMany();
  await prisma.roadmapTopic.deleteMany();
  await prisma.roadmapSemester.deleteMany();
  await prisma.roadmap.deleteMany();
  await prisma.learningResource.deleteMany();
  await prisma.jobRole.deleteMany();
  await prisma.company.deleteMany();
  await prisma.realCompanyReference.deleteMany();
  await prisma.companyCategory.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.appSetting.deleteMany();
  await prisma.collegeConfig.deleteMany();

  // 2. College Config & Settings
  console.log('Seeding College Configuration & Settings...');
  await prisma.collegeConfig.create({
    data: {
      id: 'bmsce-config',
      collegeName: 'BMS College of Engineering (BMSCE), Bengaluru',
      collegeShortName: 'BMSCE',
      allowedEmailDomains: JSON.stringify(['bmsce.ac.in']),
      strictDomainCheck: true,
      allowDemoDataMode: true,
    },
  });

  const settingsRows = loadCsv('settings.csv');
  for (const s of settingsRows) {
    if (s.key && s.value) {
      await prisma.appSetting.create({
        data: {
          key: s.key,
          value: s.value,
          description: s.description || null,
        },
      });
    }
  }

  // 3. Departments
  console.log('Seeding Departments...');
  const deptRows = loadCsv('departments.csv');
  const deptCodeById: Record<string, string> = {};
  for (const d of deptRows) {
    deptCodeById[d.department_id] = d.code;
    await prisma.department.create({
      data: {
        id: d.department_id,
        code: d.code,
        name: d.name,
        description: d.level ? `${d.level} Programme` : 'Engineering Department',
        isActive: true,
      },
    });
  }
  console.log(`✔ ${deptRows.length} Departments seeded`);

  // 4. Company Categories
  console.log('Seeding Company Categories...');
  const categoryRows = loadCsv('company_categories.csv');
  const categoryNameById: Record<string, string> = {};
  for (let i = 0; i < categoryRows.length; i++) {
    const c = categoryRows[i];
    categoryNameById[c.category_id] = c.name;
    await prisma.companyCategory.create({
      data: {
        id: c.category_id,
        name: c.name,
        slug: slugify(c.name) + (i > 6 ? `-${c.category_id.toLowerCase()}` : ''),
        description: c.description || null,
        orderIndex: i + 1,
      },
    });
  }
  console.log(`✔ ${categoryRows.length} Company Categories seeded`);

  // 5. Job Roles
  console.log('Seeding Job Roles...');
  const jobRoleRows = loadCsv('job_roles.csv');
  const jobRoleNameById: Record<string, string> = {};
  for (let i = 0; i < jobRoleRows.length; i++) {
    const jr = jobRoleRows[i];
    jobRoleNameById[jr.role_id] = jr.role_name;
    const skills = jr.typical_skills ? jr.typical_skills.split('|') : [];
    await prisma.jobRole.create({
      data: {
        id: jr.role_id,
        title: jr.role_name,
        slug: slugify(jr.role_name) + (i > 15 ? `-${jr.role_id.toLowerCase()}` : ''),
        category: jr.role_group || 'Software Engineering',
        description: `${jr.role_name} (${jr.role_code}) in ${jr.role_group}`,
        requiredSkills: JSON.stringify(skills),
        averageExperienceLevel: jr.experience_level || 'Entry Level (Campus)',
      },
    });
  }
  console.log(`✔ ${jobRoleRows.length} Job Roles seeded`);

  // 6. Companies & Mappings
  console.log('Seeding Companies & Real Company References...');
  const companyCatMaps = loadCsv('company_category_map.csv');
  const companyRoleMaps = loadCsv('company_job_roles.csv');

  const companyCategoriesMap: Record<string, string[]> = {};
  for (const map of companyCatMaps) {
    if (!companyCategoriesMap[map.company_id]) companyCategoriesMap[map.company_id] = [];
    const catName = categoryNameById[map.category_id];
    if (catName && !companyCategoriesMap[map.company_id].includes(catName)) {
      companyCategoriesMap[map.company_id].push(catName);
    }
  }

  const companyRolesMap: Record<string, string[]> = {};
  for (const map of companyRoleMaps) {
    if (!companyRolesMap[map.company_id]) companyRolesMap[map.company_id] = [];
    const roleName = jobRoleNameById[map.role_id];
    if (roleName && !companyRolesMap[map.company_id].includes(roleName)) {
      companyRolesMap[map.company_id].push(roleName);
    }
  }

  const companyRows = loadCsv('companies.csv');
  const companyNameById: Record<string, string> = {};
  for (let i = 0; i < companyRows.length; i++) {
    const c = companyRows[i];
    companyNameById[c.company_id] = c.name;
    const categories = companyCategoriesMap[c.company_id] || [categoryNameById[c.primary_category_id] || 'Product-Based'];
    const roles = companyRolesMap[c.company_id] || ['Software Development Engineer'];
    const skills = c.required_skills ? c.required_skills.split('|') : [];
    const stages = c.interview_stages ? c.interview_stages.split('|') : [];
    const prep = c.preparation_notes ? [c.preparation_notes] : [];

    await prisma.company.create({
      data: {
        id: c.company_id,
        name: c.name,
        slug: slugify(c.name) + `-${c.company_id.toLowerCase()}`,
        categories: JSON.stringify(categories),
        industry: c.industry || 'Technology & Software',
        website: c.website || null,
        description: c.description || `Overview for ${c.name}`,
        headquarters: c.headquarters || 'Bengaluru, India',
        isRecruitingAtBmsceConfirmed: c.bmsce_recruitment_verified === 'True',
        relevantJobRoles: JSON.stringify(roles),
        requiredSkills: JSON.stringify(skills),
        interviewStages: JSON.stringify(stages),
        preparationResources: JSON.stringify(prep),
        offersInternship: c.offers_internships === 'True',
        offersFullTime: c.offers_full_time === 'True',
      },
    });
  }
  console.log(`✔ ${companyRows.length} Companies seeded`);

  // Real Company References
  const realCompRows = loadCsv('companies_real_reference.csv');
  for (const rc of realCompRows) {
    await prisma.realCompanyReference.create({
      data: {
        realCompanyId: rc.real_company_id,
        name: rc.name,
        primaryCategoryId: rc.primary_category_id || null,
        primaryCategoryName: rc.primary_category_name || null,
        industry: rc.industry || null,
        headquarters: rc.headquarters || null,
        website: rc.website || null,
        isRealEntity: rc.is_real_entity === 'True',
        bmsceRecruitmentVerified: rc.bmsce_recruitment_verified === 'True',
        dataSource: rc.data_source || null,
        notes: rc.notes || null,
      },
    });
  }
  console.log(`✔ ${realCompRows.length} Real Company References seeded`);

  // 7. Users & Student Profiles
  console.log('Seeding Users & Student Profiles...');
  const defaultPasswordHash = await bcrypt.hash('Password123!', 10);
  const userRows = loadCsv('users.csv');
  const profileRows = loadCsv('student_profiles.csv');

  const profileByUserId: Record<string, any> = {};
  for (const p of profileRows) {
    profileByUserId[p.user_id] = p;
  }

  for (const u of userRows) {
    let role = 'STUDENT';
    if (u.role === 'ADMIN') role = 'ADMINISTRATOR';
    else if (u.role === 'COORDINATOR') role = 'PLACEMENT_COORDINATOR';
    else if (u.role === 'ALUMNI') role = 'SENIOR_ALUMNI';
    else if (u.role === 'STUDENT') role = 'STUDENT';

    await prisma.user.create({
      data: {
        id: u.user_id,
        email: u.email,
        passwordHash: defaultPasswordHash,
        role,
        collegeId: u.college_id || null,
        isActive: u.is_active === 'True',
        isEmailVerified: u.email_verified === 'True',
      },
    });

    const p = profileByUserId[u.user_id];
    const dept = p ? (deptCodeById[p.department_id] || p.department_id || 'CSE') : 'CSE';
    const skills = p && p.skills ? p.skills.split('|') : ['C++', 'Python', 'Data Structures'];
    const interests = p && p.interests ? p.interests.split('|') : ['Software Engineering'];

    await prisma.studentProfile.create({
      data: {
        userId: u.user_id,
        fullName: u.full_name || 'BMSCE Student',
        department: dept,
        currentSemester: p && p.current_semester ? parseInt(p.current_semester) : 5,
        graduationYear: p && p.graduation_year ? parseInt(p.graduation_year) : 2026,
        headline: p && p.career_track ? `${p.career_track} Enthusiast @ BMSCE` : 'Engineering Student @ BMSCE',
        bio: p && p.bio ? p.bio : `Professional profile of ${u.full_name}`,
        skills: JSON.stringify(skills),
        areasOfInterest: JSON.stringify(interests),
        githubUrl: p && p.github_url ? p.github_url : null,
        linkedinUrl: p && p.linkedin_url ? p.linkedin_url : null,
        isPublicProfile: true,
        showCgpa: false,
        showPlacementDetails: true,
      },
    });
  }

  // Core BMSCE test & demo persona accounts
  const coreAccounts = [
    {
      email: 'admin@bmsce.ac.in',
      password: 'Admin@123',
      role: 'ADMINISTRATOR',
      fullName: 'BMSCE Admin Office',
      collegeId: '1BM20AD001',
      dept: 'CSE',
      sem: 8,
      grad: 2024,
      headline: 'Official Placement Administrator @ BMSCE',
    },
    {
      email: 'placement@bmsce.ac.in',
      password: 'Placement@123',
      role: 'PLACEMENT_COORDINATOR',
      fullName: 'Placement Cell Coordinator',
      collegeId: '1BM20PC001',
      dept: 'ISE',
      sem: 8,
      grad: 2024,
      headline: 'Placement & Training Officer @ BMSCE',
    },
    {
      email: 'priya.patel@bmsce.ac.in',
      password: 'Student@123',
      role: 'STUDENT',
      fullName: 'Priya Patel',
      collegeId: '1BM22CS101',
      dept: 'CSE',
      sem: 6,
      grad: 2026,
      headline: '3rd Year CSE @ BMSCE | Aspiring SDE',
    },
    {
      email: 'rahul.sharma@bmsce.ac.in',
      password: 'Senior@123',
      role: 'SENIOR_ALUMNI',
      fullName: 'Rahul Sharma',
      collegeId: '1BM20CS088',
      dept: 'CSE',
      sem: 8,
      grad: 2024,
      headline: 'Incoming SDE @ Microsoft | BMSCE Alumni 2024',
    },
  ];

  for (const acc of coreAccounts) {
    const hash = await bcrypt.hash(acc.password, 10);
    const u = await prisma.user.create({
      data: {
        email: acc.email,
        passwordHash: hash,
        role: acc.role,
        collegeId: acc.collegeId,
        isActive: true,
        isEmailVerified: true,
      },
    });

    await prisma.studentProfile.create({
      data: {
        userId: u.id,
        fullName: acc.fullName,
        department: acc.dept,
        currentSemester: acc.sem,
        graduationYear: acc.grad,
        headline: acc.headline,
        bio: `Profile for ${acc.fullName} at BMSCE.`,
        skills: JSON.stringify(['Java', 'C++', 'System Design', 'Algorithms']),
        areasOfInterest: JSON.stringify(['Software Engineering', 'Cloud']),
        isPublicProfile: true,
      },
    });
  }
  console.log(`✔ ${userRows.length + coreAccounts.length} Users and Profiles seeded`);

  // 8. Roadmaps, Semesters & Topics
  console.log('Seeding Roadmaps, Semesters & Topics...');
  const roadmapRows = loadCsv('roadmaps.csv');
  for (let i = 0; i < roadmapRows.length; i++) {
    const rm = roadmapRows[i];
    const trackSlug = i === 0 ? 'core-bmsce' : slugify(`${rm.track_name}-${rm.branch_variant || ''}-${rm.roadmap_id}`);
    await prisma.roadmap.create({
      data: {
        id: rm.roadmap_id,
        title: `${rm.track_name} (${rm.branch_variant || 'General'})`,
        trackSlug,
        description: rm.description || `${rm.track_name} preparation track for BMSCE`,
        isDefault: i === 0,
      },
    });
  }

  const semRows = loadCsv('roadmap_semesters.csv');
  for (const s of semRows) {
    const semNum = parseInt(s.semester) || 1;
    await prisma.roadmapSemester.create({
      data: {
        id: s.roadmap_semester_id,
        roadmapId: s.roadmap_id,
        semesterNumber: semNum,
        title: `Semester ${semNum}: ${s.goal ? s.goal.slice(0, 60) : 'Academic & Skill Goals'}`,
        description: s.goal || 'Semester roadmap guide',
        focusGoal: s.goal || 'Core foundational concepts',
        orderIndex: semNum,
      },
    });
  }

  const topicRows = loadCsv('roadmap_topics.csv');
  for (const t of topicRows) {
    await prisma.roadmapTopic.create({
      data: {
        id: t.topic_id,
        semesterId: t.roadmap_semester_id,
        category: t.category || 'PROGRAMMING',
        title: t.title,
        description: `Preparation topic for ${t.title}`,
        estimatedHours: parseInt(t.estimated_hours) || 20,
        prerequisites: JSON.stringify(t.prerequisite_topic_id ? [t.prerequisite_topic_id] : []),
        orderIndex: parseInt(t.sort_order) || 1,
      },
    });
  }
  console.log(`✔ ${roadmapRows.length} Roadmaps, ${semRows.length} Semesters, and ${topicRows.length} Topics seeded`);

  // Student progress
  const progressRows = loadCsv('student_roadmap_progress.csv');
  let progressCount = 0;
  for (const pr of progressRows) {
    try {
      await prisma.studentRoadmapProgress.create({
        data: {
          id: pr.progress_id,
          userId: pr.user_id,
          topicId: pr.topic_id,
          completed: pr.completed === 'True',
          completedAt: pr.completed_at ? new Date(pr.completed_at) : null,
        },
      });
      progressCount++;
    } catch {
      // Ignore if demo row references non-existent user or topic
    }
  }
  console.log(`✔ ${progressCount} Student Progress entries seeded`);

  // 9. Learning Resources
  console.log('Seeding Learning Resources...');
  const resRows = loadCsv('learning_resources.csv');
  for (const r of resRows) {
    const tags = r.skill_tags ? r.skill_tags.split('|') : [];
    await prisma.learningResource.create({
      data: {
        id: r.resource_id,
        title: r.title,
        category: tags[0] || 'Technical Skills',
        track: 'Software Engineering',
        url: r.url || 'https://bmsce.ac.in',
        resourceType: r.resource_type || 'ARTICLE',
        description: `${r.title} - ${r.difficulty || 'Beginner to Advanced'} learning resource`,
        tags: JSON.stringify(tags),
        isOfficialCollegeResource: false,
      },
    });
  }
  console.log(`✔ ${resRows.length} Learning Resources seeded`);

  // 10. Placement Records
  console.log('Seeding Placement Records...');
  const placementSkillsRows = loadCsv('placement_record_skills.csv');
  const skillsByRecordId: Record<string, string[]> = {};
  for (const ps of placementSkillsRows) {
    if (!skillsByRecordId[ps.record_id]) skillsByRecordId[ps.record_id] = [];
    skillsByRecordId[ps.record_id].push(ps.skill_name);
  }

  const placementRows = loadCsv('placement_records.csv');
  for (const pr of placementRows) {
    const hasCompany = companyNameById[pr.company_id];
    const compName = hasCompany || pr.company_name || pr.company_id || 'Tech Enterprise';
    const catName = categoryNameById[pr.category_id] || 'Product-Based';
    const roleName = jobRoleNameById[pr.role_id] || 'Software Engineer';
    const skills = skillsByRecordId[pr.record_id] || ['Problem Solving', 'Data Structures'];
    const depts = pr.eligible_departments ? pr.eligible_departments.split('|') : ['CSE', 'ISE'];
    const gradYears = pr.eligible_graduation_years ? pr.eligible_graduation_years.split('|').map((y: string) => parseInt(y)) : [2024, 2025, 2026];
    const selection = pr.selection_process ? pr.selection_process.split('|') : ['Online Test', 'Technical Round', 'HR'];

    const maxCtc = parseFloat(pr.compensation_max);
    const minCtc = parseFloat(pr.compensation_min);
    const annualCtc = !isNaN(maxCtc) ? maxCtc : (!isNaN(minCtc) ? minCtc : null);

    await prisma.placementRecord.create({
      data: {
        id: pr.record_id,
        companyId: hasCompany ? pr.company_id : null,
        companyName: compName,
        recruitmentYear: parseInt(pr.recruitment_year) || 2024,
        academicYear: pr.academic_year || '2023-2024',
        companyCategory: catName,
        jobRole: roleName,
        employmentType: pr.employment_type === 'INTERNSHIP_PLUS_FTE' ? 'Internship + PPO' : (pr.employment_type === 'INTERNSHIP' ? 'Internship' : 'Full-Time'),
        eligibleDepartments: JSON.stringify(depts),
        eligibleGraduationYears: JSON.stringify(gradYears),
        minimumEligibilityCriteria: pr.min_cgpa ? `Minimum CGPA: ${pr.min_cgpa}` : 'Eligible for all active students',
        requiredSkills: JSON.stringify(skills),
        selectionProcess: JSON.stringify(selection),
        numberSelected: null,
        isSalaryAvailable: annualCtc !== null,
        currency: pr.compensation_currency || 'INR',
        annualCtc,
        fixedCompensation: !isNaN(parseFloat(pr.fixed_compensation)) ? parseFloat(pr.fixed_compensation) : annualCtc,
        variableCompensation: !isNaN(parseFloat(pr.variable_compensation)) ? parseFloat(pr.variable_compensation) : null,
        compensationPeriod: pr.compensation_period || 'ANNUAL',
        compensationNotes: pr.compensation_notes || null,
        dataSource: 'Campus Connect DEMO Dataset (Synthetic Placement Records)',
        verificationStatus: pr.verification_status || 'DEMO',
        auditNotes: pr.data_quality_note || null,
      },
    });
  }
  console.log(`✔ ${placementRows.length} Placement Records seeded`);

  // 11. Feed Posts, Comments, Likes, Connections
  console.log('Seeding Community Feed, Connections & Moderation...');
  const postRows = loadCsv('posts.csv');
  for (const post of postRows) {
    try {
      const compName = companyNameById[post.company_id] || null;
      const roleName = jobRoleNameById[post.role_id] || null;

      let pType = post.post_type || 'GENERAL';
      if (!['PLACEMENT_EXPERIENCE', 'INTERNSHIP_EXPERIENCE', 'PROJECT_SHOWCASE', 'CODING_MILESTONE', 'ACADEMIC_NOTES', 'CAREER_ADVICE', 'GENERAL', 'CAMPUS_ANNOUNCEMENT'].includes(pType)) {
        pType = 'GENERAL';
      }

      const title = post.content ? post.content.slice(0, 40) + '...' : 'Student Experience Update';

      await prisma.post.create({
        data: {
          id: post.post_id,
          authorId: post.author_id,
          title,
          content: post.content || 'Discussion on career and engineering preparation.',
          postType: pType,
          companyName: compName,
          jobRole: roleName,
          recruitmentYear: post.recruitment_year ? parseInt(post.recruitment_year) : null,
          isVerifiedPlacementPost: false,
          mediaUrls: post.image_url ? JSON.stringify([post.image_url]) : '[]',
          likesCount: 0,
          commentsCount: 0,
        },
      });
    } catch {
      // Ignore if referenced author doesn't exist
    }
  }

  const commentRows = loadCsv('comments.csv');
  for (const cm of commentRows) {
    try {
      await prisma.comment.create({
        data: {
          id: cm.comment_id,
          postId: cm.post_id,
          authorId: cm.author_id,
          content: cm.content,
        },
      });
    } catch {
      // Ignore if foreign key missing
    }
  }

  const likeRows = loadCsv('likes.csv');
  for (const lk of likeRows) {
    try {
      await prisma.like.create({
        data: {
          postId: lk.post_id,
          userId: lk.user_id,
        },
      });
    } catch {
      // Ignore duplicates
    }
  }

  const connectionRows = loadCsv('connections.csv');
  for (const cn of connectionRows) {
    try {
      await prisma.connection.create({
        data: {
          id: cn.connection_id,
          requesterId: cn.requester_id,
          receiverId: cn.receiver_id,
          status: cn.status || 'ACCEPTED',
        },
      });
    } catch {
      // Ignore duplicates
    }
  }

  // Ensure accepted connection between Priya Patel and Rahul Sharma for messaging tests
  const priyaUser = await prisma.user.findUnique({ where: { email: 'priya.patel@bmsce.ac.in' } });
  const rahulUser = await prisma.user.findUnique({ where: { email: 'rahul.sharma@bmsce.ac.in' } });
  if (priyaUser && rahulUser) {
    try {
      await prisma.connection.create({
        data: {
          requesterId: priyaUser.id,
          receiverId: rahulUser.id,
          status: 'ACCEPTED',
        },
      });
    } catch {
      // Connection might already exist
    }
  }

  const savedPostRows = loadCsv('saved_posts.csv');
  for (const sp of savedPostRows) {
    try {
      await prisma.savedPost.create({
        data: {
          postId: sp.post_id,
          userId: sp.user_id,
        },
      });
    } catch {
      // Ignore duplicates
    }
  }

  const notifRows = loadCsv('notifications.csv');
  for (const n of notifRows) {
    try {
      await prisma.notification.create({
        data: {
          id: n.notification_id,
          userId: n.user_id,
          type: n.type || 'SYSTEM',
          message: n.message,
          isRead: n.is_read === 'True',
        },
      });
    } catch {
      // Ignore
    }
  }

  const reportRows = loadCsv('reports.csv');
  for (const rp of reportRows) {
    try {
      await prisma.report.create({
        data: {
          id: rp.report_id,
          reporterId: rp.reporter_id,
          reportedPostId: rp.post_id || null,
          reason: rp.reason || 'OTHER',
          details: rp.details || null,
          status: rp.status === 'UNDER_REVIEW' ? 'PENDING' : (rp.status || 'PENDING'),
        },
      });
    } catch {
      // Ignore
    }
  }

  const auditRows = loadCsv('audit_logs.csv');
  for (const al of auditRows) {
    try {
      await prisma.auditLog.create({
        data: {
          id: al.audit_id,
          userId: al.user_id || null,
          action: al.action || 'DATA_IMPORT',
          entityType: al.entity_type || 'PlacementRecord',
          entityId: al.entity_id || null,
          details: al.details || '',
        },
      });
    } catch {
      // Ignore
    }
  }

  // Update post counts
  console.log('Recalculating post like and comment counts...');
  const allPosts = await prisma.post.findMany({ select: { id: true } });
  for (const p of allPosts) {
    const likesCount = await prisma.like.count({ where: { postId: p.id } });
    const commentsCount = await prisma.comment.count({ where: { postId: p.id } });
    await prisma.post.update({
      where: { id: p.id },
      data: { likesCount, commentsCount },
    });
  }

  console.log('=== DATABASE SEEDING COMPLETED SUCCESSFULLY ===');
  console.log('Demo Login credentials:');
  console.log('  Admin:       ananya.rao@bmsce-demo.example / Password123!');
  console.log('  Student:     rohan.kumar@bmsce-demo.example / Password123!');
  console.log('  Coordinator: sneha.patil@bmsce-demo.example / Password123!');
  console.log('  Alumni:      vikram.deshmukh@bmsce-demo.example / Password123!');
}

main()
  .catch((e) => {
    console.error('Seed Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
