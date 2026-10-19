import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { ChurchLogo } from '../common/ChurchLogo';
import { PersonAvatar } from '../common/PersonAvatar';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  ShieldCheck,
  Church,
  CalendarCheck,
  HeartHandshake,
  FileText,
  UserCog,
  Settings,
  History,
  LogOut,
  Eye,
  X,
  ChevronRight,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isOpen = false,
  onClose,
}) => {
  const {
    currentUser,
    effectivePortal,
    effectiveRole,
    effectiveAssemblyName,
    logout,
    switchPerspective,
    perspective,
  } = useAuth();

  // Navigation Items per Portal
  const getNavItems = () => {
    switch (effectivePortal) {
      case 'superadmin':
        return [
          { id: 'dashboard', label: 'System Dashboard', icon: LayoutDashboard },
          { id: 'members', label: 'Members Directory', icon: Users },
          { id: 'new_members', label: 'New Members & Movement', icon: UserPlus },
          { id: 'officers', label: 'Officers Directory', icon: ShieldCheck },
          { id: 'locals', label: 'Local Assemblies', icon: Church },
          { id: 'attendance', label: 'Attendance Administration', icon: CalendarCheck },
          { id: 'welfare', label: 'Officers Welfare (WhatsApp)', icon: HeartHandshake, badge: 'WhatsApp' },
          { id: 'reports', label: 'Reports & Returns', icon: FileText },
          { id: 'users', label: 'User Accounts (IT)', icon: UserCog, highlight: true },
          { id: 'audit', label: 'Audit Logs', icon: History },
          { id: 'settings', label: 'System Settings', icon: Settings },
        ];

      case 'district_pastor':
        return [
          { id: 'dashboard', label: 'Pastoral Dashboard', icon: LayoutDashboard },
          { id: 'members', label: 'District Members', icon: Users },
          { id: 'new_members', label: 'New Members & Transfers', icon: UserPlus },
          { id: 'officers', label: 'District Officers', icon: ShieldCheck },
          { id: 'welfare', label: 'Officers Welfare (WhatsApp)', icon: HeartHandshake, badge: 'WhatsApp' },
          { id: 'locals', label: 'Local Assemblies', icon: Church },
          { id: 'reports', label: 'District Reports & Returns', icon: FileText },
        ];

      case 'district_secretariat':
        return [
          { id: 'dashboard', label: 'Secretariat Dashboard', icon: LayoutDashboard },
          { id: 'members', label: 'Member Compilation', icon: Users },
          { id: 'new_members', label: 'New Members Compilation', icon: UserPlus },
          { id: 'officers', label: 'Officers Directory', icon: ShieldCheck },
          { id: 'locals', label: 'Local Compilation Status', icon: Church },
          { id: 'welfare', label: 'Officers Welfare (WhatsApp)', icon: HeartHandshake, badge: 'WhatsApp' },
          { id: 'reports', label: 'Reports & District Returns', icon: FileText },
        ];

      case 'local_assembly':
        return [
          { id: 'dashboard', label: 'Local Dashboard', icon: LayoutDashboard },
          { id: 'members', label: 'Local Assembly Members', icon: Users },
          { id: 'new_members', label: 'New Converts & Transfers', icon: UserPlus },
          { id: 'officers', label: 'Local Officers', icon: ShieldCheck },
          { id: 'attendance', label: 'Service Attendance', icon: CalendarCheck },
          { id: 'reports', label: 'Submit District Return', icon: FileText },
        ];

      default:
        return [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }];
    }
  };

  const navItems = getNavItems();

  const getPortalLabel = () => {
    switch (effectivePortal) {
      case 'superadmin':
        return 'SUPERADMIN PORTAL';
      case 'district_pastor':
        return 'DIST. PASTOR PORTAL';
      case 'district_secretariat':
        return 'SECRETARIAT PORTAL';
      case 'local_assembly':
        return 'LOCAL PRESIDING ELDER';
    }
  };

  const isSuperadminUser = currentUser?.role === 'superadmin';

  const handleItemClick = (id: string) => {
    onSelectTab(id);
    if (onClose) {
      onClose();
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#080E24] text-slate-300 border-r border-slate-800/80 select-none shadow-2xl">
      {/* Brand & Church Identity */}
      <div className="p-4 sm:p-5 border-b border-slate-800/80 bg-[#060A1B] relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ChurchLogo size={42} />
            <div className="overflow-hidden">
              <h1 className="font-extrabold text-white text-sm sm:text-base leading-tight tracking-tight">
                BUOHO DISTRICT
              </h1>
              <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mt-0.5">
                The Church of Pentecost
              </p>
            </div>
          </div>

          {/* Close button for mobile and tablet */}
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Portal Type Badge */}
        <div className="mt-3.5 pt-3 border-t border-slate-800/60 flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[10px] font-extrabold tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            {getPortalLabel()}
          </div>
          {effectivePortal === 'local_assembly' && effectiveAssemblyName && (
            <span className="text-[10px] text-slate-400 font-medium truncate max-w-[120px]">
              {effectiveAssemblyName.replace(' Assembly', '')}
            </span>
          )}
        </div>
      </div>

      {/* Superadmin Perspective Switcher Tool */}
      {isSuperadminUser && (
        <div className="px-3 pt-3 pb-2 border-b border-slate-800/60 bg-slate-900/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between px-1">
            <span className="flex items-center gap-1 text-amber-400 font-semibold">
              <Eye className="w-3 h-3" /> Inspect Portal View
            </span>
            {perspective && (
              <span className="text-[9px] bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded font-extrabold">
                ACTIVE
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 px-0.5 text-[11px]">
            <button
              onClick={() => switchPerspective('superadmin')}
              className={`px-2 py-1.5 rounded-lg text-left transition-all font-medium truncate cursor-pointer ${
                effectiveRole === 'superadmin' && !perspective
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Superadmin
            </button>
            <button
              onClick={() => switchPerspective('district_pastor')}
              className={`px-2 py-1.5 rounded-lg text-left transition-all font-medium truncate cursor-pointer ${
                perspective?.effectiveRole === 'district_pastor'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Dist. Pastor
            </button>
            <button
              onClick={() => switchPerspective('district_clerk')}
              className={`px-2 py-1.5 rounded-lg text-left transition-all font-medium truncate cursor-pointer ${
                perspective?.effectiveRole === 'district_clerk'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Secretariat
            </button>
            <button
              onClick={() => switchPerspective('local_presiding_elder', 'loc-buoho-central')}
              className={`px-2 py-1.5 rounded-lg text-left transition-all font-medium truncate cursor-pointer ${
                perspective?.effectiveRole === 'local_presiding_elder'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Presiding Elder
            </button>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
          Workspace Modules
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group text-left cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-amber-400/20 via-amber-400/10 to-transparent text-amber-300 border-l-3 border-[#F5BA13] shadow-xs'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                  isActive ? 'text-amber-400' : 'text-slate-400 group-hover:text-amber-400/80'
                }`}
              />
              <span className="truncate flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  {item.badge}
                </span>
              )}
              {item.highlight && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 font-bold border border-blue-500/30">
                  IT
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Info & Logout Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-[#060A1B]">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-slate-900/70 border border-slate-800/80">
          <PersonAvatar
            photoUrl={currentUser?.avatar}
            name={currentUser?.name || 'Officer'}
            role={currentUser?.role}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white truncate">
              {currentUser?.name || 'Officer'}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              @{currentUser?.username || 'user'}
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign Out"
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Large Screen Sidebar (lg and above) */}
      <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 min-h-screen sticky top-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Drawer Overlay (below lg) */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex animate-fadeIn">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs transition-opacity"
            onClick={onClose}
          />
          {/* Sliding Drawer */}
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
