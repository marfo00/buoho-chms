import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ChurchLogo } from '../common/ChurchLogo';
import { PersonAvatar } from '../common/PersonAvatar';
import { Search, Bell, MapPin, Menu, X, Calendar, User, Shield } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onSearch?: (term: string) => void;
  onToggleMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  onSearch,
  onToggleMobileMenu,
}) => {
  const { effectivePortal, effectiveJurisdiction, effectiveAssemblyName, currentUser } = useAuth();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const getJurisdictionBadge = () => {
    if (effectiveJurisdiction === 'global') {
      return {
        label: 'Global Admin',
        color: 'bg-purple-50 text-purple-700 border-purple-200',
      };
    }
    if (effectiveJurisdiction === 'district') {
      return {
        label: 'Buoho District',
        color: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    }
    return {
      label: effectiveAssemblyName ? effectiveAssemblyName.replace(' Assembly', '') : 'Local Assembly',
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  };

  const badge = getJurisdictionBadge();

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3.5 sticky top-0 z-20 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Hamburger menu (mobile & tablet) & Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {onToggleMobileMenu && (
            <button
              onClick={onToggleMobileMenu}
              className="lg:hidden p-2 -ml-1 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="lg:hidden shrink-0">
            <ChurchLogo size={32} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 tracking-tight truncate">
                {title}
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold border ${badge.color} shrink-0`}
              >
                <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span className="truncate max-w-[120px] sm:max-w-none">{badge.label}</span>
              </span>
            </div>
            {subtitle && (
              <p className="hidden sm:block text-[11px] text-slate-500 mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop Search */}
          <div className="relative hidden lg:block w-48 xl:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search records, members..."
              onChange={(e) => onSearch && onSearch(e.target.value)}
              className="w-full pl-8.5 pr-3 py-1.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
            />
          </div>

          {/* Mobile/Tablet search toggle */}
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            aria-label="Search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Calendar date tag for tablet/desktop */}
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-medium">
            <Calendar className="w-3.5 h-3.5 text-amber-600" />
            <span>
              {new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>

          {/* User Avatar & Name */}
          <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200/80">
            <PersonAvatar
              photoUrl={currentUser?.avatar}
              name={currentUser?.name || 'User'}
              role={currentUser?.role}
              size="sm"
            />
            <div className="hidden lg:block text-left leading-tight">
              <div className="text-xs font-bold text-slate-900 truncate max-w-[130px]">
                {currentUser?.name}
              </div>
              <div className="text-[10px] text-slate-500 font-semibold capitalize truncate max-w-[130px]">
                {currentUser?.role.replace(/_/g, ' ')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 md:hidden animate-fadeIn">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              placeholder="Search members, officers, records..."
              onChange={(e) => onSearch && onSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>
      )}
    </header>
  );
};
