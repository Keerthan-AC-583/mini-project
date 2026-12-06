import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  ExternalLink,
  CheckCircle2,
  Code2,
  Database,
  Layers,
  Brain,
  Terminal,
  HelpCircle,
  Plus,
  ThumbsUp,
  Building2,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import { LearningResource, InterviewQuestion } from '../types';
import { AddQuestionModal } from '../components/resources/AddQuestionModal';
import { useAuth } from '../context/AuthContext';

export const ResourcesPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'resources' | 'questions'>('resources');

  // Learning resources state
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);
  const [resourceSearch, setResourceSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  // Interview questions state
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [questionSearch, setQuestionSearch] = useState('');
  const [questionTopic, setQuestionTopic] = useState('ALL');
  const [questionDifficulty, setQuestionDifficulty] = useState('ALL');
  const [isAddQuestionOpen, setIsAddQuestionOpen] = useState(false);

  const fetchResources = async () => {
    setLoadingResources(true);
    try {
      const params: any = {};
      if (activeCategory !== 'ALL') params.category = activeCategory;
      if (resourceSearch.trim()) params.search = resourceSearch.trim();

      const res = await api.get('/resources', { params });
      if (res.data.success) {
        setResources(res.data.data);
      }
    } catch {
      // Ignore
    } finally {
      setLoadingResources(false);
    }
  };

  const fetchQuestions = async () => {
    setLoadingQuestions(true);
    try {
      const params: any = {};
      if (questionTopic !== 'ALL') params.topic = questionTopic;
      if (questionDifficulty !== 'ALL') params.difficulty = questionDifficulty;
      if (questionSearch.trim()) params.search = questionSearch.trim();

      const res = await api.get('/questions', { params });
      if (res.data.success) {
        setQuestions(res.data.data);
      }
    } catch {
      // Ignore
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'resources') {
      fetchResources();
    } else {
      fetchQuestions();
    }
  }, [activeTab, activeCategory, questionTopic, questionDifficulty]);

  const handleResourceSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchResources();
  };

  const handleQuestionSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchQuestions();
  };

  const handleUpvote = async (id: string) => {
    try {
      const res = await api.post(`/questions/${id}/upvote`);
      if (res.data.success) {
        setQuestions((prev) =>
          prev.map((q) => (q.id === id ? { ...q, upvotes: res.data.upvotes } : q))
        );
      }
    } catch {
      // Ignore
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'DSA':
        return Code2;
      case 'Core CS':
        return Database;
      case 'System Design':
        return Layers;
      case 'Machine Learning':
        return Brain;
      default:
        return Terminal;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Title & Navigation Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-extrabold text-2xl text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            BMSCE Technical Preparation Hub
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Curated curriculums, interview experiences, and real company interview questions asked to BMSCE students.
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center gap-2 bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('resources')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'resources'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Curriculums & Notes
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'questions'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Interview Question Bank
          </button>
        </div>
      </div>

      {/* TAB 1: CURATED RESOURCES */}
      {activeTab === 'resources' && (
        <>
          {/* Filter & Search */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs mb-6 space-y-3">
            <form onSubmit={handleResourceSearchSubmit} className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search resources by title, topic, or tag..."
                value={resourceSearch}
                onChange={(e) => setResourceSearch(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 dark:bg-slate-800 dark:text-white"
              />
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {[
                { id: 'ALL', label: 'All Curriculums' },
                { id: 'DSA', label: 'Data Structures & Algorithms' },
                { id: 'Core CS', label: 'Core CS (OS, DBMS, Networks)' },
                { id: 'System Design', label: 'System Design (HLD & LLD)' },
                { id: 'Web Development', label: 'Full Stack & APIs' },
                { id: 'Machine Learning', label: 'Machine Learning & AI' },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveCategory(c.id)}
                  className={`px-3 py-1.5 rounded-full font-semibold shrink-0 transition-all ${
                    activeCategory === c.id
                      ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Resources Cards Grid */}
          {loadingResources ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-xs text-slate-400">
              Loading learning resources...
            </div>
          ) : resources.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-xs text-slate-500">
              No resources found in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {resources.map((res) => {
                const Icon = getCategoryIcon(res.category);
                return (
                  <div
                    key={res.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800 flex items-center gap-1">
                          <Icon className="w-3 h-3" />
                          {res.category}
                        </span>
                        {res.isOfficialCollegeResource && (
                          <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> BMSCE Syllabus
                          </span>
                        )}
                      </div>

                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-1.5 leading-snug">
                        {res.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                        {res.description}
                      </p>

                      {/* Tags */}
                      {res.tags && res.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-4">
                          {res.tags.map((t: string, idx: number) => (
                            <span
                              key={idx}
                              className="text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-semibold uppercase">{res.resourceType}</span>
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white font-bold text-xs transition-all border border-indigo-200 dark:border-indigo-800 hover:border-indigo-600"
                      >
                        <span>Open Resource</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: INTERVIEW QUESTION BANK */}
      {activeTab === 'questions' && (
        <div className="space-y-6">
          {/* Header Bar with Share Question Button */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  BMSCE On-Campus & Off-Campus Interview Questions
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real technical and system design questions recorded in <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded font-mono text-[11px]">interview_questions.csv</code>.
                </p>
              </div>

              {user && (
                <button
                  onClick={() => setIsAddQuestionOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  <Plus className="w-4 h-4" />
                  Share Interview Question
                </button>
              )}
            </div>

            {/* Filter and Search controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <form onSubmit={handleQuestionSearchSubmit} className="relative sm:col-span-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search company or question..."
                  value={questionSearch}
                  onChange={(e) => setQuestionSearch(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 dark:bg-slate-800 dark:text-white"
                />
              </form>

              <div>
                <select
                  value={questionTopic}
                  onChange={(e) => setQuestionTopic(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 dark:text-white"
                >
                  <option value="ALL">All Topics</option>
                  <option value="DSA">DSA</option>
                  <option value="Core CS">Core CS</option>
                  <option value="System Design">System Design</option>
                  <option value="Web/Cloud">Web / Cloud</option>
                  <option value="AI/ML">AI / ML</option>
                  <option value="Behavioral">Behavioral</option>
                </select>
              </div>

              <div>
                <select
                  value={questionDifficulty}
                  onChange={(e) => setQuestionDifficulty(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 dark:text-white"
                >
                  <option value="ALL">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
          </div>

          {/* Question List */}
          {loadingQuestions ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-xs text-slate-400">
              Loading questions from dataset...
            </div>
          ) : questions.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-xs text-slate-500">
              No interview questions found. Be the first to share one!
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4" />
                        {q.companyName}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {q.jobRole}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {q.roundName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {q.topic}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          q.difficulty === 'Easy'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : q.difficulty === 'Medium'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-2">
                    {q.questionTitle}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed mb-4">
                    {q.questionDetails}
                  </p>

                  {q.suggestedApproach && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 mb-3">
                      <span className="font-bold text-slate-900 dark:text-white">Approach / Key Concept: </span>
                      {q.suggestedApproach}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="text-[11px] text-slate-400">
                      Shared by <span className="font-semibold text-slate-600 dark:text-slate-300">{q.peerAuthorName}</span>
                    </div>

                    <button
                      onClick={() => handleUpvote(q.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-semibold transition"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{q.upvotes || 0} Helpful</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Modal */}
          <AddQuestionModal
            isOpen={isAddQuestionOpen}
            onClose={() => setIsAddQuestionOpen(false)}
            onQuestionAdded={fetchQuestions}
          />
        </div>
      )}
    </div>
  );
};
export default ResourcesPage;
