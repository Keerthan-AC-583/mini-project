import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  UserCheck,
  Star,
  Calendar,
  Clock,
  Video,
  FileText,
  Send,
  CheckCircle2,
  XCircle,
  X,
  ExternalLink,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CardSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';

export const MentorshipPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'mentors' | 'requests'>('mentors');
  const [mentors, setMentors] = useState<any[]>([]);
  const [requests, setRequests] = useState<{ outgoing: any[]; incoming: any[] }>({ outgoing: [], incoming: [] });
  const [loading, setLoading] = useState(true);

  // Booking modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState<any>(null);
  const [sessionType, setSessionType] = useState('MOCK_INTERVIEW');
  const [targetCompany, setTargetCompany] = useState('');
  const [targetRole, setTargetRole] = useState('Software Development Engineer');
  const [preferredDate, setPreferredDate] = useState('');
  const [booking, setBooking] = useState(false);

  const fetchMentorsAndRequests = async () => {
    try {
      setLoading(true);
      const [mentorsRes, requestsRes] = await Promise.all([
        api.get('/mentorship/mentors'),
        user ? api.get('/mentorship/my-requests') : Promise.resolve({ data: { success: true, data: { outgoing: [], incoming: [] } } }),
      ]);

      if (mentorsRes.data.success) {
        setMentors(mentorsRes.data.data);
      }
      if (requestsRes.data.success) {
        setRequests(requestsRes.data.data);
      }
    } catch {
      showToast('Could not load mentorship data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentorsAndRequests();
  }, [user]);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;

    try {
      setBooking(true);
      const res = await api.post('/mentorship/request', {
        mentorId: selectedMentor.id,
        type: sessionType,
        targetCompany: targetCompany || 'Top Tech Company',
        targetRole,
        preferredDate: preferredDate || undefined,
      });

      if (res.data.success) {
        showToast('Mentorship request dispatched! The mentor will confirm details.', 'success');
        setModalOpen(false);
        setActiveTab('requests');
        fetchMentorsAndRequests();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Booking request failed', 'error');
    } finally {
      setBooking(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string, meetingLink?: string) => {
    try {
      const res = await api.patch(`/mentorship/${id}/status`, { status, meetingLink });
      if (res.data.success) {
        showToast(`Session ${status.toLowerCase()} successfully!`, 'info');
        fetchMentorsAndRequests();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Update failed', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header section */}
      <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            1-on-1 Alumni Guidance & Viva Preparation
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100">
            Mock Interviews & Mentorship
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
            Schedule practice technical interviews, get your resume reviewed by alumni working at tier-1 product companies, and receive actionable viva feedback.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl self-start md:self-auto">
          <button
            onClick={() => setActiveTab('mentors')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'mentors'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
            }`}
          >
            Find a Mentor
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'requests'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
            }`}
          >
            My Sessions
            {(requests.outgoing.length > 0 || requests.incoming.length > 0) && (
              <span className="w-2 h-2 rounded-full bg-brand-500" />
            )}
          </button>
        </div>
      </div>

      {activeTab === 'mentors' ? (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mentors.map((mentor) => (
              <div
                key={mentor.id}
                className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 text-white font-bold text-lg flex items-center justify-center shadow-md shadow-brand-500/20">
                        {mentor.fullName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base leading-tight group-hover:text-brand-600 transition-colors">
                          {mentor.fullName}
                        </h3>
                        <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                          {mentor.department} Batch of {mentor.graduationYear}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{mentor.averageRating}</span>
                    </div>
                  </div>

                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-3 line-clamp-2">
                    {mentor.headline}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {mentor.skills.slice(0, 4).map((skill: string) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {mentor.sessionsCompleted} sessions mentored
                  </span>

                  <button
                    onClick={() => {
                      setSelectedMentor(mentor);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-colors shadow-sm"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Book 1:1 Session
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Requests & Sessions Tab */
        <div className="space-y-8">
          {/* Outgoing Requests */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-500" />
              Your Requested Sessions
            </h2>

            {requests.outgoing.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                You haven't requested any mentorship sessions yet. Select a mentor above to get started!
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {requests.outgoing.map((req) => (
                  <div key={req.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {req.type === 'RESUME_REVIEW' ? 'Resume Review' : 'Mock Interview'}
                        </span>
                        <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                          with {req.mentor?.profile?.fullName || 'Alumni Mentor'}
                        </h4>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block">
                        Targeting {req.targetCompany} • {req.targetRole}
                      </span>
                      {req.feedbackNotes && (
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-xl border border-amber-200/50 dark:border-amber-800/40">
                          <strong>Mentor Feedback:</strong> {req.feedbackNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {req.meetingLink && (
                        <a
                          href={req.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
                        >
                          <Video className="w-3.5 h-3.5" />
                          Join Call
                        </a>
                      )}
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          req.status === 'ACCEPTED'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : req.status === 'COMPLETED'
                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Incoming requests (for mentors/seniors) */}
          {requests.incoming.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-500" />
                Incoming Mentee Requests
              </h2>

              <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {requests.incoming.map((req) => (
                  <div key={req.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                        {req.mentee?.profile?.fullName || 'BMSCE Student'} ({req.mentee?.profile?.department})
                      </h4>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                        Targeting: {req.targetCompany} ({req.targetRole}) • CGPA: {req.mentee?.profile?.cgpa || 'N/A'}
                      </span>
                    </div>

                    {req.status === 'PENDING' ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateStatus(req.id, 'ACCEPTED', 'https://meet.google.com/bms-ce-demo')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Accept & Generate Meet Link
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(req.id, 'DECLINED')}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100"
                        >
                          Decline
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {req.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Book Session Modal */}
      {modalOpen && selectedMentor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 font-bold text-lg">
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  Book Session with {selectedMentor.fullName}
                </h3>
                <span className="text-xs text-slate-400">{selectedMentor.headline}</span>
              </div>
            </div>

            <form onSubmit={handleBookSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Session Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSessionType('MOCK_INTERVIEW')}
                    className={`p-3 rounded-xl border text-xs font-semibold transition-all ${
                      sessionType === 'MOCK_INTERVIEW'
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    Mock Technical Interview
                  </button>
                  <button
                    type="button"
                    onClick={() => setSessionType('RESUME_REVIEW')}
                    className={`p-3 rounded-xl border text-xs font-semibold transition-all ${
                      sessionType === 'RESUME_REVIEW'
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    Resume & Profile Review
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Company
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cisco, Microsoft, Goldman Sachs"
                  value={targetCompany}
                  onChange={(e) => setTargetCompany(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Job Role
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={booking}
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-md disabled:opacity-50"
                >
                  {booking ? 'Scheduling...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
