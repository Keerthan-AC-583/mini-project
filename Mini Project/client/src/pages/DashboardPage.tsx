import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Briefcase,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Calendar,
  Building2,
  ArrowRight,
  ShieldCheck,
  FileText,
  Award,
  ChevronRight,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { DashboardSkeleton } from '../components/common/LoadingSkeleton';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [prediction, setPrediction] = useState<any>(null);
  const [roadmapSummary, setRoadmapSummary] = useState<any>({ completed: 8, total: 32, percent: 25 });
  const [upcomingDrives, setUpcomingDrives] = useState<any[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Fetch placement prediction & readiness score
        const predRes = await api.get('/placements/predict-eligibility');
        if (predRes.data.success) {
          setPrediction(predRes.data.data);
        }

        // Fetch roadmap topics count
        const rmRes = await api.get('/roadmaps/core-bmsce');
        if (rmRes.data.success && rmRes.data.data.semesters) {
          let totalTopics = 0;
          let completedTopics = 0;
          rmRes.data.data.semesters.forEach((sem: any) => {
            sem.topics?.forEach((top: any) => {
              totalTopics++;
              if (top.completed) completedTopics++;
            });
          });
          setRoadmapSummary({
            completed: completedTopics,
            total: totalTopics || 32,
            percent: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 25,
          });
        }
      } catch (err) {
        console.warn('Dashboard fetch notice:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

    // Sample upcoming campus drives
    setUpcomingDrives([
      {
        company: 'Microsoft',
        role: 'Software Engineer (SDE 1)',
        date: 'Nov 18, 2026',
        package: '48.0 LPA',
        status: 'Registrations Open',
        type: 'On-Campus Drive',
      },
      {
        company: 'Cisco Systems',
        role: 'Associate Cloud Engineer',
        date: 'Nov 24, 2026',
        package: '24.0 LPA',
        status: 'OA Test Date Confirmed',
        type: 'On-Campus Drive',
      },
      {
        company: 'Goldman Sachs',
        role: 'Summer Analyst 2027',
        date: 'Dec 02, 2026',
        package: '₹1,25,000 / mo',
        status: 'Shortlist Announced',
        type: 'Internship Drive',
      },
    ]);
  }, [user]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const readinessScore = prediction?.readinessScore || 78;
  const scoreTier = prediction?.scoreTier || 'Core Product Ready (8 - 14 LPA)';

  // Calculate SVG Circle circumference
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (roadmapSummary.percent / 100) * circumference;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 page-perspective">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-navy-900 via-navy-800 to-brand-900 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden card-3d shimmer-effect animate-3d-in">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-repeat pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-semibold mb-3 border border-brand-400/30">
            <Sparkles className="w-3.5 h-3.5" />
            BMSCE Student Career Command Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.fullName || 'BMSCE Student'}!
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Track your semester roadmap milestones, predict campus recruitment eligibility, connect with alumni mentors, and request verified referrals.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/resume-builder"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/20 transition-all hover:scale-[1.02] btn-3d"
            >
              <FileText className="w-4 h-4" />
              Build BMSCE Resume
            </Link>
            <Link
              to="/mentorship"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm border border-white/10 transition-all"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              Book Mock Interview
            </Link>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm border border-white/10 transition-all"
            >
              <Briefcase className="w-4 h-4 text-emerald-300" />
              Senior Referral Board
            </Link>
          </div>
        </div>
      </div>

      {/* Main Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Roadmap Progress Ring */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/80 shadow-sm flex flex-col justify-between card-3d animate-3d-in delay-100 glass-card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 flex items-center justify-center text-brand-600 dark:text-brand-400">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Roadmap Milestones</h3>
                <span className="text-xs text-slate-400">Semester 1-8 Academic Track</span>
              </div>
            </div>
            <Link to="/roadmaps" className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-semibold flex items-center">
              View <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>

          <div className="flex items-center justify-around py-4">
            {/* Circular Progress Ring */}
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  className="stroke-slate-100 dark:stroke-slate-700 fill-none"
                  strokeWidth="10"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  className="stroke-brand-500 fill-none transition-all duration-1000 ease-out"
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-slate-800 dark:text-slate-100">{roadmapSummary.percent}%</span>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Completed</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">{roadmapSummary.completed} Topics Mastered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="text-slate-400">{roadmapSummary.total - roadmapSummary.completed} Topics Remaining</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            💡 Completing 4 more System Design and DSA topics will raise your Marquee company readiness by 14%.
          </p>
        </div>

        {/* Card 2: Placement Readiness Score */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/80 shadow-sm flex flex-col justify-between card-3d animate-3d-in delay-100 glass-card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Placement Readiness</h3>
                <span className="text-xs text-slate-400">AI Eligibility Predictor</span>
              </div>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Verified
            </span>
          </div>

          <div className="my-auto py-2">
            <div className="flex items-baseline justify-between mb-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold text-emerald-600 dark:text-emerald-400">{readinessScore}</span>
                <span className="text-sm font-semibold text-slate-400">/ 100</span>
              </div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 text-right">
                {scoreTier}
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-700"
                style={{ width: `${readinessScore}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                <span className="block text-[10px] text-slate-400 uppercase font-semibold">CGPA</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{prediction?.student?.cgpa || 7.5}</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                <span className="block text-[10px] text-slate-400 uppercase font-semibold">Skills</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{prediction?.student?.skillsCount || 6}+</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                <span className="block text-[10px] text-slate-400 uppercase font-semibold">Matched</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{prediction?.companyMatches?.length || 10} Corps</span>
              </div>
            </div>
          </div>

          <Link
            to="/companies"
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold flex items-center justify-center mt-2"
          >
            Explore Matched Company Blueprints <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        {/* Card 3: Quick Action & Interview Prep */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/80 shadow-sm flex flex-col justify-between card-3d animate-3d-in delay-100 glass-card">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Prep Recommendations</h3>
              <span className="text-xs text-slate-400">Targeting 20+ LPA Packages</span>
            </div>
          </div>

          <div className="space-y-2.5 my-auto">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Top High-Impact Skills to Acquire:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(prediction?.recommendedSkillsToAcquire || ['Docker', 'System Design', 'Redis', 'Kafka', 'Dynamic Programming']).map((skill: string) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-700/40 badge-3d"
                >
                  +{skill}
                </span>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Compare Company Packages:</span>
              <Link to="/companies/compare" className="text-brand-600 dark:text-brand-400 font-semibold hover:underline">
                Comparison Matrix →
              </Link>
            </div>
          </div>

          <Link
            to="/companies"
            className="w-full text-center py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors mt-2"
          >
            Review Interview Question Bank
          </Link>
        </div>
      </div>

      {/* Two Column Layout: Upcoming Campus Drives & Suggested Companies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Column 1: Upcoming Placement Drives & Deadlines */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700/80 shadow-sm card-3d animate-3d-in delay-200 glass-card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-brand-500" />
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Upcoming BMSCE Campus Drives
              </h2>
            </div>
            <Link to="/placements" className="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline">
              All Records
            </Link>
          </div>

          <div className="space-y-4">
            {upcomingDrives.map((drive, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 transition-all hover:border-brand-200 dark:hover:border-brand-800 table-row-3d"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 font-black text-sm flex items-center justify-center shrink-0">
                    {drive.company.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                      {drive.company}
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        {drive.package}
                      </span>
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                      {drive.role} • {drive.type}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                    {drive.date}
                  </span>
                  <span className="text-[11px] text-brand-600 dark:text-brand-400 font-medium">
                    {drive.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Suggested Companies Matched to Your Branch */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700/80 shadow-sm card-3d animate-3d-in delay-300 glass-card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-emerald-500" />
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Matched Recruiter Blueprints
              </h2>
            </div>
            <Link to="/companies/compare" className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
              Compare 1-on-1
            </Link>
          </div>

          <div className="space-y-4">
            {(prediction?.companyMatches?.slice(0, 3) || []).map((comp: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 table-row-3d"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                      {comp.companyName}
                    </h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-300 font-semibold">
                      {Math.round(comp.annualCtc / 100000)} LPA
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                    {comp.jobRole} • Cutoff CGPA: {comp.cutoffCgpa}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 block">
                      {comp.overallMatch}% Match
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {comp.status}
                    </span>
                  </div>
                  <Link
                    to={`/companies`}
                    className="p-2 rounded-lg bg-slate-200/60 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
