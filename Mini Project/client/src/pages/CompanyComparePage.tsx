import React, { useState, useEffect } from 'react';
import { Building2, ArrowRightLeft, CheckCircle2, ShieldCheck, Star, Layers, DollarSign, Award, X } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export const CompanyComparePage: React.FC = () => {
  const { showToast } = useToast();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [comp1Id, setComp1Id] = useState<string>('');
  const [comp2Id, setComp2Id] = useState<string>('');
  const [comp3Id, setComp3Id] = useState<string>('');

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        setLoading(true);
        const res = await api.get('/companies');
        if (res.data.success && res.data.data.length > 0) {
          setCompanies(res.data.data);
          setComp1Id(res.data.data[0]?.id || '');
          setComp2Id(res.data.data[1]?.id || '');
        }
      } catch {
        showToast('Could not load companies for comparison', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchCompanies();
  }, []);

  const getCompany = (id: string) => companies.find((c) => c.id === id);

  const selectedCompanies = [getCompany(comp1Id), getCompany(comp2Id), getCompany(comp3Id)].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-semibold mb-2">
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Decision Intelligence Matrix
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100">
            Side-by-Side Company Comparison
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
            Evaluate and compare recruitment packages, technical rounds, required skills, and BMSCE historical placement trends side-by-side.
          </p>
        </div>

        {/* Company Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={comp1Id}
            onChange={(e) => setComp1Id(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <span className="text-xs font-bold text-slate-400">vs</span>

          <select
            value={comp2Id}
            onChange={(e) => setComp2Id(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={comp3Id}
            onChange={(e) => setComp3Id(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">+ Compare 3rd Company</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison Matrix Table */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm divide-y divide-slate-100 dark:divide-slate-700/60">
            {/* Table Header: Company Names */}
            <thead className="bg-slate-50/70 dark:bg-slate-900/60">
              <tr>
                <th className="p-5 font-bold text-slate-400 uppercase text-xs w-1/4">Evaluation Metric</th>
                {selectedCompanies.map((comp: any) => (
                  <th key={comp.id} className="p-5 font-bold text-slate-800 dark:text-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 font-black text-sm flex items-center justify-center">
                        {comp.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="text-base font-extrabold block">{comp.name}</span>
                        <span className="text-xs font-normal text-slate-400">{comp.industry}</span>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
              {/* Row 1: Typical Annual Package */}
              <tr>
                <td className="p-5 font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  Estimated CTC Package
                </td>
                {selectedCompanies.map((comp: any) => {
                  const isHighTier = comp.categories?.includes('Product-Based') || comp.categories?.includes('Fintech');
                  return (
                    <td key={comp.id} className="p-5">
                      <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        {isHighTier ? '18.0 - 32.0 LPA' : '6.5 - 12.0 LPA'}
                      </span>
                      <span className="block text-[11px] text-slate-400 mt-0.5">
                        Fixed Base: ~80% • Variable: ~20%
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Row 2: Monthly Internship Stipend */}
              <tr>
                <td className="p-5 font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  Internship Stipend
                </td>
                {selectedCompanies.map((comp: any) => (
                  <td key={comp.id} className="p-5 font-bold text-slate-700 dark:text-slate-200">
                    {comp.offersInternship ? '₹45,000 - ₹90,000 / month' : 'Direct Full-Time Only'}
                  </td>
                ))}
              </tr>

              {/* Row 3: Industry Classification */}
              <tr>
                <td className="p-5 font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-500" />
                  Category Classification
                </td>
                {selectedCompanies.map((comp: any) => (
                  <td key={comp.id} className="p-5">
                    <span className="px-2.5 py-1 rounded-md bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 font-semibold">
                      {comp.categories ? (Array.isArray(comp.categories) ? comp.categories.join(', ') : comp.categories) : 'Product-Based'}
                    </span>
                  </td>
                ))}
              </tr>

              {/* Row 4: Hiring Interview Stages */}
              <tr>
                <td className="p-5 font-semibold text-slate-500 dark:text-slate-400">
                  Interview Evaluation Stages
                </td>
                {selectedCompanies.map((comp: any) => {
                  const stages = comp.interviewStages ? (Array.isArray(comp.interviewStages) ? comp.interviewStages : JSON.parse(comp.interviewStages || '[]')) : ['OA Test', 'Technical Round 1', 'HR'];
                  return (
                    <td key={comp.id} className="p-5">
                      <ol className="space-y-1 list-decimal list-inside text-slate-600 dark:text-slate-300">
                        {stages.map((st: string, idx: number) => (
                          <li key={idx}>{st}</li>
                        ))}
                      </ol>
                    </td>
                  );
                })}
              </tr>

              {/* Row 5: Required Technical Skills */}
              <tr>
                <td className="p-5 font-semibold text-slate-500 dark:text-slate-400">
                  Required Technical Stack
                </td>
                {selectedCompanies.map((comp: any) => {
                  const skills = comp.requiredSkills ? (Array.isArray(comp.requiredSkills) ? comp.requiredSkills : JSON.parse(comp.requiredSkills || '[]')) : ['DSA', 'Java', 'SQL'];
                  return (
                    <td key={comp.id} className="p-5">
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((s: string) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 6: BMSCE Recruitment Confirmation */}
              <tr>
                <td className="p-5 font-semibold text-slate-500 dark:text-slate-400">
                  BMSCE Recruitment History
                </td>
                {selectedCompanies.map((comp: any) => (
                  <td key={comp.id} className="p-5">
                    {comp.isRecruitingAtBmsceConfirmed ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Confirmed On-Campus Recruiter
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-slate-400 font-medium">
                        Target Off-Campus / Referral Pool
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
