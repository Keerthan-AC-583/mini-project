import React, { useState } from 'react';
import { X, Briefcase, Building, DollarSign, Award, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const DEPARTMENTS = ['CSE', 'ISE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AIML', 'DATA_SCIENCE'];
const CATEGORIES = [
  'Product-Based',
  'Fintech',
  'AI & ML',
  'Startups',
  'Service-Based',
  'Cloud & Infrastructure',
  'Data & Analytics',
];

export const AddPlacementModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [companyName, setCompanyName] = useState('');
  const [companyCategory, setCompanyCategory] = useState('Product-Based');
  const [jobRole, setJobRole] = useState('Software Development Engineer');
  const [recruitmentYear, setRecruitmentYear] = useState<number>(2026);
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [employmentType, setEmploymentType] = useState('Full-Time');
  const [ctcLpa, setCtcLpa] = useState('');
  const [fixedLpa, setFixedLpa] = useState('');
  const [stipendMonth, setStipendMonth] = useState('');
  const [selectedDepts, setSelectedDepts] = useState<string[]>(['CSE', 'ISE', 'AIML']);
  const [minCgpa, setMinCgpa] = useState('7.5');
  const [location, setLocation] = useState('Bengaluru');
  const [bondPeriod, setBondPeriod] = useState('0');
  const [selectionProcessStr, setSelectionProcessStr] = useState(
    'Online Test, Technical Round 1, Technical Round 2, HR Discussion'
  );
  const [skillsStr, setSkillsStr] = useState('DSA, System Design, Problem Solving');
  const [verificationStatus, setVerificationStatus] = useState<'VERIFIED' | 'PENDING_VERIFICATION'>(
    user?.role === 'ADMINISTRATOR' || user?.role === 'PLACEMENT_COORDINATOR' ? 'VERIFIED' : 'PENDING_VERIFICATION'
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const isAdminOrCoord = user?.role === 'ADMINISTRATOR' || user?.role === 'PLACEMENT_COORDINATOR';

  const toggleDept = (dept: string) => {
    setSelectedDepts((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !jobRole.trim()) {
      showToast('Please enter both Company Name and Job Role', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const annualCtc = ctcLpa ? Math.round(parseFloat(ctcLpa) * 100000) : null;
      const fixedCompensation = fixedLpa ? Math.round(parseFloat(fixedLpa) * 100000) : null;
      const internshipStipend = stipendMonth ? parseInt(stipendMonth, 10) : null;

      const payload = {
        companyName: companyName.trim(),
        companyCategory,
        recruitmentYear: Number(recruitmentYear),
        academicYear: academicYear.trim(),
        jobRole: jobRole.trim(),
        employmentType,
        eligibleDepartments: selectedDepts,
        eligibleGraduationYears: [Number(recruitmentYear)],
        minCgpa: minCgpa ? parseFloat(minCgpa) : null,
        minimumEligibilityCriteria: minCgpa ? `CGPA >= ${minCgpa}` : null,
        location: location.trim(),
        bondPeriodYears: parseFloat(bondPeriod) || 0,
        annualCtc,
        fixedCompensation,
        internshipStipend,
        isSalaryAvailable: Boolean(annualCtc || internshipStipend),
        currency: 'INR',
        selectionProcess: selectionProcessStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        requiredSkills: skillsStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        dataSource: isAdminOrCoord
          ? 'BMSCE Placement Cell Coordinator Entry'
          : `Student Reported Offer (${user?.fullName || user?.email})`,
        verificationStatus: isAdminOrCoord ? verificationStatus : 'PENDING_VERIFICATION',
      };

      const res = await api.post('/placements', payload);
      if (res.data.success) {
        showToast('Placement record added and synchronized to dataset files!', 'success');
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to submit placement record', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-scale-up max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                Add Placement Record
              </h3>
              <p className="text-xs text-slate-500">
                Data is saved to database and live CSV/JSON datasets (placement_records.csv)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Company & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Company Name *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. Cisco Systems, Microsoft, Texas Instruments"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Job Role / Designation *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. Software Development Engineer (SDE 1)"
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          {/* Category, Year, Academic Year */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Company Category
              </label>
              <select
                value={companyCategory}
                onChange={(e) => setCompanyCategory(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Recruitment Drive Year
              </label>
              <select
                value={recruitmentYear}
                onChange={(e) => setRecruitmentYear(Number(e.target.value))}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 bg-white"
              >
                {[2027, 2026, 2025, 2024, 2023].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr} Drive
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Academic Session
              </label>
              <input
                type="text"
                placeholder="e.g. 2025-26"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          {/* Opportunity Type & Compensation */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Opportunity Type
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 bg-white"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Internship">Internship</option>
                <option value="Internship + PPO">Internship + PPO</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Annual CTC (in LPA)
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 18.5"
                value={ctcLpa}
                onChange={(e) => setCtcLpa(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Base Fixed (in LPA)
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 15.0"
                value={fixedLpa}
                onChange={(e) => setFixedLpa(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Stipend (₹ / Month)
              </label>
              <input
                type="number"
                placeholder="e.g. 60000"
                value={stipendMonth}
                onChange={(e) => setStipendMonth(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          {/* Location, Min CGPA, Bond */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Job Location
              </label>
              <input
                type="text"
                placeholder="e.g. Bengaluru, Hyderabad"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Minimum CGPA
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g. 7.50"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Bond Period (Years)
              </label>
              <select
                value={bondPeriod}
                onChange={(e) => setBondPeriod(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 bg-white"
              >
                <option value="0">No Bond (0 yr)</option>
                <option value="1">1 Year</option>
                <option value="1.5">1.5 Years</option>
                <option value="2">2 Years</option>
              </select>
            </div>
          </div>

          {/* Eligible Branches */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Eligible BMSCE Engineering Branches
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DEPARTMENTS.map((dept) => {
                const isSelected = selectedDepts.includes(dept);
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => toggleDept(dept)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                      isSelected
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {dept} {isSelected && '✓'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selection Process */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Interview Rounds (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Online Assessment, Technical 1, System Design, HR"
              value={selectionProcessStr}
              onChange={(e) => setSelectionProcessStr(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          {/* Skills */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Key Skills Asked (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. DSA, Python, Operating Systems, Docker"
              value={skillsStr}
              onChange={(e) => setSkillsStr(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          {/* Admin Verification Option */}
          {isAdminOrCoord && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-amber-900 block">
                  Coordinator Verification Control
                </span>
                <span className="text-[11px] text-amber-800">
                  Choose whether this record is immediately verified or held in pending queue.
                </span>
              </div>
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-amber-300">
                <button
                  type="button"
                  onClick={() => setVerificationStatus('VERIFIED')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                    verificationStatus === 'VERIFIED'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  VERIFIED
                </button>
                <button
                  type="button"
                  onClick={() => setVerificationStatus('PENDING_VERIFICATION')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                    verificationStatus === 'PENDING_VERIFICATION'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  PENDING
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-500/20 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Saving to Dataset...' : 'Add Placement Record'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};