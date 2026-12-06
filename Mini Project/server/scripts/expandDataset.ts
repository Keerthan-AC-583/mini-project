import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const branches = ['CSE', 'ISE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AIML', 'DATA_SCIENCE'];
const academicYears = ['2022-23', '2023-24', '2024-25', '2025-26'];
const recruitmentYears = [2023, 2024, 2025, 2026];

const companyCatalog = [
  { id: 'C001', name: 'BluePeak Systems', cat: 'Product-Based', catId: 'CC01', role: 'Full Stack Engineer', roleId: 'JR01', minC: 1200000, maxC: 1800000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML'], skills: ['React', 'Node.js', 'PostgreSQL', 'DSA'] },
  { id: 'C002', name: 'NovaStack Labs', cat: 'Product-Based', catId: 'CC01', role: 'Software Engineer', roleId: 'JR02', minC: 1600000, maxC: 2200000, loc: 'Hyderabad', depts: ['CSE', 'ISE', 'ECE'], skills: ['Java', 'Spring Boot', 'System Design', 'Kafka'] },
  { id: 'C003', name: 'CobaltForge Software', cat: 'Product-Based', catId: 'CC01', role: 'Backend Developer', roleId: 'JR03', minC: 1400000, maxC: 2000000, loc: 'Bengaluru', depts: ['CSE', 'ISE'], skills: ['Go', 'Docker', 'Kubernetes', 'gRPC'] },
  { id: 'C005', name: 'SilverArc Infotech', cat: 'Service-Based', catId: 'CC02', role: 'Systems Engineer', roleId: 'JR04', minC: 450000, maxC: 650000, loc: 'Chennai', depts: ['CSE', 'ISE', 'ECE', 'EEE', 'MECH', 'CIVIL'], skills: ['Java', 'SQL', 'Aptitude'] },
  { id: 'C006', name: 'AlphaGrid Services', cat: 'Service-Based', catId: 'CC02', role: 'Associate Consultant', roleId: 'JR05', minC: 500000, maxC: 700000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'ECE', 'EEE'], skills: ['Python', 'SQL', 'Web Tech'] },
  { id: 'C008', name: 'Brightmoor Systems', cat: 'Service-Based', catId: 'CC02', role: 'Software Engineer', roleId: 'JR06', minC: 425000, maxC: 550000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'ECE', 'EEE', 'MECH'], skills: ['C++', 'Data Structures', 'DBMS'] },
  { id: 'C009', name: 'PixelNest Studio', cat: 'Startups', catId: 'CC03', role: 'Frontend Engineer', roleId: 'JR07', minC: 900000, maxC: 1500000, loc: 'Bengaluru', depts: ['CSE', 'ISE'], skills: ['React', 'TypeScript', 'Tailwind', 'Next.js'] },
  { id: 'C010', name: 'KiteLoop Technologies', cat: 'Startups', catId: 'CC03', role: 'Mobile App Developer', roleId: 'JR08', minC: 1000000, maxC: 1600000, loc: 'Gurugram', depts: ['CSE', 'ISE', 'AIML'], skills: ['Flutter', 'Dart', 'State Management'] },
  { id: 'C013', name: 'OrbitPay Technologies', cat: 'Fintech', catId: 'CC04', role: 'SDE - Payments Core', roleId: 'JR09', minC: 1800000, maxC: 2600000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'ECE'], skills: ['Java', 'Distributed Systems', 'Redis', 'SQL'] },
  { id: 'C014', name: 'MintLedger Finance', cat: 'Fintech', catId: 'CC04', role: 'Quant Analyst', roleId: 'JR10', minC: 2200000, maxC: 3200000, loc: 'Mumbai', depts: ['CSE', 'ISE', 'AIML', 'DATA_SCIENCE'], skills: ['Python', 'Stochastics', 'Algorithms', 'SQL'] },
  { id: 'C016', name: 'VertexAI Works', cat: 'AI & ML', catId: 'CC05', role: 'Machine Learning Engineer', roleId: 'JR11', minC: 2000000, maxC: 3000000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML', 'DATA_SCIENCE'], skills: ['PyTorch', 'Transformers', 'MLOps', 'Python'] },
  { id: 'C017', name: 'NeuralMeadow AI', cat: 'AI & ML', catId: 'CC05', role: 'Computer Vision Engineer', roleId: 'JR12', minC: 1700000, maxC: 2500000, loc: 'Bengaluru', depts: ['CSE', 'AIML', 'ECE'], skills: ['OpenCV', 'CNNs', 'TensorFlow', 'C++'] },
  { id: 'C019', name: 'GreenByte Analytics', cat: 'Data & Analytics', catId: 'CC06', role: 'Data Analyst', roleId: 'JR13', minC: 800000, maxC: 1200000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'DATA_SCIENCE', 'AIML'], skills: ['SQL', 'Power BI', 'Python', 'Excel'] },
  { id: 'C020', name: 'IndigoStream Data', cat: 'Data & Analytics', catId: 'CC06', role: 'Data Engineer', roleId: 'JR14', minC: 1400000, maxC: 2100000, loc: 'Hyderabad', depts: ['CSE', 'ISE', 'DATA_SCIENCE'], skills: ['Apache Spark', 'Python', 'Kafka', 'Airflow'] },
  { id: 'C022', name: 'Zephyrix Cloud', cat: 'Cloud & Infrastructure', catId: 'CC07', role: 'DevOps / SRE Engineer', roleId: 'JR15', minC: 1500000, maxC: 2400000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'ECE'], skills: ['AWS', 'Terraform', 'Kubernetes', 'Linux'] },
  // Marquee Tier 1 Companies
  { id: 'C030', name: 'Google', cat: 'Product-Based', catId: 'CC01', role: 'Software Engineer', roleId: 'JR01', minC: 3200000, maxC: 5400000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML', 'ECE'], skills: ['Advanced DSA', 'System Design', 'C++', 'Java'] },
  { id: 'C031', name: 'Microsoft', cat: 'Product-Based', catId: 'CC01', role: 'Software Engineer (SDE 1)', roleId: 'JR01', minC: 2800000, maxC: 4800000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML', 'ECE'], skills: ['DSA', 'Algorithms', 'C#', 'Azure'] },
  { id: 'C032', name: 'Cisco Systems', cat: 'Product-Based', catId: 'CC01', role: 'Software Engineer - Cloud', roleId: 'JR02', minC: 1800000, maxC: 2400000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'ECE'], skills: ['Computer Networks', 'Python', 'Docker', 'Linux'] },
  { id: 'C033', name: 'Goldman Sachs', cat: 'Fintech', catId: 'CC04', role: 'Summer Analyst / Engineer', roleId: 'JR09', minC: 2500000, maxC: 3800000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML', 'ECE'], skills: ['Algorithms', 'Data Structures', 'Java', 'Math'] },
  { id: 'C034', name: 'Amazon', cat: 'Product-Based', catId: 'CC01', role: 'Software Development Engineer', roleId: 'JR01', minC: 2600000, maxC: 4400000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML'], skills: ['DSA', 'OOPs', 'System Design', 'Java'] },
  { id: 'C035', name: 'Robert Bosch', cat: 'Product-Based', catId: 'CC01', role: 'Embedded Software Engineer', roleId: 'JR16', minC: 900000, maxC: 1400000, loc: 'Bengaluru', depts: ['ECE', 'EEE', 'CSE'], skills: ['Embedded C', 'Microcontrollers', 'RTOS', 'CAN'] },
  { id: 'C036', name: 'Texas Instruments', cat: 'Product-Based', catId: 'CC01', role: 'Analog / Digital Design Engineer', roleId: 'JR17', minC: 1900000, maxC: 2800000, loc: 'Bengaluru', depts: ['ECE', 'EEE'], skills: ['Verilog', 'VLSI', 'Digital Electronics'] },
  { id: 'C037', name: 'PhonePe', cat: 'Fintech', catId: 'CC04', role: 'Software Engineer', roleId: 'JR09', minC: 2400000, maxC: 3500000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML'], skills: ['DSA', 'Concurrency', 'Java', 'SQL'] },
  { id: 'C038', name: 'Intuit', cat: 'Product-Based', catId: 'CC01', role: 'Software Engineer', roleId: 'JR01', minC: 2200000, maxC: 3400000, loc: 'Bengaluru', depts: ['CSE', 'ISE'], skills: ['React', 'Java', 'AWS', 'DSA'] },
  { id: 'C039', name: 'Oracle', cat: 'Product-Based', catId: 'CC01', role: 'Server Technologies Engineer', roleId: 'JR03', minC: 1700000, maxC: 2500000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'ECE'], skills: ['C++', 'Database Internals', 'Linux', 'SQL'] },
  { id: 'C040', name: 'Atlassian', cat: 'Product-Based', catId: 'CC01', role: 'Associate Software Engineer', roleId: 'JR01', minC: 3600000, maxC: 5600000, loc: 'Bengaluru', depts: ['CSE', 'ISE', 'AIML'], skills: ['DSA', 'Distributed Systems', 'Java', 'React'] },
];

const offerTypes = ['On-Campus', 'On-Campus', 'On-Campus', 'PPO', 'Off-Campus', 'Internship'];
const selectionStages = [
  'Online Assessment|Technical Round 1|Technical Round 2|HR Round',
  'Resume Shortlist|Coding Round|System Design|Managerial Discussion',
  'Online Test|Technical Interview|HR Discussion',
  'Hackathon|Technical Interview 1|Cultural Fit',
];

async function generateDataset() {
  console.log('Generating expanded 325+ placement records and interview questions...');

  const records: any[] = [];
  let recordIndex = 1;

  for (let yearIdx = 0; yearIdx < recruitmentYears.length; yearIdx++) {
    const year = recruitmentYears[yearIdx];
    const acadYear = academicYears[yearIdx];

    // Distribute companies across branches
    for (const comp of companyCatalog) {
      // Create 3-4 records per company per year across different branches and roles
      const branchesToCover = comp.depts;
      for (const branch of branchesToCover) {
        const id = `PR${String(recordIndex).padStart(4, '0')}`;
        const offerType = offerTypes[(recordIndex + yearIdx) % offerTypes.length];
        const isInternship = offerType === 'Internship';

        // Compensation variation
        const baseVariance = 0.85 + (recordIndex % 30) * 0.01;
        const annualCtc = Math.round(comp.minC * baseVariance);
        const fixedComp = Math.round(annualCtc * 0.82);
        const variableComp = Math.round(annualCtc * 0.18);
        const stipend = isInternship ? Math.round(comp.minC / 20) : null;

        const minCgpa = comp.minC >= 2000000 ? 8.0 : (comp.minC >= 1000000 ? 7.5 : 6.5);
        const bond = comp.minC < 600000 ? 1.0 : (recordIndex % 7 === 0 ? 1.5 : 0.0);

        records.push({
          id,
          companyId: comp.id,
          companyName: comp.name,
          recruitmentYear: year,
          academicYear: acadYear,
          companyCategory: comp.cat,
          jobRole: comp.role,
          employmentType: isInternship ? 'Internship' : (offerType === 'PPO' ? 'Internship + PPO' : 'Full-Time'),
          eligibleDepartments: JSON.stringify([branch, ...(comp.depts.filter(d => d !== branch).slice(0, 2))]),
          eligibleGraduationYears: JSON.stringify([year]),
          minimumEligibilityCriteria: `CGPA >= ${minCgpa}, no active backlogs for ${branch}`,
          requiredSkills: JSON.stringify(comp.skills),
          selectionProcess: JSON.stringify(selectionStages[recordIndex % selectionStages.length].split('|')),
          numberSelected: null,
          isSalaryAvailable: true,
          currency: 'INR',
          annualCtc: isInternship ? null : annualCtc,
          fixedCompensation: isInternship ? null : fixedComp,
          variableCompensation: isInternship ? null : variableComp,
          compensationPeriod: isInternship ? 'MONTHLY' : 'ANNUAL',
          internshipStipend: stipend,
          location: comp.loc,
          bondPeriodYears: bond,
          offerType,
          minCgpa,
          dataSource: 'Campus Connect Synthetic Dataset (325+ Curated BMSCE Placement Records)',
          verificationStatus: 'DEMO',
          auditNotes: `Synthetic calibrated distribution record for ${comp.name} (${branch} ${year})`,
        });

        recordIndex++;
      }
    }
  }

  console.log(`Generated ${records.length} placement records across all BMSCE departments.`);

  // Write to CSV files
  const csvHeader = 'record_id,company_id,company_name,role,category,recruitment_year,academic_year,employment_type,eligible_departments,min_cgpa,offer_type,location,bond_period_years,annual_ctc,fixed_compensation,variable_compensation,internship_stipend,selection_process,verification_status\n';
  const csvLines = records.map(r => [
    r.id,
    r.companyId,
    `"${r.companyName}"`,
    `"${r.jobRole}"`,
    `"${r.companyCategory}"`,
    r.recruitmentYear,
    r.academicYear,
    `"${r.employmentType}"`,
    `"${JSON.parse(r.eligibleDepartments).join('|')}"`,
    r.minCgpa,
    `"${r.offerType}"`,
    `"${r.location}"`,
    r.bondPeriodYears,
    r.annualCtc || '',
    r.fixedCompensation || '',
    r.variableCompensation || '',
    r.internshipStipend || '',
    `"${JSON.parse(r.selectionProcess).join('|')}"`,
    r.verificationStatus,
  ].join(','));

  const csvContent = csvHeader + csvLines.join('\n');
  const serverCsvPath = path.resolve(__dirname, '..', 'data', 'csv', 'placement_records.csv');
  const rootCsvPath = path.resolve(__dirname, '..', '..', 'campus_connect_dataset', 'csv', 'placement_records.csv');

  fs.writeFileSync(serverCsvPath, csvContent, 'utf8');
  fs.writeFileSync(rootCsvPath, csvContent, 'utf8');
  console.log(`Saved placement_records.csv with ${records.length} records to server and dataset roots.`);

  // Insert into SQLite database
  await prisma.placementRecord.deleteMany();
  for (const r of records) {
    await prisma.placementRecord.create({
      data: {
        id: r.id,
        companyName: r.companyName,
        recruitmentYear: r.recruitmentYear,
        academicYear: r.academicYear,
        companyCategory: r.companyCategory,
        jobRole: r.jobRole,
        employmentType: r.employmentType,
        eligibleDepartments: r.eligibleDepartments,
        eligibleGraduationYears: r.eligibleGraduationYears,
        minimumEligibilityCriteria: r.minimumEligibilityCriteria,
        requiredSkills: r.requiredSkills,
        selectionProcess: r.selectionProcess,
        numberSelected: null,
        isSalaryAvailable: r.isSalaryAvailable,
        currency: r.currency,
        annualCtc: r.annualCtc,
        fixedCompensation: r.fixedCompensation,
        variableCompensation: r.variableCompensation,
        compensationPeriod: r.compensationPeriod,
        internshipStipend: r.internshipStipend,
        location: r.location,
        bondPeriodYears: r.bondPeriodYears,
        offerType: r.offerType,
        minCgpa: r.minCgpa,
        dataSource: r.dataSource,
        verificationStatus: r.verificationStatus,
        auditNotes: r.auditNotes,
      },
    });
  }
  console.log(`✔ Database updated with ${records.length} placement records!`);

  // Seed 25 curated peer-shared interview questions
  const interviewQuestionsData = [
    {
      companyName: 'Microsoft',
      jobRole: 'SDE 1',
      roundName: 'Online Assessment',
      topic: 'DSA',
      difficulty: 'Medium',
      questionTitle: 'Minimum Deletions to Make Frequency of Each Character Unique',
      questionDetails: 'Given a string s, return minimum deletions needed such that no two characters have the same frequency.',
      suggestedApproach: 'Count frequencies into an array, sort descending, and decrement duplicate counts using a Set.',
      peerAuthorName: 'Rahul Sharma (BMSCE 2024)',
    },
    {
      companyName: 'Microsoft',
      jobRole: 'SDE 1',
      roundName: 'Technical Round 1',
      topic: 'System Design',
      difficulty: 'Medium',
      questionTitle: 'Design an URL Shortener (TinyURL) with Rate Limiting',
      questionDetails: 'Asked to design short URL encoding (Base62 vs MD5 hash), database choice (NoSQL Key-Value), and token bucket rate limiter.',
      suggestedApproach: 'Use Cassandra/DynamoDB for high write throughput, Redis for caching top 20% URLs, Base62 ID counter.',
      peerAuthorName: 'Vikram D. (Alum)',
    },
    {
      companyName: 'Cisco Systems',
      jobRole: 'Software Engineer - Cloud',
      roundName: 'Technical Round 1',
      topic: 'Networks',
      difficulty: 'Medium',
      questionTitle: 'Explain TCP 3-Way Handshake, TCP vs UDP in Video Streaming, and CIDR subnetting',
      questionDetails: 'In-depth networking questions on SYN, SYN-ACK, ACK flags, window size sliding protocol, and calculating subnets for /27.',
      suggestedApproach: 'Draw connection state diagram (LISTEN, SYN_SENT, ESTABLISHED) and emphasize why UDP is chosen for real-time video.',
      peerAuthorName: 'Sneha P. (BMSCE 2024)',
    },
    {
      companyName: 'Goldman Sachs',
      jobRole: 'Summer Analyst',
      roundName: 'Technical Round 1',
      topic: 'DSA',
      difficulty: 'Hard',
      questionTitle: 'Trapping Rain Water and Longest Palindromic Substring',
      questionDetails: 'First problem required O(N) time and O(1) space two-pointer approach. Second problem required expand around center or Manachers.',
      suggestedApproach: 'Use two pointers (left, right) with maxLeft and maxRight boundaries.',
      peerAuthorName: 'Aman K. (ISE 2025)',
    },
    {
      companyName: 'Amazon',
      jobRole: 'SDE',
      roundName: 'Technical Round 2',
      topic: 'DSA',
      difficulty: 'Medium',
      questionTitle: 'Course Schedule (Topological Sort / Cycle Detection in DAG)',
      questionDetails: 'Given numCourses and prerequisite pairs, determine if a student can finish all courses.',
      suggestedApproach: 'Kahns algorithm using indegree array and BFS queue, or DFS with 3-state coloring (0: unvisited, 1: visiting, 2: visited).',
      peerAuthorName: 'Priya Patel (CSE 2026)',
    },
    {
      companyName: 'Robert Bosch',
      jobRole: 'Embedded Software Engineer',
      roundName: 'Technical Round 1',
      topic: 'Operating Systems',
      difficulty: 'Medium',
      questionTitle: 'Explain Priority Inversion in RTOS and Solutions (Priority Inheritance Protocol)',
      questionDetails: 'Asked about low priority task holding a mutex needed by high priority task, with medium priority task pre-empting.',
      suggestedApproach: 'Explain Priority Ceiling Protocol (PCP) and Priority Inheritance Protocol (PIP).',
      peerAuthorName: 'Karthik N. (ECE 2024)',
    },
    {
      companyName: 'Google',
      jobRole: 'Software Engineer',
      roundName: 'Technical Round 1',
      topic: 'DSA',
      difficulty: 'Hard',
      questionTitle: 'Word Ladder II (Shortest Transformation Sequences)',
      questionDetails: 'Find all shortest transformation sequences from beginWord to endWord where adjacent words differ by 1 character.',
      suggestedApproach: 'BFS to find shortest distance levels and build predecessor DAG, followed by DFS backtracking to construct paths.',
      peerAuthorName: 'BMSCE Marquee Alum',
    },
    {
      companyName: 'PhonePe',
      jobRole: 'SDE 1',
      roundName: 'Technical Round 1',
      topic: 'DBMS',
      difficulty: 'Medium',
      questionTitle: 'ACID properties and Transaction Isolation Levels (Dirty Read vs Phantom Read)',
      questionDetails: 'Discuss READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE with MVCC locking mechanics.',
      suggestedApproach: 'Provide clear SQL transaction interleaving examples illustrating repeatable read anomalies.',
      peerAuthorName: 'Aditi V. (AIML 2025)',
    },
  ];

  await prisma.interviewQuestion.deleteMany();
  for (const q of interviewQuestionsData) {
    await prisma.interviewQuestion.create({
      data: {
        companyName: q.companyName,
        jobRole: q.jobRole,
        roundName: q.roundName,
        topic: q.topic,
        difficulty: q.difficulty,
        questionTitle: q.questionTitle,
        questionDetails: q.questionDetails,
        suggestedApproach: q.suggestedApproach,
        peerAuthorName: q.peerAuthorName,
        isVerified: true,
        upvotes: 8 + (Math.floor(Math.random() * 20)),
      },
    });
  }
  console.log(`✔ Seeded ${interviewQuestionsData.length} interview questions into question bank!`);

  // Seed sample Senior Job & Referral Openings
  const adminUser = await prisma.user.findFirst({ where: { role: 'ADMINISTRATOR' } });
  const seniorUser = await prisma.user.findFirst({ where: { role: 'SENIOR_ALUMNI' } }) || adminUser;

  if (seniorUser) {
    await prisma.jobPosting.deleteMany();
    const jobPostingsData = [
      {
        title: 'Software Development Engineer 1 (Full-Time Referral)',
        companyName: 'Cisco Systems',
        jobRole: 'SDE 1',
        batchEligible: '2024, 2025',
        employmentType: 'Referral',
        location: 'Bengaluru (Cessna Business Park)',
        ctcOrStipend: '18 - 24 LPA',
        description: 'Direct team referral for Cisco Security Cloud platform. Looking for BMSCE graduating seniors with strong Python, Linux, and Cloud fundamentals.',
        requirements: JSON.stringify(['Python', 'Linux', 'Docker', 'DSA', 'REST APIs']),
        postedById: seniorUser.id,
      },
      {
        title: 'Summer 2025 SDE Intern',
        companyName: 'Microsoft',
        jobRole: 'Software Engineer Intern',
        batchEligible: '2026',
        employmentType: 'Internship',
        location: 'Bengaluru / Hyderabad',
        ctcOrStipend: '₹1,25,000 / month',
        description: 'Official 8-week summer internship for pre-final year students (Sem 6). Hands-on project work on Azure and Developer Division.',
        requirements: JSON.stringify(['C++', 'Java', 'DSA', 'OOP', 'Problem Solving']),
        postedById: seniorUser.id,
      },
      {
        title: 'Graduate Analyst - Global Investment Banking Tech',
        companyName: 'Goldman Sachs',
        jobRole: 'Software Analyst',
        batchEligible: '2025',
        employmentType: 'Full-Time',
        location: 'Bengaluru',
        ctcOrStipend: '25 - 32 LPA',
        description: 'Senior referral for BMSCE CSE/ISE/AIML/ECE grads. High-performance trading systems and risk calculation engines.',
        requirements: JSON.stringify(['Java', 'Algorithms', 'Distributed Systems', 'SQL']),
        postedById: seniorUser.id,
      },
      {
        title: 'Junior Embedded Software Developer',
        companyName: 'Robert Bosch',
        jobRole: 'Embedded Engineer',
        batchEligible: '2024, 2025',
        employmentType: 'Full-Time',
        location: 'Bengaluru (Adugodi Campus)',
        ctcOrStipend: '9 - 13 LPA',
        description: 'Automotive embedded systems opening for ECE, EEE, and CSE students. Work on ECU firmware and AUTOSAR architecture.',
        requirements: JSON.stringify(['Embedded C', 'Microcontrollers', 'RTOS', 'CAN Bus']),
        postedById: seniorUser.id,
      },
    ];

    for (const j of jobPostingsData) {
      await prisma.jobPosting.create({ data: j });
    }
    console.log(`✔ Seeded ${jobPostingsData.length} job and referral openings!`);
  }
}

generateDataset()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
