import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Github, Linkedin, Globe, Twitter, GraduationCap, ShieldCheck,
  Briefcase, Award, FileText, CheckCircle, ExternalLink, ThumbsUp,
  MapPin, Calendar, Users, Handshake, Mail,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ProfileProject, ProfileExperience, ProfileCertification,
  ProfileAchievement, ProfilePublication, SkillEndorsementGroup,
} from '../types';

const formatDate = (d?: string | null) => {
  if (!d) return '';
  const [y, m] = d.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[parseInt(m) - 1] ?? ''} ${y}`;
};

const EXP_TYPES: Record<string, string> = {
  INTERNSHIP: 'Internship', FULL_TIME: 'Full-Time', PART_TIME: 'Part-Time',
  FREELANCE: 'Freelance', VOLUNTEER: 'Volunteer',
};

const Section: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6">
    <div className="flex items-center gap-2 mb-4">
      <span className="text-brand-600">{icon}</span>
      <h2 className="font-bold text-slate-900">{title}</h2>
    </div>
    {children}
  </div>
);

export const PublicProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [endorsing, setEndorsing] = useState<string | null>(null);
  const [myEndorsements, setMyEndorsements] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get(`/students/username/${username}`);
        setProfileData(res.data.student);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Profile not found');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [username]);

  const handleEndorse = async (skill: string) => {
    if (!user || !profileData) return;
    setEndorsing(skill);
    try {
      if (myEndorsements.has(skill)) {
        await api.delete(`/students/${profileData.id}/endorse`, { data: { skill } });
        setMyEndorsements(prev => { const n = new Set(prev); n.delete(skill); return n; });
        setProfileData((prev: any) => ({
          ...prev,
          endorsementsBySkill: {
            ...prev.endorsementsBySkill,
            [skill]: { ...prev.endorsementsBySkill[skill], count: (prev.endorsementsBySkill[skill]?.count ?? 1) - 1 },
          },
        }));
        showToast('Endorsement removed', 'info');
      } else {
        await api.post(`/students/${profileData.id}/endorse`, { skill });
        setMyEndorsements(prev => new Set([...prev, skill]));
        setProfileData((prev: any) => ({
          ...prev,
          endorsementsBySkill: {
            ...prev.endorsementsBySkill,
            [skill]: { count: (prev.endorsementsBySkill[skill]?.count ?? 0) + 1, weight: (prev.endorsementsBySkill[skill]?.weight ?? 0) + 1 },
          },
        }));
        showToast(`Endorsed ${skill}!`, 'success');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed', 'error');
    } finally {
      setEndorsing(null);
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-24 text-center text-slate-500">Loading profile…</div>;
  if (error) return (
    <div className="max-w-4xl mx-auto px-4 py-24 text-center">
      <p className="text-slate-500 text-lg mb-4">{error}</p>
      <Link to="/" className="text-brand-600 hover:underline font-medium">← Back to Home</Link>
    </div>
  );
  if (!profileData) return null;

  const pd = profileData;
  const endorsements: Record<string, SkillEndorsementGroup> = pd.endorsementsBySkill || {};
  const isOwnProfile = user?.id === pd.id;
  const canEndorse = !!user && !isOwnProfile;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="h-36 bg-gradient-to-r from-navy-950 via-navy-900 to-brand-800 relative">
          <div className="absolute right-4 top-4 text-xs font-bold text-white/80 bg-black/20 px-3 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-400" />BMSCE College-Verified Profile
          </div>
        </div>
        <div className="p-6 sm:p-8 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 mb-5">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-tr from-brand-700 to-brand-500 text-white font-black text-4xl flex items-center justify-center border-4 border-white shadow-xl shrink-0">
              {pd.fullName?.charAt(0) || 'U'}
            </div>
            {isOwnProfile && (
              <Link to="/profile" className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl self-start sm:self-auto hover:bg-slate-800 transition-colors">Edit Profile</Link>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-extrabold text-2xl text-slate-900">{pd.fullName}</h1>
              {pd.collegeId && <span className="font-mono text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{pd.collegeId}</span>}
            </div>
            {pd.headline && <p className="text-slate-600 font-medium">{pd.headline}</p>}
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <span className="flex items-center gap-1"><GraduationCap className="w-4 h-4" />{pd.department} · Class of {pd.graduationYear}</span>
            </div>

            {/* Open Status */}
            <div className="flex flex-wrap gap-2 mt-3">
              {pd.openToWork && <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200"><Briefcase className="w-3.5 h-3.5" />Open to Work</span>}
              {pd.openToMentor && <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200"><Users className="w-3.5 h-3.5" />Open to Mentor</span>}
              {pd.isHiring && <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200"><Handshake className="w-3.5 h-3.5" />Hiring</span>}
            </div>

            {/* Social Links */}
            <div className="flex flex-wrap gap-3 mt-3">
              {pd.githubUrl && <a href={pd.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-medium"><Github className="w-4 h-4" />GitHub</a>}
              {pd.linkedinUrl && <a href={pd.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-blue-700 font-medium"><Linkedin className="w-4 h-4" />LinkedIn</a>}
              {pd.portfolioUrl && <a href={pd.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-brand-600 font-medium"><Globe className="w-4 h-4" />Portfolio</a>}
              {pd.twitterUrl && <a href={pd.twitterUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-sky-500 font-medium"><Twitter className="w-4 h-4" />Twitter</a>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left col */}
        <div className="space-y-5">
          {/* About */}
          {pd.bio && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
              <h2 className="font-bold text-slate-900 mb-2">About</h2>
              <p className="text-slate-600 text-sm leading-relaxed">{pd.bio}</p>
            </div>
          )}

          {/* Skills with endorsement */}
          {pd.skills?.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
              <h2 className="font-bold text-slate-900 mb-3">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {pd.skills.map((skill: string) => {
                  const endorsement = endorsements[skill];
                  const alreadyEndorsed = myEndorsements.has(skill);
                  return (
                    <div key={skill} className="flex items-center gap-1">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${endorsement?.count > 0 ? 'bg-brand-50 text-brand-800 border-brand-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                        {skill}
                        {endorsement?.count > 0 && (
                          <span className={`text-[10px] font-bold px-1 rounded-full ${endorsement.weight > endorsement.count ? 'text-amber-700 bg-amber-100' : 'text-brand-700 bg-brand-100'}`}>
                            {endorsement.count}{endorsement.weight > endorsement.count ? '★' : ''}
                          </span>
                        )}
                      </span>
                      {canEndorse && (
                        <button
                          onClick={() => handleEndorse(skill)}
                          disabled={endorsing === skill}
                          className={`p-1 rounded-lg transition-colors text-xs ${alreadyEndorsed ? 'text-brand-600 bg-brand-50 hover:bg-rose-50 hover:text-rose-600' : 'text-slate-400 hover:text-brand-600 hover:bg-brand-50'}`}
                          title={alreadyEndorsed ? 'Remove endorsement' : 'Endorse this skill'}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {!user && pd.skills.length > 0 && (
                <p className="text-xs text-slate-400 mt-3 italic">
                  <Link to="/login" className="text-brand-600 hover:underline">Sign in</Link> to endorse skills
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right col */}
        <div className="lg:col-span-2 space-y-5">
          {/* Projects */}
          {pd.projects?.length > 0 && (
            <Section title="Projects" icon={<Github className="w-4 h-4" />}>
              <div className="space-y-4">
                {pd.projects.map((proj: ProfileProject) => (
                  <div key={proj.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="font-bold text-slate-900 text-sm">{proj.title}</h3>
                    <p className="text-slate-600 text-xs mt-1 leading-relaxed">{proj.description}</p>
                    {proj.techStack?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">{proj.techStack.map((t: string, i: number) => <span key={i} className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[11px] font-medium">{t}</span>)}</div>
                    )}
                    <div className="flex gap-3 mt-2">
                      {proj.githubUrl && <a href={proj.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-medium"><Github className="w-3.5 h-3.5" />GitHub</a>}
                      {proj.demoUrl && <a href={proj.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 font-medium"><ExternalLink className="w-3.5 h-3.5" />Live Demo</a>}
                    </div>
                    {proj.startDate && <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(proj.startDate)}{proj.isOngoing ? ' – Present' : proj.endDate ? ` – ${formatDate(proj.endDate)}` : ''}</p>}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Experience */}
          {pd.experiences?.length > 0 && (
            <Section title="Experience & Internships" icon={<Briefcase className="w-4 h-4" />}>
              <div className="space-y-4">
                {pd.experiences.map((exp: ProfileExperience) => (
                  <div key={exp.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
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
                    {exp.skills?.length > 0 && <div className="flex flex-wrap gap-1 mt-2">{exp.skills.map((s: string, i: number) => <span key={i} className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[11px] font-medium">{s}</span>)}</div>}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Education */}
          <Section title="Education" icon={<GraduationCap className="w-4 h-4" />}>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <h3 className="font-bold text-slate-900 text-sm">BMS College of Engineering</h3>
              <p className="text-slate-600 text-sm mt-0.5">B.E. {pd.department} · Class of {pd.graduationYear}</p>
              {pd.cgpa && <p className="text-[11px] text-slate-500 mt-1">CGPA: {pd.cgpa}</p>}
            </div>
          </Section>

          {/* Certifications */}
          {pd.certifications?.length > 0 && (
            <Section title="Certifications" icon={<Award className="w-4 h-4" />}>
              <div className="space-y-3">
                {pd.certifications.map((cert: ProfileCertification) => (
                  <div key={cert.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="font-bold text-slate-900 text-sm">{cert.name}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{cert.issuingOrg}</p>
                    <div className="flex gap-3 text-[11px] text-slate-400 mt-1">
                      {cert.issueDate && <span>Issued: {formatDate(cert.issueDate)}</span>}
                      {!cert.expiryDate && <span className="text-emerald-600 font-medium">No Expiry</span>}
                    </div>
                    {cert.credentialUrl && <a href={cert.credentialUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 mt-1 font-medium"><ExternalLink className="w-3 h-3" />Show Credential</a>}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Achievements */}
          {pd.achievements?.length > 0 && (
            <Section title="Achievements & Awards" icon={<CheckCircle className="w-4 h-4" />}>
              <div className="space-y-3">
                {pd.achievements.map((ach: ProfileAchievement) => (
                  <div key={ach.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="font-bold text-slate-900 text-sm">{ach.title}</h3>
                    {ach.issuer && <p className="text-sm text-slate-600 mt-0.5">{ach.issuer}</p>}
                    {ach.date && <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(ach.date)}</p>}
                    {ach.description && <p className="text-xs text-slate-600 mt-1">{ach.description}</p>}
                    {ach.url && <a href={ach.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 mt-1"><ExternalLink className="w-3 h-3" />View</a>}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Publications */}
          {pd.publications?.length > 0 && (
            <Section title="Publications" icon={<FileText className="w-4 h-4" />}>
              <div className="space-y-3">
                {pd.publications.map((pub: ProfilePublication) => (
                  <div key={pub.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="font-bold text-slate-900 text-sm">{pub.title}</h3>
                    {pub.publisher && <p className="text-sm text-slate-600 mt-0.5">{pub.publisher}</p>}
                    {pub.authors && <p className="text-[11px] text-slate-500 mt-1">Authors: {pub.authors}</p>}
                    {pub.publicationDate && <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(pub.publicationDate)}</p>}
                    {pub.description && <p className="text-xs text-slate-600 mt-1">{pub.description}</p>}
                    {pub.url && <a href={pub.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600 mt-1 font-medium"><ExternalLink className="w-3 h-3" />View Publication</a>}
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
};
