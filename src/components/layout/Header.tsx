import React, { useState } from 'react';
import { Menu, Search, X, Wifi, WifiOff, ClipboardPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../lib/permissions';
import { PersonAvatar } from '../common/PersonAvatar';
import { ChurchLogo } from '../common/ChurchLogo';
import { storageService } from '../../services/storageService';

interface HeaderProps {
  title: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onQuickCollect?: () => void;
  isOnline: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onQuickCollect,
  isOnline,
}) => {
  const { currentUser, effectiveRole, effectiveAssemblyName, hasPermission } = useAuth();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [settings, setSettings] = useState(() => storageService.getSettings());

  React.useEffect(() => {
    const reload = () => setSettings(storageService.getSettings());
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="h-15 px-3 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="lg:hidden shrink-0">
            <ChurchLogo
              size="sm"
              label={settings.logoLabel || settings.districtName}
              customLogoUrl={settings.logoUrl}
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate leading-tight">
              {title}
            </h1>
            <p className="text-[11px] text-slate-500 truncate">
              {effectiveAssemblyName || settings.districtName} &middot; {ROLE_LABELS[effectiveRole]}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Desktop & Tablet search */}
          <div className="hidden md:flex items-center relative w-52 xl:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search current view..."
              aria-label="Search current view"
              className="w-full h-9 pl-8.5 pr-7 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#12307D]/15 focus:border-[#12307D]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile search toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Connectivity indicator */}
          <span
            title={isOnline ? 'Online' : 'Offline — records save locally'}
            className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg ${
              isOnline ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online' : 'Offline'}
          </span>

          {hasPermission('households.create') && onQuickCollect && (
            <button
              type="button"
              onClick={onQuickCollect}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardPlus className="w-3.5 h-3.5 text-[#F8C300]" />
              Collect
            </button>
          )}

          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-200">
            <PersonAvatar name={currentUser?.name || 'User'} size="xs" />
          </div>
        </div>
      </div>

      {/* Mobile expandable search */}
      {mobileSearchOpen && (
        <div className="md:hidden px-3 pb-3 animate-fadeIn">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search current view..."
              className="w-full h-10 pl-9 pr-9 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#12307D]"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setMobileSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 cursor-pointer"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
