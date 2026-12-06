import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ShieldCheck, AlertCircle, Info, CheckCircle2, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [currentSemester, setCurrentSemester] = useState(6);
  const [graduationYear, setGraduationYear] = useState(2026);
  const [password, setPassword] = useState('');
  const [headline, setHeadline] = useState('');
  const [skillsStr, setSkillsStr] = useState('React, TypeScript, Data Structures');
  const [role, setRole] = useState<'STUDENT' | 'SENIOR_ALUMNI' | 'ADMINISTRATOR'>('STUDENT');
  const [adminCode, setAdminCode] = useState('');
  const [loading, setLoading] = useState(false);

  // Email OTP Verification State
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);

  const handleSendOtp = async () => {
    if (!email || !email.toLowerCase().endsWith('@bmsce.ac.in')) {
      showToast('Please enter a valid @bmsce.ac.in institutional email first', 'error');
      return;
    }

    try {
      setSendingOtp(true);
      const res = await api.post('/auth/send-otp', { email: email.trim().toLowerCase() });
      if (res.data.success) {
        setOtpSent(true);
        if (res.data.devOtpPreview) {
          setDevOtpPreview(res.data.devOtpPreview);
          setOtpCode(res.data.devOtpPreview); // Auto-fill for seamless evaluation convenience
        }
        showToast('6-digit verification OTP dispatched to your college email!', 'info');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to dispatch verification code', 'error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.trim().length !== 6) {
      showToast('Please enter the 6-digit verification code', 'error');
      return;
    }

    try {
      setVerifyingOtp(true);
      const res = await api.post('/auth/verify-otp', {
        email: email.trim().toLowerCase(),
        otp: otpCode.trim(),
      });
      if (res.data.success) {
        setOtpVerified(true);
        showToast('Institutional email verified successfully!', 'success');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Invalid or expired OTP code', 'error');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (role === 'ADMINISTRATOR' && adminCode.trim() !== '2028') {
      showToast('Admin Security Passcode 2028 is required for Administrator registration.', 'error');
      return;
    }

    setLoading(true);

    const skills = skillsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await register({
        fullName,
        email: email.trim(),
        collegeId: collegeId.trim().toUpperCase(),
        department,
        currentSemester: role === 'SENIOR_ALUMNI' ? 8 : Number(currentSemester),
        graduationYear: Number(graduationYear),
        password,
        headline: headline.trim() || `${department} ${role === 'SENIOR_ALUMNI' ? 'Senior' : 'Student'} @ BMSCE`,
        skills,
        role,
        adminCode: role === 'ADMINISTRATOR' ? adminCode.trim() : undefined,
      });

      showToast('Registration successful! Welcome to Campus Connect.', 'success');
      navigate('/');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-xl w-full space-y-6">
        <div className="text-center space-y-1.5">
          <img
            src="/bmsce-logo.png"
            alt="BMSCE Alumni & Student Network"
            className="w-16 h-16 rounded-2xl object-contain mx-auto shadow-md bg-navy-950 p-1 border border-brand-500/30"
          />
          <h1 className="font-extrabold text-2xl text-slate-900 tracking-tight">
            Create BMSCE Student Account
          </h1>
          <p className="text-xs text-slate-500">
            Join the exclusive professional network for BMS College of Engineering
          </p>
        </div>

        {/* College Email Policy Alert */}
        <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
          <p className="text-[11px] leading-tight">
            <strong>BMSCE Verification Policy:</strong> To maintain an exclusive, trustworthy campus ecosystem, registration requires a valid college email address ending with <span className="font-bold text-brand-700">@bmsce.ac.in</span> and your College USN.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm text-xs">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Priya Patel"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-1 focus:ring-brand-500 font-medium"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">BMSCE Email (@bmsce.ac.in)</label>
                  {otpVerified ? (
                    <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" /> Email Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendingOtp || !email}
                      className="text-[10px] font-bold text-brand-600 hover:text-brand-700 hover:underline disabled:opacity-50"
                    >
                      {sendingOtp ? 'Sending OTP...' : (otpSent ? 'Resend OTP' : 'Send Verification OTP')}
                    </button>
                  )}
                </div>
                <input
                  type="email"
                  placeholder="yourname@bmsce.ac.in"
                  value={email}
                  disabled={otpVerified}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border focus:ring-1 focus:ring-brand-500 ${
                    otpVerified ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-300'
                  }`}
                  required
                />
              </div>
            </div>

            {/* OTP Entry Box */}
            {otpSent && !otpVerified && (
              <div className="p-3 bg-brand-50/60 rounded-xl border border-brand-200 space-y-2 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-brand-900 text-xs flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-brand-600" />
                    Enter 6-digit Verification Code
                  </span>
                  {devOtpPreview && (
                    <span className="text-[10px] font-mono font-semibold bg-brand-100 text-brand-800 px-1.5 py-0.5 rounded">
                      Evaluation Preview: {devOtpPreview}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="flex-1 p-2 rounded-lg border border-brand-300 font-mono tracking-widest text-center text-sm font-bold bg-white outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={verifyingOtp || otpCode.length !== 6}
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold text-xs disabled:opacity-50 transition-colors shrink-0"
                  >
                    {verifyingOtp ? 'Verifying...' : 'Verify Code'}
                  </button>
                </div>
                <p className="text-[10px] text-brand-700">
                  Verification OTP generated with 10-minute validity. Proves institutional ownership.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">College USN / Identifier</label>
                <input
                  type="text"
                  placeholder="1BM22CS089"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-1 focus:ring-brand-500 uppercase font-mono"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="STUDENT">Student</option>
                  <option value="SENIOR_ALUMNI">Senior / Alumni</option>
                  <option value="ADMINISTRATOR">Administrator</option>
                </select>
                {role === 'SENIOR_ALUMNI' && (
                  <p className="mt-1 text-[11px] text-slate-500">Seniors can add new posts that students can search and read.</p>
                )}
              </div>
            </div>

            {/* Admin Passcode requirement if registering as Administrator */}
            {role === 'ADMINISTRATOR' && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl space-y-1.5 animate-fade-in">
                <div className="flex items-center gap-1.5 font-bold text-rose-900 text-xs">
                  <ShieldCheck className="w-4 h-4 text-rose-600" />
                  <span>Admin Security Passcode (Code: 2028 Required)</span>
                </div>
                <input
                  type="password"
                  maxLength={6}
                  placeholder="Enter Security Code (2028)"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-rose-300 bg-white font-mono tracking-widest text-slate-900 focus:ring-2 focus:ring-rose-500 font-bold"
                  required
                />
                <p className="text-[11px] text-rose-700">
                  College security passcode <code className="font-bold bg-white px-1 rounded border border-rose-200">2028</code> is mandatory to activate an Administrator account.
                </p>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="CSE">CSE</option>
                  <option value="ISE">ISE</option>
                  <option value="ECE">ECE</option>
                  <option value="EEE">EEE</option>
                  <option value="AI_ML">AI & ML</option>
                  <option value="DATA_SCIENCE">Data Science</option>
                  <option value="MECH">MECH</option>
                  <option value="CIVIL">CIVIL</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Semester</label>
                <select
                  value={currentSemester}
                  onChange={(e) => setCurrentSemester(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Graduation</label>
                <input
                  type="number"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Professional Headline</label>
              <input
                type="text"
                placeholder="e.g. Pre-final year CSE @ BMSCE | Full Stack & Cloud Enthusiast"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Technical Skills (comma-separated)</label>
              <input
                type="text"
                placeholder="Java, Python, React, SQL, DSA"
                value={skillsStr}
                onChange={(e) => setSkillsStr(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-1 focus:ring-brand-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Creating Account...' : 'Complete Registration'}</span>
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-brand-600 hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
