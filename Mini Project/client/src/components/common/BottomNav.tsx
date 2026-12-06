import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutDashboard, Briefcase, Compass, Users, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();
  const { t } = useLanguage();

  const navItems = [
    { name: t('feed'), path: '/', icon: Home },
    { name: t('dashboard'), path: '/dashboard', icon: LayoutDashboard },
    { name: t('jobs'), path: '/jobs', icon: Briefcase },
    { name: t('roadmaps'), path: '/roadmaps', icon: Compass },
    { name: t('network'), path: '/network', icon: Users },
    { name: 'Profile', path: user ? '/profile' : '/login', icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-navy-950/95 backdrop-blur-md border-t border-navy-800 text-slate-300 shadow-2xl safe-area-pb">
      <div className="grid grid-cols-6 h-14">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center py-1 transition-all ${
                isActive
                  ? 'text-brand-400 font-semibold scale-105'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-brand-400' : 'text-slate-400'}`} />
              <span className="text-[10px] truncate max-w-[50px] leading-tight">
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
