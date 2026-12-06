import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck, UserCheck, AlertCircle, Sparkles, ArrowRight, GraduationCap, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserRole } from '../types';

export const LoginPage: React.FC = () => {
  const { login, switchAccount, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  // Which of the two logins is selected: students and seniors each have their own login tab
  const [loginAs, setLoginAs] = useState<'STUDENT' | 'SENIOR_ALUMNI'>('STUDENT');
  const [showAdminCodeInput, setShowAdminCodeInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [quickAdminCode, setQuickAdminCode] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password, adminCode.trim() || undefined, loginAs);
      showToast('Welcome back to Campus Connect!', 'success');
      navigate('/');
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.wrongPortal && (data.actualRole === 'STUDENT' || data.actualRole === 'SENIOR_ALUMNI')) {
        // Right password, wrong tab: move to the correct login so the next click works
        setLoginAs(data.actualRole);
      }
      showToast(data?.error || 'Invalid email or password', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickStudentLogin = async () => {
    setLoading(true);
    try {
      await switchAccount('STUDENT');
      showToast('Signed in as Priya Patel (Student)', 'success');
      navigate('/');
    } catch {
      showToast('Student quick login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSeniorLogin = async () => {
    setLoading(true);
    try {
      await switchAccount('SENIOR_ALUMNI');
      showToast('Signed in as Rahul Sharma (Senior)', 'success');
      navigate('/');
    } catch {
      showToast('Senior quick login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quickAdminCode.trim() !== '2028') {
      showToast('Invalid Admin Security Code! Passcode 2028 is required for Admin access.', 'error');
      return;
    }
    setLoading(true);
    try {
      await switchAccount('ADMINISTRATOR', '2028');
      showToast('Signed in as Dr. Ramesh K. (Administrator)', 'success');
      setAdminModalOpen(false);
      navigate('/admin');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Admin quick login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 page-perspective relative overflow-hidden">
      {/* 3D Floating Decorative Elements */}
      <div className="absolute top-20 left-10 w-32 h-32 orb orb-blue opacity-20 float-slow" />
      <div className="absolute bottom-20 right-10 w-24 h-24 orb orb-indigo opacity-15 float-reverse" />
      <div className="absolute top-1/2 right-20 w-16 h-16 orb orb-emerald opacity-20 float-animation" />
      <div className="max-w-md w-full space-y-6 animate-3d-in relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <img
            src="/bmsce-logo.png"
            alt="BMSCE Alumni & Student Network"
            className="w-16 h-16 rounded-2xl object-contain mx-auto shadow-lg shadow-brand-500/20 bg-navy-950 p-1 border border-brand-500/30 float-animation icon-3d"
          />
          <h1 className="font-extrabold text-2xl text-slate-900 dark:text-white tracking-tight">
            Sign In to Campus Connect
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exclusive to BMS College of Engineering (BMSCE), Bengaluru
          </p>
        </div>

        {/* Currently Signed In Indicator */}
        {user && (
          <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 p-4 rounded-2xl flex items-center justify-between text-xs animate-in fade-in">
            <div>
              <div className="font-bold text-emerald-900 dark:text-emerald-200">
                Signed in as {user.fullName} ({user.role})
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                You can switch accounts below or return to the feed.
              </div>
            </div>
            <Link
              to="/"
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition text-xs shrink-0 shadow-xs flex items-center gap-1"
            >
              <span>Feed</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 1-Click Fast Login Personas - Student, Senior & Admin */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 dark:from-navy-900 dark:to-navy-850 p-4 rounded-2xl border border-blue-200/80 dark:border-navy-700 shadow-xs space-y-2.5 text-xs card-3d shimmer-effect">
          <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span>Instant Access Personas</span>
            </div>
            <span className="text-[10px] text-brand-700 dark:text-brand-300 bg-brand-100/70 dark:bg-brand-900/50 px-2 py-0.5 rounded font-medium">
              Student, Senior & Admin
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            Choose your portal role to evaluate the platform immediately:
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {/* Student Persona */}
            <button
              type="button"
              disabled={loading}
              onClick={handleQuickStudentLogin}
              className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-left hover:border-brand-500 hover:shadow-xs transition-all group card-3d"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Student Role</span>
              </div>
              <div className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                Priya Patel
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">6th Sem CSE • Pre-final Year</div>
            </button>

            {/* Senior Persona - can add new posts */}
            <button
              type="button"
              disabled={loading}
              onClick={handleQuickSeniorLogin}
              className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-900/50 text-left hover:border-emerald-500 hover:shadow-sm transition-all group card-3d"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 tracking-wider flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" /> Senior Role
                </span>
              </div>
              <div className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Rahul Sharma
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Alumni 2024 • Can add posts</div>
            </button>

            {/* Admin Persona - Requires 2028 */}
            <button
              type="button"
              disabled={loading}
              onClick={() => setAdminModalOpen(true)}
              className="col-span-2 p-3 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900/50 text-left hover:border-rose-500 hover:shadow-xs transition-all group card-3d"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Admin (2028)
                </span>
              </div>
              <div className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                Dr. Ramesh K.
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Chief Placement Officer</div>
            </button>
          </div>
        </div>

        {/* Regular Sign In Form */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm card-3d elevation-3">
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Two logins: Student and Senior */}
            <div>
              <div
                role="tablist"
                aria-label="Login type"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold"
              >
                {(
                  [
                    ['STUDENT', 'Student login', BookOpen],
                    ['SENIOR_ALUMNI', 'Senior login', GraduationCap],
                  ] as const
                ).map(([role, label, Icon]) => (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    aria-selected={loginAs === role}
                    onClick={() => setLoginAs(role)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors ${
                      loginAs === role
                        ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-300 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {loginAs === 'SENIOR_ALUMNI'
                  ? 'Seniors can add new posts and share their experience with students.'
                  : 'Students can search and read the posts shared by seniors.'}
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">BMSCE Email Address</label>
              <input
                type="email"
                placeholder="name@bmsce.ac.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none input-3d"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none input-3d"
                required
              />
            </div>

            {/* Admin Code Toggle / Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <button
                  type="button"
                  onClick={() => setShowAdminCodeInput(!showAdminCodeInput)}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{showAdminCodeInput ? 'Hide Admin Passcode Field' : 'Logging in as Administrator? Enter Code'}</span>
                </button>
              </div>

              {showAdminCodeInput && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl space-y-1.5 animate-fade-in">
                  <label className="block text-[11px] font-bold text-rose-900 dark:text-rose-300">
                    Admin Security Passcode (Code: 2028)
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Enter 2028 for Admin role"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-800 font-mono tracking-widest text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                  <p className="text-[10px] text-rose-700 dark:text-rose-400">
                    Required for BMSCE Administrator and Placement Coordinator accounts.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end">
              <Link
                to="/forgot-password"
                className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 btn-3d"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Signing in...' : loginAs === 'SENIOR_ALUMNI' ? 'Sign In as Senior' : 'Sign In as Student'}</span>
            </button>
          </form>

          {/* Quick Admin Code Modal */}
          {adminModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">Admin Security Passcode</h3>
                  </div>
                  <button
                    onClick={() => {
                      setAdminModalOpen(false);
                      setQuickAdminCode('');
                    }}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Administrator access for <strong>Dr. Ramesh K.</strong> requires the 4-digit college admin security passcode <span className="font-bold font-mono text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-900">2028</span>.
                </p>

                <form onSubmit={handleQuickAdminLoginSubmit} className="space-y-3">
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Enter Code: 2028"
                    value={quickAdminCode}
                    onChange={(e) => setQuickAdminCode(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-center text-lg font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    autoFocus
                    required
                  />

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAdminModalOpen(false);
                        setQuickAdminCode('');
                      }}
                      className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs text-white font-bold shadow-md shadow-rose-600/30"
                    >
                      {loading ? 'Verifying...' : 'Verify & Enter'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-bold text-brand-600 dark:text-brand-400 hover:underline">
              Register with BMSCE ID
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
export default LoginPage;
