import fs from 'fs';
import path from 'path';

// Reliable resolution of target directories for dataset files
function getTargetCsvDirs(): string[] {
  const candidates = [
    path.resolve(__dirname, '..', '..', '..'), // from server/src/services
    path.resolve(__dirname, '..', '..'),      // from server/dist/services
    process.cwd(),                            // root
    path.resolve(process.cwd(), '..'),        // if started from server/
  ];

  let rootDir = candidates[0];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'campus_connect_dataset')) && fs.existsSync(path.join(c, 'server'))) {
      rootDir = c;
      break;
    }
  }

  const serverCsv = path.join(rootDir, 'server', 'data', 'csv');
  const rootCsv = path.join(rootDir, 'campus_connect_dataset', 'csv');
  return [serverCsv, rootCsv];
}

function getTargetMongoDirs(): string[] {
  const candidates = [
    path.resolve(__dirname, '..', '..', '..'),
    path.resolve(__dirname, '..', '..'),
    process.cwd(),
    path.resolve(process.cwd(), '..'),
  ];

  let rootDir = candidates[0];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'campus_connect_dataset')) && fs.existsSync(path.join(c, 'server'))) {
      rootDir = c;
      break;
    }
  }

  const serverMongo = path.join(rootDir, 'server', 'data', 'mongodb', 'collections');
  const rootMongo = path.join(rootDir, 'campus_connect_dataset', 'mongodb', 'collections');
  return [serverMongo, rootMongo];
}

function formatCsvField(val: any): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

interface PendingWrite {
  type: 'csv' | 'json';
  filename: string;
  payload: any;
  targetDir: string;
  attempts: number;
}

const pendingQueue: PendingWrite[] = [];
let queueTimer: NodeJS.Timeout | null = null;

function processQueue() {
  if (pendingQueue.length === 0) {
    if (queueTimer) {
      clearInterval(queueTimer);
      queueTimer = null;
    }
    return;
  }

  const remaining: PendingWrite[] = [];
  for (const item of pendingQueue) {
    try {
      if (item.type === 'csv') {
        writeCsvRowDirect(item.targetDir, item.filename, item.payload);
      } else {
        writeJsonDocDirect(item.targetDir, item.filename, item.payload);
      }
      console.log(`[DataFileSync] Successfully recovered and wrote queued item to ${item.filename} in ${item.targetDir}`);
    } catch (err: any) {
      item.attempts++;
      if (item.attempts < 40) {
        remaining.push(item);
      } else {
        console.error(`[DataFileSync] Exceeded retry attempts for ${item.filename} in ${item.targetDir}:`, err.message);
      }
    }
  }

  pendingQueue.length = 0;
  pendingQueue.push(...remaining);

  if (pendingQueue.length === 0 && queueTimer) {
    clearInterval(queueTimer);
    queueTimer = null;
  }
}

function scheduleQueue() {
  if (!queueTimer) {
    queueTimer = setInterval(processQueue, 1500);
  }
}

const standardCsvHeaders: Record<string, string> = {
  'placement_records.csv': 'record_id,company_id,company_name,role,category,recruitment_year,academic_year,employment_type,eligible_departments,min_cgpa,offer_type,location,bond_period_years,annual_ctc,fixed_compensation,variable_compensation,internship_stipend,selection_process,verification_status\r\n',
  'jobs.csv': 'job_id,title,company_name,job_role,batch_eligible,employment_type,location,ctc_or_stipend,description,requirements,posted_by_id,applicants_count,is_active,created_at,updated_at\r\n',
  'job_applications.csv': 'application_id,job_id,applicant_id,resume_url,referral_note,cgpa,status,created_at,updated_at\r\n',
  'interview_questions.csv': 'question_id,company_name,job_role,round_name,topic,difficulty,question_title,question_details,suggested_approach,peer_author,is_verified,upvotes,created_at\r\n',
  'mentorship_requests.csv': 'request_id,mentee_id,mentor_id,session_type,target_company,target_role,preferred_date,status,meeting_link,feedback_notes,rating,created_at,updated_at\r\n',
  'users.csv': 'user_id,email,password_hash,role,full_name,college_id,email_verified,is_active,is_demo,created_at,updated_at\r\n',
  'student_profiles.csv': 'profile_id,user_id,department,current_semester,graduation_year,headline,bio,skills,interests,github_url,linkedin_url,portfolio_url,twitter_url,open_to_work,open_to_mentor,is_hiring,privacy_mode,created_at,updated_at\r\n',
  'profile_projects.csv': 'project_id,profile_id,title,description,tech_stack,github_url,demo_url,start_date,end_date,is_ongoing,created_at\r\n',
  'profile_experience.csv': 'exp_id,profile_id,type,title,company_name,location,start_date,end_date,is_current,description,skills,created_at\r\n',
  'profile_certifications.csv': 'cert_id,profile_id,name,issuing_org,issue_date,expiry_date,credential_id,credential_url,created_at\r\n',
  'profile_achievements.csv': 'ach_id,profile_id,title,issuer,date,description,url,created_at\r\n',
  'profile_publications.csv': 'pub_id,profile_id,title,publisher,publication_date,url,doi,authors,created_at\r\n',
  'skill_endorsements.csv': 'endorsement_id,profile_id,endorser_id,endorser_role,skill,created_at\r\n',
  'posts.csv': 'post_id,author_id,post_type,content,image_url,company_id,role_id,recruitment_year,verification_label,is_demo,created_at,updated_at\r\n',
  'comments.csv': 'comment_id,post_id,author_id,content,created_at\r\n',
  'likes.csv': 'post_id,user_id,created_at\r\n',
  'saved_posts.csv': 'post_id,user_id,saved_at\r\n',
  'connections.csv': 'connection_id,requester_id,receiver_id,status,created_at\r\n',
  'student_roadmap_progress.csv': 'progress_id,user_id,topic_id,completed,completed_at,updated_at\r\n',
  'reports.csv': 'report_id,reporter_id,post_id,reason,details,status,created_at\r\n',
  'audit_logs.csv': 'audit_id,user_id,action,entity_type,entity_id,details,created_at\r\n',
  'placement_record_skills.csv': 'record_id,skill_name\r\n',
};

function writeCsvRowDirect(dir: string, filename: string, row: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const filePath = path.join(dir, filename);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    const firstCol = row.split(',')[0].replace(/^"/, '').replace(/"$/, '').trim();
    if (firstCol) {
      const lines = content.split(/\r?\n/);
      let foundIndex = -1;
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) continue;
        const lineFirstCol = line.split(',')[0].replace(/^"/, '').replace(/"$/, '').trim();
        if (lineFirstCol === firstCol) {
          foundIndex = i;
          break;
        }
      }

      if (foundIndex !== -1) {
        // Update existing row in place
        lines[foundIndex] = row.replace(/(\r\n|\n|\r)$/, '');
        fs.writeFileSync(filePath, lines.filter((l, idx) => idx === 0 || l.length > 0).join('\r\n') + '\r\n', 'utf8');
        return;
      }
    }
    const needsNewline = !content.endsWith('\n') && !content.endsWith('\r');
    fs.appendFileSync(filePath, (needsNewline ? '\r\n' : '') + row, 'utf8');
  } else {
    const header = standardCsvHeaders[filename] || '';
    fs.writeFileSync(filePath, header + row, 'utf8');
  }
}

function writeJsonDocDirect(dir: string, collectionName: string, doc: any) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const filePath = path.join(dir, `${collectionName}.json`);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8').trim();
    let items: any[] = [];
    try {
      items = JSON.parse(content);
      if (!Array.isArray(items)) items = [items];
    } catch {
      items = [];
    }
    
    // Check for existing key (id, user_id, post_id, connection_id, record_id, job_id, application_id, question_id, request_id)
    const docKey = doc.id || doc.user_id || doc.post_id || doc.connection_id || doc.record_id || doc.job_id || doc.application_id || doc.question_id || doc.request_id;
    if (docKey) {
      const idx = items.findIndex((item: any) => 
        (item.id || item.user_id || item.post_id || item.connection_id || item.record_id || item.job_id || item.application_id || item.question_id || item.request_id) === docKey
      );
      if (idx !== -1) {
        items[idx] = { ...items[idx], ...doc };
        fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf8');
        return;
      }
    }
    
    items.push(doc);
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf8');
  } else {
    fs.writeFileSync(filePath, JSON.stringify([doc], null, 2), 'utf8');
  }
}

function appendToCsv(filename: string, fields: any[]) {
  const row = fields.map(formatCsvField).join(',') + '\r\n';
  const targetDirs = getTargetCsvDirs();

  for (const dir of targetDirs) {
    try {
      writeCsvRowDirect(dir, filename, row);
    } catch (err: any) {
      if (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'UNKNOWN') {
        console.warn(`[DataFileSync] File ${filename} in ${dir} is locked or unavailable (${err.code}). Queued for auto-retry...`);
        pendingQueue.push({
          type: 'csv',
          filename,
          payload: row,
          targetDir: dir,
          attempts: 0,
        });
        scheduleQueue();
      } else {
        console.error(`[DataFileSync] Error appending to CSV ${filename} in ${dir}:`, err);
      }
    }
  }
}

function appendToJsonCollection(collectionName: string, doc: any) {
  const targetDirs = getTargetMongoDirs();

  for (const dir of targetDirs) {
    try {
      writeJsonDocDirect(dir, collectionName, doc);
    } catch (err: any) {
      if (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'UNKNOWN') {
        console.warn(`[DataFileSync] JSON collection ${collectionName} in ${dir} is locked or unavailable (${err.code}). Queued for auto-retry...`);
        pendingQueue.push({
          type: 'json',
          filename: collectionName,
          payload: doc,
          targetDir: dir,
          attempts: 0,
        });
        scheduleQueue();
      } else {
        console.error(`[DataFileSync] Error updating JSON collection ${collectionName} in ${dir}:`, err);
      }
    }
  }
}

export const dataFileSync = {
  syncNewUser(user: { id: string; email: string; passwordHash: string; role: string; fullName: string; collegeId?: string | null }) {
    // users.csv: user_id,email,password_hash,role,full_name,college_id,email_verified,is_active,is_demo,created_at,updated_at
    const now = new Date().toISOString();
    appendToCsv('users.csv', [
      user.id,
      user.email,
      user.passwordHash,
      user.role,
      user.fullName,
      user.collegeId || '',
      'True',
      'True',
      'False',
      now,
      now
    ]);

    appendToJsonCollection('users', {
      user_id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.fullName,
      college_id: user.collegeId,
      is_active: true,
      created_at: now
    });
  },

  syncNewStudentProfile(profile: {
    id: string;
    userId: string;
    department: string;
    currentSemester?: number | null;
    graduationYear?: number | null;
    headline?: string | null;
    bio?: string | null;
    skills?: string[] | string;
    areasOfInterest?: string[] | string;
    githubUrl?: string | null;
    linkedinUrl?: string | null;
    portfolioUrl?: string | null;
    twitterUrl?: string | null;
    openToWork?: boolean;
    openToMentor?: boolean;
    isHiring?: boolean;
    privacyMode?: string;
  }) {
    // student_profiles.csv: profile_id,user_id,department,current_semester,graduation_year,headline,bio,skills,interests,github_url,linkedin_url,portfolio_url,twitter_url,open_to_work,open_to_mentor,is_hiring,privacy_mode,created_at,updated_at
    const skillsStr = Array.isArray(profile.skills) ? profile.skills.join('|') : (typeof profile.skills === 'string' ? profile.skills : '');
    const interestsStr = Array.isArray(profile.areasOfInterest) ? profile.areasOfInterest.join('|') : (typeof profile.areasOfInterest === 'string' ? profile.areasOfInterest : '');
    const now = new Date().toISOString();

    appendToCsv('student_profiles.csv', [
      profile.id,
      profile.userId,
      profile.department,
      profile.currentSemester || '',
      profile.graduationYear || '',
      profile.headline || '',
      profile.bio || '',
      skillsStr,
      interestsStr,
      profile.githubUrl || '',
      profile.linkedinUrl || '',
      profile.portfolioUrl || '',
      profile.twitterUrl || '',
      profile.openToWork ? 'True' : 'False',
      profile.openToMentor ? 'True' : 'False',
      profile.isHiring ? 'True' : 'False',
      profile.privacyMode || 'COLLEGE_ONLY',
      now,
      now,
    ]);

    // Also write to JSON collection
    appendToJsonCollection('student_profiles', {
      profile_id: profile.id,
      user_id: profile.userId,
      department: profile.department,
      current_semester: profile.currentSemester,
      graduation_year: profile.graduationYear,
      headline: profile.headline || '',
      bio: profile.bio || '',
      skills: Array.isArray(profile.skills) ? profile.skills : [],
      areas_of_interest: Array.isArray(profile.areasOfInterest) ? profile.areasOfInterest : [],
      github_url: profile.githubUrl || '',
      linkedin_url: profile.linkedinUrl || '',
      portfolio_url: profile.portfolioUrl || '',
      twitter_url: profile.twitterUrl || '',
      open_to_work: profile.openToWork || false,
      open_to_mentor: profile.openToMentor || false,
      is_hiring: profile.isHiring || false,
      privacy_mode: profile.privacyMode || 'COLLEGE_ONLY',
      updated_at: now,
    });
  },

  // ── Profile Projects ──────────────────────────────────────────────────────
  syncProfileProject(project: {
    id: string;
    profileId: string;
    title: string;
    description: string;
    techStack?: string[] | string;
    githubUrl?: string | null;
    demoUrl?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    isOngoing?: boolean;
  }) {
    const now = new Date().toISOString();
    const tech = Array.isArray(project.techStack) ? project.techStack.join('|') : (project.techStack || '');
    appendToCsv('profile_projects.csv', [
      project.id, project.profileId, project.title, project.description,
      tech, project.githubUrl || '', project.demoUrl || '',
      project.startDate || '', project.endDate || '',
      project.isOngoing ? 'True' : 'False', now,
    ]);
    appendToJsonCollection('profile_projects', {
      project_id: project.id,
      profile_id: project.profileId,
      title: project.title,
      description: project.description,
      tech_stack: Array.isArray(project.techStack) ? project.techStack : [],
      github_url: project.githubUrl || '',
      demo_url: project.demoUrl || '',
      start_date: project.startDate || '',
      end_date: project.endDate || '',
      is_ongoing: project.isOngoing || false,
      created_at: now,
    });
  },

  // ── Profile Experience ────────────────────────────────────────────────────
  syncProfileExperience(exp: {
    id: string;
    profileId: string;
    type: string;
    title: string;
    companyName: string;
    location?: string | null;
    startDate: string;
    endDate?: string | null;
    isCurrent?: boolean;
    description?: string | null;
    skills?: string[] | string;
  }) {
    const now = new Date().toISOString();
    const skillsStr = Array.isArray(exp.skills) ? exp.skills.join('|') : (exp.skills || '');
    appendToCsv('profile_experience.csv', [
      exp.id, exp.profileId, exp.type, exp.title, exp.companyName,
      exp.location || '', exp.startDate, exp.endDate || '',
      exp.isCurrent ? 'True' : 'False', exp.description || '', skillsStr, now,
    ]);
    appendToJsonCollection('profile_experience', {
      exp_id: exp.id,
      profile_id: exp.profileId,
      type: exp.type,
      title: exp.title,
      company_name: exp.companyName,
      location: exp.location || '',
      start_date: exp.startDate,
      end_date: exp.endDate || '',
      is_current: exp.isCurrent || false,
      description: exp.description || '',
      skills: Array.isArray(exp.skills) ? exp.skills : [],
      created_at: now,
    });
  },

  // ── Profile Certifications ────────────────────────────────────────────────
  syncProfileCertification(cert: {
    id: string;
    profileId: string;
    name: string;
    issuingOrg: string;
    issueDate?: string | null;
    expiryDate?: string | null;
    credentialId?: string | null;
    credentialUrl?: string | null;
  }) {
    const now = new Date().toISOString();
    appendToCsv('profile_certifications.csv', [
      cert.id, cert.profileId, cert.name, cert.issuingOrg,
      cert.issueDate || '', cert.expiryDate || '',
      cert.credentialId || '', cert.credentialUrl || '', now,
    ]);
    appendToJsonCollection('profile_certifications', {
      cert_id: cert.id,
      profile_id: cert.profileId,
      name: cert.name,
      issuing_org: cert.issuingOrg,
      issue_date: cert.issueDate || '',
      expiry_date: cert.expiryDate || '',
      credential_id: cert.credentialId || '',
      credential_url: cert.credentialUrl || '',
      created_at: now,
    });
  },

  // ── Profile Achievements ──────────────────────────────────────────────────
  syncProfileAchievement(ach: {
    id: string;
    profileId: string;
    title: string;
    issuer?: string | null;
    date?: string | null;
    description?: string | null;
    url?: string | null;
  }) {
    const now = new Date().toISOString();
    appendToCsv('profile_achievements.csv', [
      ach.id, ach.profileId, ach.title, ach.issuer || '',
      ach.date || '', ach.description || '', ach.url || '', now,
    ]);
    appendToJsonCollection('profile_achievements', {
      ach_id: ach.id,
      profile_id: ach.profileId,
      title: ach.title,
      issuer: ach.issuer || '',
      date: ach.date || '',
      description: ach.description || '',
      url: ach.url || '',
      created_at: now,
    });
  },

  // ── Profile Publications ──────────────────────────────────────────────────
  syncProfilePublication(pub: {
    id: string;
    profileId: string;
    title: string;
    publisher?: string | null;
    publicationDate?: string | null;
    url?: string | null;
    doi?: string | null;
    description?: string | null;
    authors?: string | null;
  }) {
    const now = new Date().toISOString();
    appendToCsv('profile_publications.csv', [
      pub.id, pub.profileId, pub.title, pub.publisher || '',
      pub.publicationDate || '', pub.url || '', pub.doi || '',
      pub.authors || '', now,
    ]);
    appendToJsonCollection('profile_publications', {
      pub_id: pub.id,
      profile_id: pub.profileId,
      title: pub.title,
      publisher: pub.publisher || '',
      publication_date: pub.publicationDate || '',
      url: pub.url || '',
      doi: pub.doi || '',
      authors: pub.authors || '',
      created_at: now,
    });
  },

  // ── Skill Endorsements ────────────────────────────────────────────────────
  syncSkillEndorsement(endorsement: {
    id: string;
    profileId: string;
    endorserId: string;
    endorserRole: string;
    skill: string;
  }) {
    const now = new Date().toISOString();
    appendToCsv('skill_endorsements.csv', [
      endorsement.id, endorsement.profileId, endorsement.endorserId,
      endorsement.endorserRole, endorsement.skill, now,
    ]);
    appendToJsonCollection('skill_endorsements', {
      endorsement_id: endorsement.id,
      profile_id: endorsement.profileId,
      endorser_id: endorsement.endorserId,
      endorser_role: endorsement.endorserRole,
      skill: endorsement.skill,
      created_at: now,
    });
  },

  syncNewPost(post: {
    id: string;
    authorId: string;
    postType: string;
    title: string;
    content: string;
    companyName?: string | null;
    jobRole?: string | null;
    recruitmentYear?: number | null;
    mediaUrls?: string | string[];
  }) {
    // posts.csv: post_id,author_id,post_type,content,image_url,company_id,role_id,recruitment_year,verification_label,is_demo,created_at,updated_at
    const now = new Date().toISOString();
    const mediaUrl = Array.isArray(post.mediaUrls) ? post.mediaUrls[0] || '' : (typeof post.mediaUrls === 'string' ? post.mediaUrls : '');

    appendToCsv('posts.csv', [
      post.id,
      post.authorId,
      post.postType,
      `[${post.title}] ${post.content}`,
      mediaUrl,
      post.companyName || '',
      post.jobRole || '',
      post.recruitmentYear || '',
      post.postType === 'PLACEMENT_EXPERIENCE' ? 'UNVERIFIED_USER_SUBMITTED' : 'OFFICIAL_POST',
      'False',
      now,
      now
    ]);

    appendToJsonCollection('posts', {
      post_id: post.id,
      author_id: post.authorId,
      post_type: post.postType,
      title: post.title,
      content: post.content,
      company_name: post.companyName,
      job_role: post.jobRole,
      recruitment_year: post.recruitmentYear,
      is_demo: false,
      created_at: now
    });
  },

  syncNewComment(comment: {
    id: string;
    postId: string;
    authorId: string;
    content: string;
  }) {
    // comments.csv: comment_id,post_id,author_id,content,created_at
    const now = new Date().toISOString();
    appendToCsv('comments.csv', [
      comment.id,
      comment.postId,
      comment.authorId,
      comment.content,
      now
    ]);
  },

  syncLike(postId: string, userId: string, isLiked: boolean) {
    if (isLiked) {
      // likes.csv: post_id,user_id,created_at
      const now = new Date().toISOString();
      appendToCsv('likes.csv', [postId, userId, now]);
    }
  },

  syncSavedPost(postId: string, userId: string, isSaved: boolean) {
    if (isSaved) {
      // saved_posts.csv: post_id,user_id,saved_at
      const now = new Date().toISOString();
      appendToCsv('saved_posts.csv', [postId, userId, now]);
    }
  },

  syncConnection(connection: {
    id: string;
    requesterId: string;
    receiverId: string;
    status: string;
  }) {
    // connections.csv: connection_id,requester_id,receiver_id,status,created_at
    const now = new Date().toISOString();
    appendToCsv('connections.csv', [
      connection.id,
      connection.requesterId,
      connection.receiverId,
      connection.status,
      now
    ]);

    appendToJsonCollection('connections', {
      connection_id: connection.id,
      requester_id: connection.requesterId,
      receiver_id: connection.receiverId,
      status: connection.status,
      created_at: now
    });
  },

  syncPlacementRecord(record: {
    id: string;
    companyId?: string | null;
    companyName: string;
    jobRole: string;
    companyCategory: string;
    recruitmentYear: number;
    academicYear: string;
    employmentType: string;
    eligibleDepartments?: string | string[];
    eligibleGraduationYears?: string | number[];
    minimumEligibilityCriteria?: string | null;
    minCgpa?: number | null;
    offerType?: string | null;
    location?: string | null;
    bondPeriodYears?: number | null;
    selectionProcess?: string | string[];
    studentsSelected?: number | null;
    numberSelected?: number | null;
    compensationType?: string;
    annualCtc?: number | null;
    fixedCompensation?: number | null;
    variableCompensation?: number | null;
    internshipStipend?: number | null;
    compensationNotes?: string | null;
    dataSource: string;
    verificationStatus: string;
    skills?: string[];
  }) {
    const now = new Date().toISOString();
    const depts = Array.isArray(record.eligibleDepartments) ? record.eligibleDepartments.join('|') : record.eligibleDepartments || '';
    const selProc = Array.isArray(record.selectionProcess) ? record.selectionProcess.join('|') : record.selectionProcess || '';
    const resolvedMinCgpa = record.minCgpa !== undefined && record.minCgpa !== null ? record.minCgpa : (record.minimumEligibilityCriteria ? 7.5 : '');

    // Standardized 19-column placement_records.csv matching Data Dictionary & 344 baseline records
    appendToCsv('placement_records.csv', [
      record.id,
      record.companyId || 'C_GEN',
      record.companyName,
      record.jobRole,
      record.companyCategory,
      record.recruitmentYear,
      record.academicYear,
      record.employmentType,
      depts,
      resolvedMinCgpa,
      record.offerType || 'On-Campus',
      record.location || 'Bengaluru',
      record.bondPeriodYears !== undefined && record.bondPeriodYears !== null ? record.bondPeriodYears : 0,
      record.annualCtc ?? record.fixedCompensation ?? '',
      record.fixedCompensation ?? '',
      record.variableCompensation ?? '',
      record.internshipStipend ?? '',
      selProc,
      record.verificationStatus,
    ]);

    // placement_record_skills.csv
    if (Array.isArray(record.skills)) {
      for (const skill of record.skills) {
        if (skill && skill.trim()) {
          appendToCsv('placement_record_skills.csv', [record.id, skill.trim()]);
        }
      }
    }

    appendToJsonCollection('placement_records', {
      record_id: record.id,
      company_id: record.companyId || 'C_GEN',
      company_name: record.companyName,
      role: record.jobRole,
      category: record.companyCategory,
      recruitment_year: record.recruitmentYear,
      academic_year: record.academicYear,
      employment_type: record.employmentType,
      eligible_departments: depts,
      min_cgpa: resolvedMinCgpa,
      offer_type: record.offerType || 'On-Campus',
      location: record.location || 'Bengaluru',
      bond_period_years: record.bondPeriodYears || 0,
      annual_ctc: record.annualCtc,
      fixed_compensation: record.fixedCompensation,
      variable_compensation: record.variableCompensation,
      internship_stipend: record.internshipStipend,
      selection_process: selProc,
      verification_status: record.verificationStatus,
      is_demo: record.verificationStatus === 'DEMO',
      updated_at: now,
    });
  },

  syncRoadmapProgress(progress: {
    id: string;
    userId: string;
    topicId: string;
    completed: boolean;
    completedAt?: Date | string | null;
  }) {
    // student_roadmap_progress.csv: progress_id,user_id,topic_id,completed,completed_at,updated_at
    const now = new Date().toISOString();
    appendToCsv('student_roadmap_progress.csv', [
      progress.id,
      progress.userId,
      progress.topicId,
      progress.completed ? 'True' : 'False',
      progress.completedAt ? (typeof progress.completedAt === 'string' ? progress.completedAt : progress.completedAt.toISOString()) : '',
      now
    ]);
  },

  syncReport(report: {
    id: string;
    reporterId: string;
    postId?: string | null;
    reason: string;
    details?: string | null;
    status: string;
  }) {
    // reports.csv: report_id,reporter_id,post_id,reason,details,status,created_at
    const now = new Date().toISOString();
    appendToCsv('reports.csv', [
      report.id,
      report.reporterId,
      report.postId || '',
      report.reason,
      report.details || '',
      report.status,
      now
    ]);
  },

  syncAuditLog(log: {
    id: string;
    userId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    details: string;
  }) {
    // audit_logs.csv: audit_id,user_id,action,entity_type,entity_id,details,created_at
    const now = new Date().toISOString();
    appendToCsv('audit_logs.csv', [
      log.id,
      log.userId || '',
      log.action,
      log.entityType,
      log.entityId || '',
      log.details,
      now
    ]);
  },

  syncJobPosting(job: {
    id: string;
    title: string;
    companyName: string;
    jobRole: string;
    batchEligible?: string;
    employmentType?: string;
    location?: string;
    ctcOrStipend?: string | null;
    description: string;
    requirements?: string[] | string;
    postedById: string;
    applicantsCount?: number;
    isActive?: boolean;
  }) {
    const now = new Date().toISOString();
    const reqsStr = Array.isArray(job.requirements)
      ? job.requirements.join('|')
      : (typeof job.requirements === 'string' ? job.requirements : '');

    appendToCsv('jobs.csv', [
      job.id,
      job.title,
      job.companyName,
      job.jobRole,
      job.batchEligible || '2024, 2025, 2026',
      job.employmentType || 'Full-Time',
      job.location || 'Bengaluru',
      job.ctcOrStipend || '',
      job.description,
      reqsStr,
      job.postedById,
      job.applicantsCount || 0,
      job.isActive !== false ? 'True' : 'False',
      now,
      now,
    ]);

    appendToJsonCollection('jobs', {
      job_id: job.id,
      title: job.title,
      company_name: job.companyName,
      job_role: job.jobRole,
      batch_eligible: job.batchEligible,
      employment_type: job.employmentType,
      location: job.location,
      ctc_or_stipend: job.ctcOrStipend,
      description: job.description,
      requirements: Array.isArray(job.requirements) ? job.requirements : [],
      posted_by_id: job.postedById,
      applicants_count: job.applicantsCount || 0,
      is_active: job.isActive !== false,
      created_at: now,
    });
  },

  syncJobApplication(app: {
    id: string;
    jobId: string;
    applicantId: string;
    resumeUrl?: string | null;
    referralNote?: string | null;
    cgpa?: number | null;
    status?: string;
  }) {
    const now = new Date().toISOString();
    appendToCsv('job_applications.csv', [
      app.id,
      app.jobId,
      app.applicantId,
      app.resumeUrl || '',
      app.referralNote || '',
      app.cgpa || '',
      app.status || 'PENDING',
      now,
      now,
    ]);

    appendToJsonCollection('job_applications', {
      application_id: app.id,
      job_id: app.jobId,
      applicant_id: app.applicantId,
      resume_url: app.resumeUrl,
      referral_note: app.referralNote,
      cgpa: app.cgpa,
      status: app.status || 'PENDING',
      created_at: now,
    });
  },

  syncInterviewQuestion(q: {
    id: string;
    companyName: string;
    jobRole?: string;
    roundName?: string;
    topic?: string;
    difficulty?: string;
    questionTitle: string;
    questionDetails: string;
    suggestedApproach?: string | null;
    peerAuthorName?: string | null;
    isVerified?: boolean;
    upvotes?: number;
  }) {
    const now = new Date().toISOString();
    appendToCsv('interview_questions.csv', [
      q.id,
      q.companyName,
      q.jobRole || 'SDE',
      q.roundName || 'Technical Round 1',
      q.topic || 'DSA',
      q.difficulty || 'Medium',
      q.questionTitle,
      q.questionDetails,
      q.suggestedApproach || '',
      q.peerAuthorName || 'BMSCE Student',
      q.isVerified ? 'True' : 'False',
      q.upvotes || 0,
      now,
    ]);

    appendToJsonCollection('interview_questions', {
      question_id: q.id,
      company_name: q.companyName,
      job_role: q.jobRole,
      round_name: q.roundName,
      topic: q.topic,
      difficulty: q.difficulty,
      question_title: q.questionTitle,
      question_details: q.questionDetails,
      suggested_approach: q.suggestedApproach,
      peer_author: q.peerAuthorName,
      is_verified: q.isVerified || false,
      upvotes: q.upvotes || 0,
      created_at: now,
    });
  },

  syncMentorshipRequest(m: {
    id: string;
    menteeId: string;
    mentorId: string;
    type?: string;
    targetCompany?: string | null;
    targetRole?: string | null;
    preferredDate?: Date | string | null;
    status?: string;
    meetingLink?: string | null;
    feedbackNotes?: string | null;
    rating?: number | null;
  }) {
    const now = new Date().toISOString();
    const prefDateStr = m.preferredDate
      ? (typeof m.preferredDate === 'string' ? m.preferredDate : m.preferredDate.toISOString())
      : '';

    appendToCsv('mentorship_requests.csv', [
      m.id,
      m.menteeId,
      m.mentorId,
      m.type || 'MOCK_INTERVIEW',
      m.targetCompany || '',
      m.targetRole || '',
      prefDateStr,
      m.status || 'PENDING',
      m.meetingLink || '',
      m.feedbackNotes || '',
      m.rating || '',
      now,
      now,
    ]);

    appendToJsonCollection('mentorship_requests', {
      request_id: m.id,
      mentee_id: m.menteeId,
      mentor_id: m.mentorId,
      session_type: m.type,
      target_company: m.targetCompany,
      target_role: m.targetRole,
      preferred_date: prefDateStr,
      status: m.status || 'PENDING',
      meeting_link: m.meetingLink,
      feedback_notes: m.feedbackNotes,
      rating: m.rating,
      created_at: now,
    });
  },

  async reconcileDatasetWithDb(prismaClient?: any) {
    try {
      const client = prismaClient || (await import('../prisma')).prisma;
      const [
        users,
        profiles,
        posts,
        placementRecords,
        jobs,
        jobApplications,
        interviewQuestions,
        mentorshipRequests,
        profileProjects,
        profileExperiences,
        profileCertifications,
        profileAchievements,
        profilePublications,
        skillEndorsements,
      ] = await Promise.all([
        client.user.findMany({ include: { profile: true } }),
        client.studentProfile.findMany(),
        client.post.findMany(),
        client.placementRecord.findMany(),
        client.jobPosting.findMany(),
        client.jobApplication.findMany(),
        client.interviewQuestion.findMany(),
        client.mentorshipRequest.findMany(),
        client.profileProject.findMany(),
        client.profileExperience.findMany(),
        client.profileCertification.findMany(),
        client.profileAchievement.findMany(),
        client.profilePublication.findMany(),
        client.skillEndorsement.findMany(),
      ]);

      // Reconcile users
      for (const u of users) {
        dataFileSync.syncNewUser({
          id: u.id,
          email: u.email,
          passwordHash: u.passwordHash,
          role: u.role,
          fullName: u.profile?.fullName || u.email.split('@')[0],
          collegeId: u.collegeId,
        });
      }

      // Reconcile profiles
      for (const p of profiles) {
        let skillsArr: string[] = [];
        let interestsArr: string[] = [];
        try { skillsArr = JSON.parse(p.skills || '[]'); } catch { skillsArr = []; }
        try { interestsArr = JSON.parse(p.areasOfInterest || '[]'); } catch { interestsArr = []; }
        dataFileSync.syncNewStudentProfile({
          id: p.id,
          userId: p.userId,
          department: p.department,
          currentSemester: p.currentSemester,
          graduationYear: p.graduationYear,
          headline: p.headline,
          bio: p.bio,
          skills: skillsArr,
          areasOfInterest: interestsArr,
          githubUrl: p.githubUrl,
          linkedinUrl: p.linkedinUrl,
          portfolioUrl: (p as any).portfolioUrl,
          twitterUrl: (p as any).twitterUrl,
          openToWork: (p as any).openToWork,
          openToMentor: (p as any).openToMentor,
          isHiring: (p as any).isHiring,
          privacyMode: (p as any).privacyMode,
        });
      }

      // Reconcile posts
      for (const post of posts) {
        let mediaArr: string[] = [];
        try { mediaArr = JSON.parse(post.mediaUrls || '[]'); } catch { mediaArr = []; }
        dataFileSync.syncNewPost({
          id: post.id,
          authorId: post.authorId,
          postType: post.postType,
          title: post.title,
          content: post.content,
          companyName: post.companyName,
          jobRole: post.jobRole,
          recruitmentYear: post.recruitmentYear,
          mediaUrls: mediaArr,
        });
      }

      // Reconcile placement records
      for (const pr of placementRecords) {
        let deptsArr: string[] = [];
        let selArr: string[] = [];
        let skillsArr: string[] = [];
        try { deptsArr = JSON.parse(pr.eligibleDepartments || '[]'); } catch { deptsArr = []; }
        try { selArr = JSON.parse(pr.selectionProcess || '[]'); } catch { selArr = []; }
        try { skillsArr = JSON.parse(pr.requiredSkills || '[]'); } catch { skillsArr = []; }
        dataFileSync.syncPlacementRecord({
          id: pr.id,
          companyId: pr.companyId,
          companyName: pr.companyName,
          jobRole: pr.jobRole,
          companyCategory: pr.companyCategory,
          recruitmentYear: pr.recruitmentYear,
          academicYear: pr.academicYear,
          employmentType: pr.employmentType,
          eligibleDepartments: deptsArr,
          eligibleGraduationYears: pr.eligibleGraduationYears ? JSON.parse(pr.eligibleGraduationYears) : [],
          minimumEligibilityCriteria: pr.minimumEligibilityCriteria,
          minCgpa: pr.minCgpa,
          offerType: pr.offerType,
          location: pr.location,
          bondPeriodYears: pr.bondPeriodYears,
          selectionProcess: selArr,
          numberSelected: pr.numberSelected,
          compensationType: pr.compensationPeriod,
          annualCtc: pr.annualCtc,
          fixedCompensation: pr.fixedCompensation,
          variableCompensation: pr.variableCompensation,
          internshipStipend: pr.internshipStipend,
          compensationNotes: pr.compensationNotes,
          dataSource: pr.dataSource,
          verificationStatus: pr.verificationStatus,
          skills: skillsArr,
        });
      }

      // Reconcile jobs
      for (const j of jobs) {
        let reqArr: string[] = [];
        try { reqArr = JSON.parse(j.requirements || '[]'); } catch { reqArr = []; }
        dataFileSync.syncJobPosting({
          id: j.id,
          title: j.title,
          companyName: j.companyName,
          jobRole: j.jobRole,
          batchEligible: j.batchEligible,
          employmentType: j.employmentType,
          location: j.location,
          ctcOrStipend: j.ctcOrStipend,
          description: j.description,
          requirements: reqArr,
          postedById: j.postedById,
          applicantsCount: j.applicantsCount,
          isActive: j.isActive,
        });
      }

      // Reconcile job applications
      for (const ja of jobApplications) {
        dataFileSync.syncJobApplication({
          id: ja.id,
          jobId: ja.jobId,
          applicantId: ja.applicantId,
          resumeUrl: ja.resumeUrl,
          referralNote: ja.referralNote,
          cgpa: ja.cgpa,
          status: ja.status,
        });
      }

      // Reconcile interview questions
      for (const iq of interviewQuestions) {
        dataFileSync.syncInterviewQuestion({
          id: iq.id,
          companyName: iq.companyName,
          jobRole: iq.jobRole,
          roundName: iq.roundName,
          topic: iq.topic,
          difficulty: iq.difficulty,
          questionTitle: iq.questionTitle,
          questionDetails: iq.questionDetails,
          suggestedApproach: iq.suggestedApproach,
          peerAuthorName: iq.peerAuthorName,
          isVerified: iq.isVerified,
          upvotes: iq.upvotes,
        });
      }

      // Reconcile mentorship requests
      for (const mr of mentorshipRequests) {
        dataFileSync.syncMentorshipRequest({
          id: mr.id,
          menteeId: mr.menteeId,
          mentorId: mr.mentorId,
          type: mr.type,
          targetCompany: mr.targetCompany,
          targetRole: mr.targetRole,
          preferredDate: mr.preferredDate,
          status: mr.status,
          meetingLink: mr.meetingLink,
          feedbackNotes: mr.feedbackNotes,
          rating: mr.rating,
        });
      }

      // Reconcile profile projects
      for (const proj of profileProjects) {
        dataFileSync.syncProfileProject({
          id: proj.id, profileId: proj.profileId, title: proj.title,
          description: proj.description, techStack: JSON.parse(proj.techStack || '[]'),
          githubUrl: proj.githubUrl, demoUrl: proj.demoUrl,
          startDate: proj.startDate, endDate: proj.endDate, isOngoing: proj.isOngoing,
        });
      }

      // Reconcile profile experience
      for (const exp of profileExperiences) {
        dataFileSync.syncProfileExperience({
          id: exp.id, profileId: exp.profileId, type: exp.type,
          title: exp.title, companyName: exp.companyName, location: exp.location,
          startDate: exp.startDate, endDate: exp.endDate, isCurrent: exp.isCurrent,
          description: exp.description, skills: JSON.parse(exp.skills || '[]'),
        });
      }

      // Reconcile certifications
      for (const cert of profileCertifications) {
        dataFileSync.syncProfileCertification({
          id: cert.id, profileId: cert.profileId, name: cert.name,
          issuingOrg: cert.issuingOrg, issueDate: cert.issueDate,
          expiryDate: cert.expiryDate, credentialId: cert.credentialId,
          credentialUrl: cert.credentialUrl,
        });
      }

      // Reconcile achievements
      for (const ach of profileAchievements) {
        dataFileSync.syncProfileAchievement({
          id: ach.id, profileId: ach.profileId, title: ach.title,
          issuer: ach.issuer, date: ach.date, description: ach.description, url: ach.url,
        });
      }

      // Reconcile publications
      for (const pub of profilePublications) {
        dataFileSync.syncProfilePublication({
          id: pub.id, profileId: pub.profileId, title: pub.title,
          publisher: pub.publisher, publicationDate: pub.publicationDate,
          url: pub.url, doi: pub.doi, description: pub.description, authors: pub.authors,
        });
      }

      // Reconcile skill endorsements
      for (const e of skillEndorsements) {
        dataFileSync.syncSkillEndorsement({
          id: e.id, profileId: e.profileId, endorserId: e.endorserId,
          endorserRole: e.endorserRole, skill: e.skill,
        });
      }

      return {
        success: true,
        usersSynced: users.length,
        profilesSynced: profiles.length,
        postsSynced: posts.length,
        placementsSynced: placementRecords.length,
        jobsSynced: jobs.length,
        applicationsSynced: jobApplications.length,
        questionsSynced: interviewQuestions.length,
        mentorshipSynced: mentorshipRequests.length,
        projectsSynced: profileProjects.length,
        experiencesSynced: profileExperiences.length,
        certificationsSynced: profileCertifications.length,
        achievementsSynced: profileAchievements.length,
        publicationsSynced: profilePublications.length,
        endorsementsSynced: skillEndorsements.length,
      };
    } catch (err: any) {
      console.error('[DataFileSync] Reconciliation error:', err);
      return { success: false, error: err.message };
    }
  }
};
