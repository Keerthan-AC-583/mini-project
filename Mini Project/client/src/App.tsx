import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { BottomNav } from './components/common/BottomNav';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Background3D } from './components/common/Background3D';

// Pages
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';
import { NetworkPage } from './pages/NetworkPage';
import { RoadmapsPage } from './pages/RoadmapsPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { CompanyComparePage } from './pages/CompanyComparePage';
import { PlacementsPage } from './pages/PlacementsPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ExNotePage } from './pages/ExNotePage';
import { MessagesPage } from './pages/MessagesPage';
import { JobsPage } from './pages/JobsPage';
import { MentorshipPage } from './pages/MentorshipPage';
import { ResumeBuilderPage } from './pages/ResumeBuilderPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { PublicProfilePage } from './pages/PublicProfilePage';

export const App: React.FC = () => {
  return (
    <Router>
      <ErrorBoundary>
        <ThemeProvider>
          <LanguageProvider>
            <ToastProvider>
              <AuthProvider>
                <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors pt-16 pb-14 md:pb-0 relative">
                  <Background3D />
                  <div className="relative z-10 flex flex-col flex-1">
                  <Navbar />
                  <main className="flex-1">
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/jobs" element={<JobsPage />} />
                      <Route path="/mentorship" element={<MentorshipPage />} />
                      <Route path="/network" element={<NetworkPage />} />
                      <Route path="/messages" element={<MessagesPage />} />
                      <Route path="/exnote" element={<ExNotePage />} />
                      <Route path="/roadmaps" element={<RoadmapsPage />} />
                      <Route path="/companies" element={<CompaniesPage />} />
                      <Route path="/companies/compare" element={<CompanyComparePage />} />
                      <Route path="/placements" element={<PlacementsPage />} />
                      <Route path="/resources" element={<ResourcesPage />} />
                      <Route path="/resume-builder" element={<ResumeBuilderPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/admin" element={<AdminPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/reset-password" element={<ResetPasswordPage />} />
                      <Route path="/u/:username" element={<PublicProfilePage />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </main>
                  <Footer />
                    <BottomNav />
                  </div>
                </div>
              </AuthProvider>
            </ToastProvider>
          </LanguageProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </Router>
  );
};

export default App;
