import React, { useState, useEffect } from 'react';
import {
  FileText,
  Printer,
  Download,
  Plus,
  Trash2,
  Sparkles,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const ResumeBuilderPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [resumeData, setResumeData] = useState({
    fullName: user?.fullName || 'Priya Patel',
    email: user?.email || 'priya.patel@bmsce.ac.in',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    github: user?.githubUrl || 'https://github.com/priyapatel-bmsce',
    linkedin: user?.linkedinUrl || 'https://linkedin.com/in/priya-patel-bmsce',
    summary:
      user?.bio ||
      'Pre-final year Computer Science Engineering student at BMSCE Bengaluru with strong foundations in Data Structures, Algorithms, Full-Stack Web Development, and Cloud infrastructure. Seeking Software Engineer internship.',
    education: [
      {
        institution: 'B.M.S. College of Engineering (BMSCE), Bengaluru',
        degree: 'Bachelor of Engineering in Computer Science and Engineering',
        year: '2022 - 2026',
        score: 'CGPA: 8.85 / 10.0',
      },
      {
        institution: 'National Pre-University College, Bengaluru',
        degree: 'Pre-University Certificate (PCMC)',
        year: '2020 - 2022',
        score: 'Percentage: 96.4%',
      },
    ],
    skills: {
      languages: 'C++, Python, Java, JavaScript, TypeScript, SQL',
      frameworks: 'React, Node.js, Express, Tailwind CSS, Next.js',
      tools: 'Git, Docker, Linux, AWS (EC2/S3), Postman, PostgreSQL, Redis',
      coursework: 'Data Structures, Operating Systems, Computer Networks, DBMS, System Design',
    },
    projects: [
      {
        title: 'Campus Connect — BMSCE Professional Networking Platform',
        tech: 'React, Node.js, TypeScript, PostgreSQL, Prisma, Tailwind CSS',
        link: 'https://github.com/bmsce/campus-connect',
        bullets: [
          'Engineered a college-exclusive networking platform supporting 2,000+ BMSCE students and alumni.',
          'Built two-stage placement intelligence ingestion pipeline guaranteeing zero-fabrication analytics.',
          'Implemented JWT domain authentication, brute force login lockout, and automated 6-digit email OTPs.',
        ],
      },
      {
        title: 'Distributed In-Memory Key-Value Store',
        tech: 'C++, Multithreading, Socket Programming',
        link: '',
        bullets: [
          'Developed thread-safe distributed cache with LRU eviction and asynchronous write-ahead log.',
          'Benchmarked throughput at 85,000 requests/sec with sub-millisecond p99 query latency.',
        ],
      },
    ],
    experience: [
      {
        role: 'Software Development Intern',
        company: 'CloudForge Labs',
        location: 'Bengaluru',
        duration: 'June 2025 - Aug 2025',
        bullets: [
          'Designed and deployed automated RESTful microservices reducing deployment pipeline time by 35%.',
          'Collaborated with senior architects on high-volume Redis cache invalidation strategies.',
        ],
      },
    ],
    achievements: [
      'Ranked in Top 2% among 12,000 participants in BMSCE Annual Hackathon 2024.',
      'Solved 450+ algorithmic challenges on LeetCode with top 5% contest rating (Knight).',
      'Lead Technical Coordinator, BMSCE IEEE Computer Society Chapter.',
    ],
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Print styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #resume-preview, #resume-preview * {
            visibility: visible;
          }
          #resume-preview {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 20px !important;
            box-shadow: none !important;
            border: none !important;
          }
          nav, footer, .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header (hidden in print) */}
      <div className="no-print bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-semibold mb-2">
            <FileText className="w-3.5 h-3.5" />
            ATS-Optimized Single-Page Resume Generator
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100">
            BMSCE Resume Builder
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
            Pre-filled with your BMSCE profile, roadmaps, and verified projects. Formatted in the official Harvard/Stanford placement cell standard.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md shadow-brand-500/20 transition-all hover:scale-[1.02]"
          >
            <Printer className="w-4 h-4" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Main Two-Column View: Editor & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form Editor (no-print) */}
        <div className="no-print lg:col-span-5 bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-6 max-h-[85vh] overflow-y-auto">
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 pb-3 border-b border-slate-100 dark:border-slate-700">
            Edit Details
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                value={resumeData.fullName}
                onChange={(e) => setResumeData({ ...resumeData, fullName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  value={resumeData.email}
                  onChange={(e) => setResumeData({ ...resumeData, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                <input
                  type="text"
                  value={resumeData.phone}
                  onChange={(e) => setResumeData({ ...resumeData, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">GitHub URL</label>
                <input
                  type="text"
                  value={resumeData.github}
                  onChange={(e) => setResumeData({ ...resumeData, github: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">LinkedIn URL</label>
                <input
                  type="text"
                  value={resumeData.linkedin}
                  onChange={(e) => setResumeData({ ...resumeData, linkedin: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Executive Summary</label>
              <textarea
                rows={3}
                value={resumeData.summary}
                onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Programming Languages</label>
              <input
                type="text"
                value={resumeData.skills.languages}
                onChange={(e) =>
                  setResumeData({
                    ...resumeData,
                    skills: { ...resumeData.skills, languages: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Frameworks & Libraries</label>
              <input
                type="text"
                value={resumeData.skills.frameworks}
                onChange={(e) =>
                  setResumeData({
                    ...resumeData,
                    skills: { ...resumeData.skills, frameworks: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Developer Tools & Cloud</label>
              <input
                type="text"
                value={resumeData.skills.tools}
                onChange={(e) =>
                  setResumeData({
                    ...resumeData,
                    skills: { ...resumeData.skills, tools: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Live Printable Sheet Preview */}
        <div className="lg:col-span-7 flex justify-center">
          <div
            id="resume-preview"
            className="w-full max-w-2xl bg-white text-slate-900 p-8 sm:p-10 rounded-2xl shadow-2xl border border-slate-200 text-xs leading-relaxed font-sans"
            style={{ minHeight: '840px' }}
          >
            {/* Header: Name and Contact */}
            <div className="text-center pb-3 border-b-2 border-slate-900 mb-4">
              <h1 className="text-2xl font-black uppercase tracking-wide text-slate-900 mb-1">
                {resumeData.fullName}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-700">
                <span>{resumeData.phone}</span>
                <span>•</span>
                <span>{resumeData.email}</span>
                <span>•</span>
                <span>{resumeData.location}</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-brand-700 mt-1">
                <a href={resumeData.github} target="_blank" rel="noreferrer" className="hover:underline">
                  GitHub
                </a>
                <span>•</span>
                <a href={resumeData.linkedin} target="_blank" rel="noreferrer" className="hover:underline">
                  LinkedIn
                </a>
              </div>
            </div>

            {/* Summary */}
            <div className="mb-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
                Professional Summary
              </h2>
              <p className="text-[11px] text-slate-700 leading-normal text-justify">
                {resumeData.summary}
              </p>
            </div>

            {/* Education */}
            <div className="mb-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-2">
                Education
              </h2>
              <div className="space-y-2">
                {resumeData.education.map((edu, idx) => (
                  <div key={idx} className="flex justify-between items-start text-[11px]">
                    <div>
                      <strong className="text-slate-900 font-bold block">{edu.institution}</strong>
                      <span className="text-slate-700">{edu.degree}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-semibold text-slate-800 block">{edu.score}</span>
                      <span className="text-slate-500">{edu.year}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Skills */}
            <div className="mb-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-2">
                Technical Skills
              </h2>
              <div className="space-y-1 text-[11px] text-slate-800">
                <p>
                  <strong>Languages:</strong> {resumeData.skills.languages}
                </p>
                <p>
                  <strong>Frameworks & Web:</strong> {resumeData.skills.frameworks}
                </p>
                <p>
                  <strong>Developer Tools & Cloud:</strong> {resumeData.skills.tools}
                </p>
                <p>
                  <strong>Core CS Coursework:</strong> {resumeData.skills.coursework}
                </p>
              </div>
            </div>

            {/* Projects */}
            <div className="mb-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-2">
                Key Engineering Projects
              </h2>
              <div className="space-y-3">
                {resumeData.projects.map((proj, idx) => (
                  <div key={idx} className="text-[11px]">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <strong className="text-slate-900 font-bold">{proj.title}</strong>
                      <span className="text-[10px] italic text-slate-600">{proj.tech}</span>
                    </div>
                    <ul className="list-disc list-outside pl-4 space-y-0.5 text-slate-700">
                      {proj.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Work Experience */}
            <div className="mb-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-2">
                Experience & Internships
              </h2>
              <div className="space-y-2.5">
                {resumeData.experience.map((exp, idx) => (
                  <div key={idx} className="text-[11px]">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <strong className="text-slate-900 font-bold">
                        {exp.role} — {exp.company}
                      </strong>
                      <span className="text-[10px] text-slate-500">{exp.duration}</span>
                    </div>
                    <ul className="list-disc list-outside pl-4 space-y-0.5 text-slate-700">
                      {exp.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Achievements & Leadership */}
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-2">
                Honors, Achievements & Leadership
              </h2>
              <ul className="list-disc list-outside pl-4 space-y-1 text-[11px] text-slate-700">
                {resumeData.achievements.map((ach, idx) => (
                  <li key={idx}>{ach}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
