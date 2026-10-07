import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Search, Bell, MapPin, Shield, Calendar } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onSearch?: (term: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, onSearch }) => {
  const { effectivePortal, effectiveJurisdiction, effectiveAssemblyName, currentUser } = useAuth();

  const getJurisdictionBadge = () => {
    if (effectiveJurisdiction === 'global') {
      return {
        label: 'Global Administrative Jurisdiction',
        color: 'bg-purple-50 text-purple-700 border-purple-200',
      };
    }
    if (effectiveJurisdiction === 'district') {
      return {
        label: 'Buoho District (District-Wide)',
        color: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    }
    return {
      label: effectiveAssemblyName || 'Local Assembly Jurisdiction',
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  };

  const badge = getJurisdictionBadge();

  return (
    <header className="bg-white border-b border-slate-200/80 px-8 py-4 sticky top-0 z-30 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h2>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.color}`}
          >
            <MapPin className="w-3 h-3" />
            {badge.label}
          </span>
        </div>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        {/* Search Input */}
        <div className="relative w-64 md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search records, members, officers..."
            onChange={(e) => onSearch && onSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
          />
        </div>

        {/* Date display */}
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>

        {/* Notifications mock / active icon */}
        <div className="relative">
          <button className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer relative">
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-amber-500 absolute top-1.5 right-1.5 ring-2 ring-white"></span>
          </button>
        </div>

        {/* User avatar and role pill */}
        <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs ring-2 ring-amber-400/20">
            {currentUser?.name
              ? currentUser.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
              : 'CH'}
          </div>
          <div className="hidden sm:block text-left leading-tight">
            <div className="text-xs font-semibold text-slate-900 truncate max-w-[140px]">
              {currentUser?.name}
            </div>
            <div className="text-[10px] text-slate-500 font-medium capitalize">
              {currentUser?.role.replace(/_/g, ' ')}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
