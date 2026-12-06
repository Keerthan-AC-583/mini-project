import React, { useState, useEffect, useCallback } from 'react';
import {
  User as UserIcon,
  Edit3,
  Github,
  Linkedin,
  Globe,
  GraduationCap,
  ShieldCheck,
  CheckCircle,
  X,
  Plus,
  Save,
  Award,
  Briefcase,
  BookOpen,
  Star,
  FileText,
  ExternalLink,
  Copy,
  Share2,
  Download,
  ThumbsUp,
  Trash2,
  Twitter,
  MapPin,
  Calendar,
  Eye,
  EyeOff,
  Zap,
  Users,
  Handshake,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import {
  ProfileProject,
  ProfileExperience,
  ProfileCertification,
  ProfileAchievement,
  ProfilePublication,
  SkillEndorsementGroup,
} from '../types';

// ─── Helper ─────────────────────────────────────────────────────────────────
const formatDate = (d?: string | null) => {
  if (!d) return '';
  const [y, m] = d.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[parseInt(m) - 1] ?? ''} ${y}`;
};

const EXP_TYPES: Record<string, string> = {
  INTERNSHIP: 'Internship',
  FULL_TIME: 'Full-Time',
  PART_TIME: 'Part-Time',
  FREELANCE: 'Freelance',
  VOLUNTEER: 'Volunteer',
};

// ─── Completeness Bar ────────────────────────────────────────────────────────
const CompletenessBar: React.FC<{ score: number; nudges: string[] }> = ({ score, nudges }) => {
  const color = score >= 90 ? 'bg-emerald-500' : score >= 70 ? 'bg-brand-500' : score >= 50 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="font-bold text-slate-900 text-sm">Profile Strength</span>
        <span className={`font-black text-lg ${score >= 90 ? 'text-emerald-600' : score >= 70 ? 'text-brand-600' : 'text-amber-600'}`}>{score}%</span>
      </div>
      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden mb-3">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${score}%` }} />
      </div>
      {nudges.length > 0 && (
        <div className="space-y-1.5">
          {nudges.map((n, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-600">
              <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{n}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Open Status Badge ───────────────────────────────────────────────────────
const StatusBadge: React.FC<{ label: string; icon: React.ReactNode; color: string }> = ({ label, icon, color }) => (
  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${color}`}>
    {icon}{label}
  </span>
);

// ─── Section Wrapper ─────────────────────────────────────────────────────────
const Section: React.FC<{ title: string; icon: React.ReactNode; onAdd?: () => void; children: React.ReactNode }> = ({
  title, icon, onAdd, children,
}) => (
  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6">
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <span className="text-brand-600">{icon}</span>
        <h2 className="font-bold text-slate-900">{title}</h2>
      </div>
      {onAdd && (
        <button onClick={onAdd} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-600 transition-colors">
          <Plus className="w-4 h-4" />
        </button>
      )}
    </div>
    {children}
  </div>
);

// ─── Modal Wrapper ───────────────────────────────────────────────────────────
const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
        <h3 className="font-bold text-slate-900">{title}</h3>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><X className="w-4 h-4" /></button>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  </div>
);

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
    {children}
  </div>
);

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input {...props} className={`w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-1 focus:ring-brand-500 focus:border-brand-500 outline-none ${props.className ?? ''}`} />
);

const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => (
  <textarea {...props} className={`w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-1 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none ${props.className ?? ''}`} />
);

const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = (props) => (
  <select {...props} className={`w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-1 focus:ring-brand-500 outline-none bg-white ${props.className ?? ''}`} />
);

// ─── Main Component ──────────────────────────────────────────────────────────
export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [projectModal, setProjectModal] = useState<{ open: boolean; editing?: ProfileProject }>({ open: false });
  const [expModal, setExpModal] = useState<{ open: boolean; editing?: ProfileExperience }>({ open: false });
  const [certModal, setCertModal] = useState<{ open: boolean; editing?: ProfileCertification }>({ open: false });
  const [achModal, setAchModal] = useState<{ open: boolean; editing?: ProfileAchievement }>({ open: false });
  const [pubModal, setPubModal] = useState<{ open: boolean; editing?: ProfilePublication }>({ open: false });

  const fetchProfile = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get(`/students/${user.id}`);
      setProfileData(res.data.student);
    } catch {
      showToast('Failed to load profile', 'error');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const shareUrl = profileData?.collegeId
    ? `${window.location.origin}/u/${profileData.collegeId.toLowerCase()}`
    : null;

  const handleCopyLink = () => {
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
      showToast('Profile link copied!', 'success');
    }
  };

  const handleExportToResume = () => {
    window.location.href = '/resume-builder';
    showToast('Opening ATS Resume Builder with your profile data…', 'info');
  };

  // ── Edit Core Profile ──
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: '', headline: '', bio: '', department: 'CSE',
    currentSemester: 6, graduationYear: 2026, skills: [] as string[], newSkill: '',
    githubUrl: '', linkedinUrl: '', portfolioUrl: '', twitterUrl: '',
    isPublicProfile: true, privacyMode: 'COLLEGE_ONLY' as 'COLLEGE_ONLY' | 'PUBLIC',
    openToWork: false, openToMentor: false, isHiring: false,
  });

  useEffect(() => {
    if (profileData) {
      setForm({
        fullName: profileData.fullName || '',
        headline: profileData.headline || '',
        bio: profileData.bio || '',
        department: profileData.department || 'CSE',
        currentSemester: profileData.currentSemester || 6,
        graduationYear: profileData.graduationYear || 2026,
        skills: profileData.skills || [],
        newSkill: '',
        githubUrl: profileData.githubUrl || '',
        linkedinUrl: profileData.linkedinUrl || '',
        portfolioUrl: profileData.portfolioUrl || '',
        twitterUrl: profileData.twitterUrl || '',
        isPublicProfile: profileData.isPublicProfile !== false,
        privacyMode: profileData.privacyMode || 'COLLEGE_ONLY',
        openToWork: profileData.openToWork || false,
        openToMentor: profileData.openToMentor || false,
        isHiring: profileData.isHiring || false,
      });
    }
  }, [profileData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      await api.patch(`/students/${user.id}`, {
        fullName: form.fullName, headline: form.headline, bio: form.bio,
        department: form.department, currentSemester: Number(form.currentSemester),
        graduationYear: Number(form.graduationYear), skills: form.skills,
        githubUrl: form.githubUrl, linkedinUrl: form.linkedinUrl,
        portfolioUrl: form.portfolioUrl, twitterUrl: form.twitterUrl,
        isPublicProfile: form.isPublicProfile, privacyMode: form.privacyMode,
        openToWork: form.openToWork, openToMentor: form.openToMentor, isHiring: form.isHiring,
      });
      showToast('Profile updated!', 'success');
      await refreshUser();
      await fetchProfile();
      setEditModalOpen(false);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to update profile', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Projects ──
  const [projForm, setProjForm] = useState({ title: '', description: '', techStack: [] as string[], newTech: '', githubUrl: '', demoUrl: '', startDate: '', endDate: '', isOngoing: false });
  const resetProjForm = () => setProjForm({ title: '', description: '', techStack: [], newTech: '', githubUrl: '', demoUrl: '', startDate: '', endDate: '', isOngoing: false });

  useEffect(() => {
    if (projectModal.editing) {
      const p = projectModal.editing;
      setProjForm({ title: p.title, description: p.description, techStack: [...p.techStack], newTech: '', githubUrl: p.githubUrl || '', demoUrl: p.demoUrl || '', startDate: p.startDate || '', endDate: p.endDate || '', isOngoing: p.isOngoing });
    } else resetProjForm();
  }, [projectModal]);

  const handleSaveProject = async () => {
    if (!user) return;
    try {
      const payload = { title: projForm.title, description: projForm.description, techStack: projForm.techStack, githubUrl: projForm.githubUrl, demoUrl: projForm.demoUrl, startDate: projForm.startDate, endDate: projForm.isOngoing ? undefined : projForm.endDate, isOngoing: projForm.isOngoing };
      if (projectModal.editing) {
        await api.patch(`/students/${user.id}/projects/${projectModal.editing.id}`, payload);
        showToast('Project updated!', 'success');
      } else {
        await api.post(`/students/${user.id}/projects`, payload);
        showToast('Project added!', 'success');
      }
      await fetchProfile();
      setProjectModal({ open: false });
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to save project', 'error');
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!user || !confirm('Delete this project?')) return;
    await api.delete(`/students/${user.id}/projects/${id}`);
    showToast('Project deleted', 'success');
    await fetchProfile();
  };

  // ── Experience ──
  const [expForm, setExpForm] = useState({ type: 'INTERNSHIP' as ProfileExperience['type'], title: '', companyName: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '', skills: [] as string[], newSkill: '' });
  const resetExpForm = () => setExpForm({ type: 'INTERNSHIP', title: '', companyName: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '', skills: [], newSkill: '' });

  useEffect(() => {
    if (expModal.editing) {
      const e = expModal.editing;
      setExpForm({ type: e.type, title: e.title, companyName: e.companyName, location: e.location || '', startDate: e.startDate, endDate: e.endDate || '', isCurrent: e.isCurrent, description: e.description || '', skills: [...e.skills], newSkill: '' });
    } else resetExpForm();
  }, [expModal]);

  const handleSaveExp = async () => {
    if (!user) return;
    try {
      const payload = { type: expForm.type, title: expForm.title, companyName: expForm.companyName, location: expForm.location, startDate: expForm.startDate, endDate: expForm.isCurrent ? undefined : expForm.endDate, isCurrent: expForm.isCurrent, description: expForm.description, skills: expForm.skills };
      if (expModal.editing) {
        await api.patch(`/students/${user.id}/experience/${expModal.editing.id}`, payload);
        showToast('Experience updated!', 'success');
      } else {
        await api.post(`/students/${user.id}/experience`, payload);
        showToast('Experience added!', 'success');
      }
      await fetchProfile();
      setExpModal({ open: false });
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to save experience', 'error');
    }
  };

  const handleDeleteExp = async (id: string) => {
    if (!user || !confirm('Delete this experience?')) return;
    await api.delete(`/students/${user.id}/experience/${id}`);
    showToast('Experience deleted', 'success');
    await fetchProfile();
  };

  // ── Certifications ──
  const [certForm, setCertForm] = useState({ name: '', issuingOrg: '', issueDate: '', expiryDate: '', credentialId: '', credentialUrl: '' });
  const resetCertForm = () => setCertForm({ name: '', issuingOrg: '', issueDate: '', expiryDate: '', credentialId: '', credentialUrl: '' });

  useEffect(() => {
    if (certModal.editing) {
      const c = certModal.editing;
      setCertForm({ name: c.name, issuingOrg: c.issuingOrg, issueDate: c.issueDate || '', expiryDate: c.expiryDate || '', credentialId: c.credentialId || '', credentialUrl: c.credentialUrl || '' });
    } else resetCertForm();
  }, [certModal]);

  const handleSaveCert = async () => {
    if (!user) return;
    try {
      if (certModal.editing) {
        await api.patch(`/students/${user.id}/certifications/${certModal.editing.id}`, certForm);
        showToast('Certification updated!', 'success');
      } else {
        await api.post(`/students/${user.id}/certifications`, certForm);
        showToast('Certification added!', 'success');
      }
      await fetchProfile();
      setCertModal({ open: false });
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to save', 'error');
    }
  };

  const handleDeleteCert = async (id: string) => {
    if (!user || !confirm('Delete this certification?')) return;
    await api.delete(`/students/${user.id}/certifications/${id}`);
    showToast('Deleted', 'success');
    await fetchProfile();
  };

  // ── Achievements ──
  const [achForm, setAchForm] = useState({ title: '', issuer: '', date: '', description: '', url: '' });
  const resetAchForm = () => setAchForm({ title: '', issuer: '', date: '', description: '', url: '' });

  useEffect(() => {
    if (achModal.editing) {
      const a = achModal.editing;
      setAchForm({ title: a.title, issuer: a.issuer || '', date: a.date || '', description: a.description || '', url: a.url || '' });
    } else resetAchForm();
  }, [achModal]);

  const handleSaveAch = async () => {
    if (!user) return;
    try {
      if (achModal.editing) {
        await api.patch(`/students/${user.id}/achievements/${achModal.editing.id}`, achForm);
        showToast('Achievement updated!', 'success');
      } else {
        await api.post(`/students/${user.id}/achievements`, achForm);
        showToast('Achievement added!', 'success');
      }
      await fetchProfile();
      setAchModal({ open: false });
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to save', 'error');
    }
  };

  const handleDeleteAch = async (id: string) => {
    if (!user || !confirm('Delete this achievement?')) return;
    await api.delete(`/students/${user.id}/achievements/${id}`);
    showToast('Deleted', 'success');
    await fetchProfile();
  };

  // ── Publications ──
  const [pubForm, setPubForm] = useState({ title: '', publisher: '', publicationDate: '', url: '', doi: '', description: '', authors: '' });
  const resetPubForm = () => setPubForm({ title: '', publisher: '', publicationDate: '', url: '', doi: '', description: '', authors: '' });

  useEffect(() => {
    if (pubModal.editing) {
      const p = pubModal.editing;
      setPubForm({ title: p.title, publisher: p.publisher || '', publicationDate: p.publicationDate || '', url: p.url || '', doi: p.doi || '', description: p.description || '', authors: p.authors || '' });
    } else resetPubForm();
  }, [pubModal]);

  const handleSavePub = async () => {
    if (!user) return;
    try {
      if (pubModal.editing) {
        await api.patch(`/students/${user.id}/publications/${pubModal.editing.id}`, pubForm);
        showToast('Publication updated!', 'success');
      } else {
        await api.post(`/students/${user.id}/publications`, pubForm);
        showToast('Publication added!', 'success');
      }
      await fetchProfile();
      setPubModal({ open: false });
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to save', 'error');
    }
  };

  const handleDeletePub = async (id: string) => {
    if (!user || !confirm('Delete this publication?')) return;
    await api.delete(`/students/${user.id}/publications/${id}`);
    showToast('Deleted', 'success');
    await fetchProfile();
  };

  if (!user) return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500 text-sm">Please sign in to view your profile.</div>;
  if (loading) return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-500 text-sm">Loading profile…</div>;
  if (!profileData) return null;

  const pd = profileData;
  const endorsements: Record<string, SkillEndorsementGroup> = pd.endorsementsBySkill || {};

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      {/* ── Profile Header ── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="h-36 bg-gradient-to-r from-navy-950 via-navy-900 to-brand-800 relative">
          <div className="absolute right-4 top-4 text-xs font-bold text-white/80 bg-black/20 px-3 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-400" />
            BMSCE College-Verified Profile
          </div>
        </div>

        <div className="p-6 sm:p-8 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 mb-5">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-tr from-brand-700 to-brand-500 text-white font-black text-4xl flex items-center justify-center border-4 border-white shadow-xl shrink-0">
              {pd.fullName?.charAt(0) || 'U'}
            </div>
            <div className="flex flex-wrap gap-2 self-start sm:self-auto">
              {/* Share & Export */}
              {shareUrl && (
                <button onClick={handleCopyLink} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors">
                  <Copy className="w-3.5 h-3.5" /><span>Copy Link</span>
                </button>
              )}
              <button onClick={handleExportToResume} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors">
                <Download className="w-3.5 h-3.5" /><span>Export to Resume</span>
              </button>
              <button onClick={() => setEditModalOpen(true)} className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-2 transition-colors">
                <Edit3 className="w-4 h-4" /><span>Edit Profile</span>
              </button>
            </div>
          </div>

          {/* Name & Meta */}
          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-extrabold text-2xl text-slate-900">{pd.fullName}</h1>
              {pd.isPublicProfile ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                  <Eye className="w-3 h-3" />{pd.privacyMode === 'PUBLIC' ? 'Public' : 'College Network'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full font-bold">
                  <EyeOff className="w-3 h-3" />Private
                </span>
              )}
            </div>
            {pd.headline && <p className="text-slate-600 font-medium">{pd.headline}</p>}
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <span className="flex items-center gap-1"><GraduationCap className="w-4 h-4" />{pd.department} · Sem {pd.currentSemester} · Class of {pd.graduationYear}</span>
              {pd.collegeId && <span className="font-mono text-xs text-slate-400">{pd.collegeId}</span>}
            </div>

            {/* Open Status Flags */}
            <div className="flex flex-wrap gap-2 mt-3">
              {pd.openToWork && <StatusBadge label="Open to Work" icon={<Briefcase className="w-3.5 h-3.5" />} color="bg-green-50 text-green-700 border-green-200" />}
              {pd.openToMentor && <StatusBadge label="Open to Mentor" icon={<Users className="w-3.5 h-3.5" />} color="bg-blue-50 text-blue-700 border-blue-200" />}
              {pd.isHiring && <StatusBadge label="Hiring" icon={<Handshake className="w-3.5 h-3.5" />} color="bg-purple-50 text-purple-700 border-purple-200" />}
            </div>

            {/* Social Links */}
            <div className="flex flex-wrap gap-3 mt-3">
              {pd.githubUrl && <a href={pd.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-medium transition-colors"><Github className="w-4 h-4" />GitHub</a>}
              {pd.linkedinUrl && <a href={pd.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-blue-700 font-medium transition-colors"><Linkedin className="w-4 h-4" />LinkedIn</a>}
              {pd.portfolioUrl && <a href={pd.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-brand-600 font-medium transition-colors"><Globe className="w-4 h-4" />Portfolio</a>}
              {pd.twitterUrl && <a href={pd.twitterUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-sky-500 font-medium transition-colors"><Twitter className="w-4 h-4" />Twitter</a>}
            </div>

            {/* Shareable URL */}
            {shareUrl && (
              <div className="mt-3 inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <Share2 className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs text-slate-500 font-mono">{shareUrl}</span>
                <button onClick={handleCopyLink} className="text-brand-600 hover:text-brand-700 text-xs font-bold">Copy</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column */}
        <div className="space-y-5">
          {/* Completeness Meter */}
          {pd.completenessNudges && (
            <CompletenessBar score={pd.completenessScore ?? 0} nudges={pd.completenessNudges} />
          )}

          {/* About */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
            <h2 className="font-bold text-slate-900 mb-2 flex items-center gap-2"><UserIcon className="w-4 h-4 text-brand-600" />About</h2>
            {pd.bio ? (
              <p className="text-slate-600 text-sm leading-relaxed">{pd.bio}</p>
            ) : (
              <p className="text-slate-400 text-sm italic">No bio yet. <button onClick={() => setEditModalOpen(true)} className="text-brand-600 hover:underline">Add one</button></p>
            )}
          </div>

          {/* Skills with Endorsements */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
            <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2"><Star className="w-4 h-4 text-brand-600" />Skills & Endorsements</h2>
            {pd.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {pd.skills.map((skill: string) => {
                  const endorsement = endorsements[skill];
                  return (
                    <div key={skill} className="group relative">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        endorsement && endorsement.count > 0
                          ? 'bg-brand-50 text-brand-800 border-brand-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}>
                        {skill}
                        {endorsement && endorsement.count > 0 && (
                          <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                            endorsement.weight > endorsement.count
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-brand-100 text-brand-700'
                          }`}>
                            <ThumbsUp className="w-2.5 h-2.5" />
                            {endorsement.count}
                            {endorsement.weight > endorsement.count && <span title="Includes verified alumni endorsements">★</span>}
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-slate-400 text-sm italic">No skills added yet.</p>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Projects */}
          <Section title="Projects" icon={<Github className="w-4 h-4" />} onAdd={() => setProjectModal({ open: true })}>
            {pd.projects?.length > 0 ? (
              <div className="space-y-4">
                {pd.projects.map((proj: ProfileProject) => (
                  <div key={proj.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 group">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm">{proj.title}</h3>
                        <p className="text-slate-600 text-xs mt-1 leading-relaxed">{proj.description}</p>
                        {proj.techStack?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {proj.techStack.map((t: string, i: number) => (
                              <span key={i} className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[11px] font-medium">{t}</span>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-3 mt-2">
                          {proj.githubUrl && <a href={proj.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-medium"><Github className="w-3.5 h-3.5" />GitHub</a>}
                          {proj.demoUrl && <a href={proj.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 font-medium"><ExternalLink className="w-3.5 h-3.5" />Live Demo</a>}
                        </div>
                        {(proj.startDate || proj.isOngoing) && (
                          <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(proj.startDate)}{proj.isOngoing ? ' – Present' : proj.endDate ? ` – ${formatDate(proj.endDate)}` : ''}</p>
                        )}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => setProjectModal({ open: true, editing: proj })} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDeleteProject(proj.id)} className="p-1.5 rounded-lg hover:bg-rose-100 text-slate-500 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-sm italic">No projects yet. <button onClick={() => setProjectModal({ open: true })} className="text-brand-600 hover:underline">Add your first project</button></p>
            )}
          </Section>

          {/* Experience */}
          <Section title="Experience & Internships" icon={<Briefcase className="w-4 h-4" />} onAdd={() => setExpModal({ open: true })}>
            {pd.experiences?.length > 0 ? (
              <div className="space-y-4">
                {pd.experiences.map((exp: ProfileExperience) => (
                  <div key={exp.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 group">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-slate-900 text-sm">{exp.title}</h3>
                          <span className="text-[11px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">{EXP_TYPES[exp.type] || exp.type}</span>
                        </div>
                        <p className="text-sm text-slate-600 font-medium mt-0.5">{exp.companyName}</p>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                          {exp.location && <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{exp.location}</span>}
                          <span className="flex items-center gap-0.5"><Calendar className="w-3 h-3" />{formatDate(exp.startDate)} – {exp.isCurrent ? 'Present' : formatDate(exp.endDate)}</span>
                        </div>
                        {exp.description && <p className="text-xs text-slate-600 mt-2 leading-relaxed">{exp.description}</p>}
                        {exp.skills?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {exp.skills.map((s: string, i: number) => <span key={i} className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[11px] font-medium">{s}</span>)}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => setExpModal({ open: true, editing: exp })} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDeleteExp(exp.id)} className="p-1.5 rounded-lg hover:bg-rose-100 text-slate-500 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-sm italic">No experience added yet.</p>
            )}
          </Section>

          {/* Education (derived from profile) */}
          <Section title="Education" icon={<GraduationCap className="w-4 h-4" />}>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <h3 className="font-bold text-slate-900 text-sm">BMS College of Engineering</h3>
              <p className="text-slate-600 text-sm mt-0.5">B.E. {pd.department} · Class of {pd.graduationYear}</p>
              <p className="text-[11px] text-slate-400 mt-1">Semester {pd.currentSemester} of 8 · Bengaluru, Karnataka</p>
            </div>
          </Section>

          {/* Certifications */}
          <Section title="Certifications" icon={<Award className="w-4 h-4" />} onAdd={() => setCertModal({ open: true })}>
            {pd.certifications?.length > 0 ? (
              <div className="space-y-3">
                {pd.certifications.map((cert: ProfileCertification) => (
                  <div key={cert.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 group">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm">{cert.name}</h3>
                        <p className="text-sm text-slate-600 mt-0.5">{cert.issuingOrg}</p>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                          {cert.issueDate && <span>Issued: {formatDate(cert.issueDate)}</span>}
                          {cert.expiryDate && <span>Expires: {formatDate(cert.expiryDate)}</span>}
                          {!cert.expiryDate && <span className="text-emerald-600 font-medium">No Expiry</span>}
                        </div>
                        {cert.credentialId && <p className="text-[11px] text-slate-400 mt-1 font-mono">ID: {cert.credentialId}</p>}
                        {cert.credentialUrl && (
                          <a href={cert.credentialUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 font-medium mt-1"><ExternalLink className="w-3 h-3" />Show Credential</a>
                        )}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => setCertModal({ open: true, editing: cert })} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDeleteCert(cert.id)} className="p-1.5 rounded-lg hover:bg-rose-100 text-slate-500 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-sm italic">No certifications added yet.</p>
            )}
          </Section>

          {/* Achievements */}
          <Section title="Achievements & Awards" icon={<CheckCircle className="w-4 h-4" />} onAdd={() => setAchModal({ open: true })}>
            {pd.achievements?.length > 0 ? (
              <div className="space-y-3">
                {pd.achievements.map((ach: ProfileAchievement) => (
                  <div key={ach.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 group">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm">{ach.title}</h3>
                        {ach.issuer && <p className="text-sm text-slate-600 mt-0.5">{ach.issuer}</p>}
                        {ach.date && <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(ach.date)}</p>}
                        {ach.description && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ach.description}</p>}
                        {ach.url && <a href={ach.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 mt-1"><ExternalLink className="w-3 h-3" />View</a>}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => setAchModal({ open: true, editing: ach })} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDeleteAch(ach.id)} className="p-1.5 rounded-lg hover:bg-rose-100 text-slate-500 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-sm italic">No achievements added yet.</p>
            )}
          </Section>

          {/* Publications */}
          <Section title="Publications" icon={<FileText className="w-4 h-4" />} onAdd={() => setPubModal({ open: true })}>
            {pd.publications?.length > 0 ? (
              <div className="space-y-3">
                {pd.publications.map((pub: ProfilePublication) => (
                  <div key={pub.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 group">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm">{pub.title}</h3>
                        {pub.publisher && <p className="text-sm text-slate-600 mt-0.5">{pub.publisher}</p>}
                        {pub.authors && <p className="text-[11px] text-slate-500 mt-1">Authors: {pub.authors}</p>}
                        {pub.publicationDate && <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(pub.publicationDate)}</p>}
                        {pub.doi && <p className="text-[11px] text-slate-400 mt-1 font-mono">DOI: {pub.doi}</p>}
                        {pub.description && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{pub.description}</p>}
                        {pub.url && <a href={pub.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 mt-1 font-medium"><ExternalLink className="w-3 h-3" />View Publication</a>}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => setPubModal({ open: true, editing: pub })} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDeletePub(pub.id)} className="p-1.5 rounded-lg hover:bg-rose-100 text-slate-500 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-sm italic">No publications added yet.</p>
            )}
          </Section>
        </div>
      </div>

      {/* ══════════════════════════════════ MODALS ══════════════════════════════════ */}

      {/* Edit Core Profile Modal */}
      {editModalOpen && (
        <Modal title="Edit Profile" onClose={() => setEditModalOpen(false)}>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Field label="Full Name">
              <Input value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} placeholder="Your full name" />
            </Field>
            <Field label="Headline">
              <Input value={form.headline} onChange={e => setForm(f => ({ ...f, headline: e.target.value }))} placeholder="Pre-final year CSE @ BMSCE | Full Stack Dev" maxLength={200} />
            </Field>
            <Field label="About / Bio">
              <Textarea rows={4} value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Describe yourself professionally…" maxLength={1500} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Department">
                <Select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>
                  {['CSE','ISE','ECE','EEE','MECH','CIVIL','AIML','DATA_SCIENCE'].map(d => <option key={d} value={d}>{d}</option>)}
                </Select>
              </Field>
              <Field label="Semester">
                <Select value={form.currentSemester} onChange={e => setForm(f => ({ ...f, currentSemester: Number(e.target.value) }))}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
                </Select>
              </Field>
              <Field label="Grad Year">
                <Input type="number" value={form.graduationYear} onChange={e => setForm(f => ({ ...f, graduationYear: Number(e.target.value) }))} min={2020} max={2035} />
              </Field>
            </div>

            {/* Skills Editor */}
            <Field label="Skills">
              <div className="flex gap-2 mb-2">
                <Input value={form.newSkill} onChange={e => setForm(f => ({ ...f, newSkill: e.target.value }))} placeholder="Add skill (e.g. React, Python)" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (form.newSkill.trim() && !form.skills.includes(form.newSkill.trim())) setForm(f => ({ ...f, skills: [...f.skills, f.newSkill.trim()], newSkill: '' })); }}} />
                <button type="button" onClick={() => { if (form.newSkill.trim() && !form.skills.includes(form.newSkill.trim())) setForm(f => ({ ...f, skills: [...f.skills, f.newSkill.trim()], newSkill: '' })); }} className="px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 whitespace-nowrap">Add</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {form.skills.map((s, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-800 font-semibold border border-brand-200 flex items-center gap-1 text-xs">
                    {s}
                    <button type="button" onClick={() => setForm(f => ({ ...f, skills: f.skills.filter((_, idx) => idx !== i) }))} className="text-brand-400 hover:text-rose-600 ml-0.5"><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            </Field>

            {/* Social URLs */}
            <Field label="GitHub URL"><Input type="url" value={form.githubUrl} onChange={e => setForm(f => ({ ...f, githubUrl: e.target.value }))} placeholder="https://github.com/username" /></Field>
            <Field label="LinkedIn URL"><Input type="url" value={form.linkedinUrl} onChange={e => setForm(f => ({ ...f, linkedinUrl: e.target.value }))} placeholder="https://linkedin.com/in/username" /></Field>
            <Field label="Portfolio URL"><Input type="url" value={form.portfolioUrl} onChange={e => setForm(f => ({ ...f, portfolioUrl: e.target.value }))} placeholder="https://mywebsite.dev" /></Field>
            <Field label="Twitter URL"><Input type="url" value={form.twitterUrl} onChange={e => setForm(f => ({ ...f, twitterUrl: e.target.value }))} placeholder="https://twitter.com/handle" /></Field>

            {/* Open Status Flags */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <p className="font-bold text-slate-900 text-sm">Open Status (visible inside college network)</p>
              {[
                { key: 'openToWork', label: 'Open to Work', desc: 'Show recruiters you\'re looking for opportunities', icon: <Briefcase className="w-4 h-4 text-green-600" /> },
                { key: 'openToMentor', label: 'Open to Mentor', desc: 'Indicate you\'re available to mentor junior students', icon: <Users className="w-4 h-4 text-blue-600" /> },
                { key: 'isHiring', label: 'Hiring', desc: 'Show you\'re looking to hire (for alumni/coordinators)', icon: <Handshake className="w-4 h-4 text-purple-600" /> },
              ].map(({ key, label, desc, icon }) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {icon}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{label}</p>
                      <p className="text-[11px] text-slate-500">{desc}</p>
                    </div>
                  </div>
                  <input type="checkbox" checked={(form as any)[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.checked }))} className="w-4 h-4 text-brand-600 rounded accent-brand-600" />
                </div>
              ))}
            </div>

            {/* Privacy */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <p className="font-bold text-slate-900 text-sm">Privacy Settings</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Profile Visibility</p>
                  <p className="text-[11px] text-slate-500">Who can see your profile</p>
                </div>
                <Select className="w-auto text-xs" value={form.privacyMode} onChange={e => setForm(f => ({ ...f, privacyMode: e.target.value as any, isPublicProfile: e.target.value !== 'PRIVATE' }))}>
                  <option value="COLLEGE_ONLY">College Network Only</option>
                  <option value="PUBLIC">Public (Anyone with the link)</option>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
              <button type="submit" disabled={submitting} className="px-5 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-bold rounded-lg text-sm flex items-center gap-1.5">
                <Save className="w-4 h-4" />{submitting ? 'Saving…' : 'Save Profile'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add/Edit Project Modal */}
      {projectModal.open && (
        <Modal title={projectModal.editing ? 'Edit Project' : 'Add Project'} onClose={() => setProjectModal({ open: false })}>
          <Field label="Project Title *"><Input value={projForm.title} onChange={e => setProjForm(f => ({ ...f, title: e.target.value }))} placeholder="Campus Connect, E-Commerce App…" /></Field>
          <Field label="Description *"><Textarea rows={3} value={projForm.description} onChange={e => setProjForm(f => ({ ...f, description: e.target.value }))} placeholder="What does this project do? What problem does it solve?" /></Field>
          <Field label="Tech Stack">
            <div className="flex gap-2 mb-2">
              <Input value={projForm.newTech} onChange={e => setProjForm(f => ({ ...f, newTech: e.target.value }))} placeholder="React, Node.js, Python…" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (projForm.newTech.trim()) setProjForm(f => ({ ...f, techStack: [...f.techStack, f.newTech.trim()], newTech: '' })); }}} />
              <button type="button" onClick={() => { if (projForm.newTech.trim()) setProjForm(f => ({ ...f, techStack: [...f.techStack, f.newTech.trim()], newTech: '' })); }} className="px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold">Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {projForm.techStack.map((t, i) => <span key={i} className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-xs font-medium flex items-center gap-1">{t}<button type="button" onClick={() => setProjForm(f => ({ ...f, techStack: f.techStack.filter((_, idx) => idx !== i) }))}><X className="w-3 h-3" /></button></span>)}
            </div>
          </Field>
          <Field label="GitHub URL"><Input type="url" value={projForm.githubUrl} onChange={e => setProjForm(f => ({ ...f, githubUrl: e.target.value }))} placeholder="https://github.com/…" /></Field>
          <Field label="Demo / Live URL"><Input type="url" value={projForm.demoUrl} onChange={e => setProjForm(f => ({ ...f, demoUrl: e.target.value }))} placeholder="https://…" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date"><Input type="month" value={projForm.startDate} onChange={e => setProjForm(f => ({ ...f, startDate: e.target.value }))} /></Field>
            <Field label="End Date"><Input type="month" value={projForm.endDate} disabled={projForm.isOngoing} onChange={e => setProjForm(f => ({ ...f, endDate: e.target.value }))} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={projForm.isOngoing} onChange={e => setProjForm(f => ({ ...f, isOngoing: e.target.checked }))} className="rounded accent-brand-600" />
            <span className="text-slate-700 font-medium">Currently working on this</span>
          </label>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setProjectModal({ open: false })} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
            <button type="button" onClick={handleSaveProject} className="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg text-sm flex items-center gap-1.5"><Save className="w-4 h-4" />Save</button>
          </div>
        </Modal>
      )}

      {/* Add/Edit Experience Modal */}
      {expModal.open && (
        <Modal title={expModal.editing ? 'Edit Experience' : 'Add Experience'} onClose={() => setExpModal({ open: false })}>
          <Field label="Type">
            <Select value={expForm.type} onChange={e => setExpForm(f => ({ ...f, type: e.target.value as any }))}>
              {Object.entries(EXP_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Job Title *"><Input value={expForm.title} onChange={e => setExpForm(f => ({ ...f, title: e.target.value }))} placeholder="Software Engineering Intern" /></Field>
          <Field label="Company *"><Input value={expForm.companyName} onChange={e => setExpForm(f => ({ ...f, companyName: e.target.value }))} placeholder="Google, Infosys…" /></Field>
          <Field label="Location"><Input value={expForm.location} onChange={e => setExpForm(f => ({ ...f, location: e.target.value }))} placeholder="Bengaluru · Remote" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date *"><Input type="month" value={expForm.startDate} onChange={e => setExpForm(f => ({ ...f, startDate: e.target.value }))} /></Field>
            <Field label="End Date"><Input type="month" value={expForm.endDate} disabled={expForm.isCurrent} onChange={e => setExpForm(f => ({ ...f, endDate: e.target.value }))} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={expForm.isCurrent} onChange={e => setExpForm(f => ({ ...f, isCurrent: e.target.checked }))} className="rounded accent-brand-600" />
            <span className="text-slate-700 font-medium">I currently work here</span>
          </label>
          <Field label="Description">
            <Textarea rows={3} value={expForm.description} onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe your responsibilities and achievements…" />
          </Field>
          <Field label="Skills Used">
            <div className="flex gap-2 mb-2">
              <Input value={expForm.newSkill} onChange={e => setExpForm(f => ({ ...f, newSkill: e.target.value }))} placeholder="React, Python…" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (expForm.newSkill.trim()) setExpForm(f => ({ ...f, skills: [...f.skills, f.newSkill.trim()], newSkill: '' })); }}} />
              <button type="button" onClick={() => { if (expForm.newSkill.trim()) setExpForm(f => ({ ...f, skills: [...f.skills, expForm.newSkill.trim()], newSkill: '' })); }} className="px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold">Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {expForm.skills.map((s, i) => <span key={i} className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-xs font-medium flex items-center gap-1">{s}<button type="button" onClick={() => setExpForm(f => ({ ...f, skills: f.skills.filter((_, idx) => idx !== i) }))}><X className="w-3 h-3" /></button></span>)}
            </div>
          </Field>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setExpModal({ open: false })} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
            <button type="button" onClick={handleSaveExp} className="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg text-sm flex items-center gap-1.5"><Save className="w-4 h-4" />Save</button>
          </div>
        </Modal>
      )}

      {/* Add/Edit Certification Modal */}
      {certModal.open && (
        <Modal title={certModal.editing ? 'Edit Certification' : 'Add Certification'} onClose={() => setCertModal({ open: false })}>
          <Field label="Certification Name *"><Input value={certForm.name} onChange={e => setCertForm(f => ({ ...f, name: e.target.value }))} placeholder="AWS Certified Solutions Architect" /></Field>
          <Field label="Issuing Organization *"><Input value={certForm.issuingOrg} onChange={e => setCertForm(f => ({ ...f, issuingOrg: e.target.value }))} placeholder="Amazon Web Services, Google, Coursera…" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Issue Date"><Input type="month" value={certForm.issueDate} onChange={e => setCertForm(f => ({ ...f, issueDate: e.target.value }))} /></Field>
            <Field label="Expiry Date"><Input type="month" value={certForm.expiryDate} onChange={e => setCertForm(f => ({ ...f, expiryDate: e.target.value }))} placeholder="Leave blank if no expiry" /></Field>
          </div>
          <Field label="Credential ID"><Input value={certForm.credentialId} onChange={e => setCertForm(f => ({ ...f, credentialId: e.target.value }))} placeholder="ABC123XYZ" /></Field>
          <Field label="Credential URL"><Input type="url" value={certForm.credentialUrl} onChange={e => setCertForm(f => ({ ...f, credentialUrl: e.target.value }))} placeholder="https://…" /></Field>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setCertModal({ open: false })} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
            <button type="button" onClick={handleSaveCert} className="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg text-sm flex items-center gap-1.5"><Save className="w-4 h-4" />Save</button>
          </div>
        </Modal>
      )}

      {/* Add/Edit Achievement Modal */}
      {achModal.open && (
        <Modal title={achModal.editing ? 'Edit Achievement' : 'Add Achievement'} onClose={() => setAchModal({ open: false })}>
          <Field label="Title *"><Input value={achForm.title} onChange={e => setAchForm(f => ({ ...f, title: e.target.value }))} placeholder="1st Place — BMSCE Hackathon 2024" /></Field>
          <Field label="Issued By / Organization"><Input value={achForm.issuer} onChange={e => setAchForm(f => ({ ...f, issuer: e.target.value }))} placeholder="BMSCE, IEEE, Infosys…" /></Field>
          <Field label="Date"><Input type="month" value={achForm.date} onChange={e => setAchForm(f => ({ ...f, date: e.target.value }))} /></Field>
          <Field label="Description"><Textarea rows={3} value={achForm.description} onChange={e => setAchForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description of the achievement…" /></Field>
          <Field label="URL / Link"><Input type="url" value={achForm.url} onChange={e => setAchForm(f => ({ ...f, url: e.target.value }))} placeholder="https://…" /></Field>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setAchModal({ open: false })} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
            <button type="button" onClick={handleSaveAch} className="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg text-sm flex items-center gap-1.5"><Save className="w-4 h-4" />Save</button>
          </div>
        </Modal>
      )}

      {/* Add/Edit Publication Modal */}
      {pubModal.open && (
        <Modal title={pubModal.editing ? 'Edit Publication' : 'Add Publication'} onClose={() => setPubModal({ open: false })}>
          <Field label="Title *"><Input value={pubForm.title} onChange={e => setPubForm(f => ({ ...f, title: e.target.value }))} placeholder="Deep Learning for Traffic Prediction…" /></Field>
          <Field label="Publisher / Journal"><Input value={pubForm.publisher} onChange={e => setPubForm(f => ({ ...f, publisher: e.target.value }))} placeholder="IEEE, Springer, Medium…" /></Field>
          <Field label="Authors"><Input value={pubForm.authors} onChange={e => setPubForm(f => ({ ...f, authors: e.target.value }))} placeholder="Priya Patel, Rahul Sharma…" /></Field>
          <Field label="Publication Date"><Input type="month" value={pubForm.publicationDate} onChange={e => setPubForm(f => ({ ...f, publicationDate: e.target.value }))} /></Field>
          <Field label="URL"><Input type="url" value={pubForm.url} onChange={e => setPubForm(f => ({ ...f, url: e.target.value }))} placeholder="https://…" /></Field>
          <Field label="DOI"><Input value={pubForm.doi} onChange={e => setPubForm(f => ({ ...f, doi: e.target.value }))} placeholder="10.1109/…" /></Field>
          <Field label="Description / Abstract"><Textarea rows={3} value={pubForm.description} onChange={e => setPubForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief abstract or summary…" /></Field>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setPubModal({ open: false })} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
            <button type="button" onClick={handleSavePub} className="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg text-sm flex items-center gap-1.5"><Save className="w-4 h-4" />Save</button>
          </div>
        </Modal>
      )}
    </div>
  );
};
