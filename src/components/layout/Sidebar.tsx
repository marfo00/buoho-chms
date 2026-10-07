import React from 'react';
import { useAuth } from '../../context/AuthContext';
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
  ChevronDown,
  Eye,
  Cross,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab }) => {
  const { currentUser, effectivePortal, effectiveRole, effectiveAssemblyName, logout, switchPerspective, perspective } = useAuth();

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
          { id: 'welfare', label: 'Officers Welfare (WhatsApp)', icon: HeartHandshake },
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
          { id: 'welfare', label: 'Officers Welfare (WhatsApp)', icon: HeartHandshake },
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
          { id: 'welfare', label: 'Officers Welfare (WhatsApp)', icon: HeartHandshake },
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
        return 'DISTRICT PASTOR PORTAL';
      case 'district_secretariat':
        return 'SECRETARIAT / CLERK PORTAL';
      case 'local_assembly':
        return `LOCAL PRESIDING ELDER PORTAL`;
    }
  };

  const isSuperadminUser = currentUser?.role === 'superadmin';

  return (
    <aside className="w-64 bg-[#0B132B] text-slate-300 flex flex-col shrink-0 min-h-screen border-r border-slate-800 select-none shadow-xl">
      {/* Brand & Church Identity */}
      <div className="p-5 border-b border-slate-800/80 bg-[#080E1F]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#B38F20] flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/10">
            <Cross className="w-5 h-5 text-slate-950" />
          </div>
          <div className="overflow-hidden">
            <h1 className="font-bold text-white text-base leading-snug tracking-tight">
              BUOHO DISTRICT
            </h1>
            <p className="text-[11px] font-medium text-amber-400 uppercase tracking-wider">
              The Church of Pentecost
            </p>
          </div>
        </div>

        {/* Portal Type Badge */}
        <div className="mt-4 pt-3 border-t border-slate-800/60">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-400/10 border border-amber-400/30 text-amber-400 text-[10px] font-bold tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            {getPortalLabel()}
          </div>
          {effectivePortal === 'local_assembly' && effectiveAssemblyName && (
            <div className="text-[11px] text-slate-400 mt-1 font-medium truncate">
              {effectiveAssemblyName}
            </div>
          )}
        </div>
      </div>

      {/* Superadmin Perspective Switcher Tool */}
      {isSuperadminUser && (
        <div className="px-3 pt-3 pb-1 border-b border-slate-800/60 bg-slate-900/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between px-2">
            <span className="flex items-center gap-1 text-amber-400/90">
              <Eye className="w-3 h-3" /> Inspect Jurisdiction
            </span>
            {perspective && (
              <span className="text-[9px] bg-amber-400 text-slate-950 px-1 rounded font-bold">ACTIVE</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 px-1 pb-2 text-[11px]">
            <button
              onClick={() => switchPerspective('superadmin')}
              className={`px-2 py-1.5 rounded text-left transition-all font-medium truncate cursor-pointer ${
                effectiveRole === 'superadmin' && !perspective
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Superadmin
            </button>
            <button
              onClick={() => switchPerspective('district_pastor')}
              className={`px-2 py-1.5 rounded text-left transition-all font-medium truncate cursor-pointer ${
                perspective?.effectiveRole === 'district_pastor'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Dist. Pastor
            </button>
            <button
              onClick={() => switchPerspective('district_clerk')}
              className={`px-2 py-1.5 rounded text-left transition-all font-medium truncate cursor-pointer ${
                perspective?.effectiveRole === 'district_clerk'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Secretariat
            </button>
            <button
              onClick={() => switchPerspective('local_presiding_elder', 'loc-buoho-central')}
              className={`px-2 py-1.5 rounded text-left transition-all font-medium truncate cursor-pointer ${
                perspective?.effectiveRole === 'local_presiding_elder'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Buoho Central
            </button>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
          Primary Navigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all group text-left cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-amber-400/20 to-amber-400/5 text-amber-300 border-l-3 border-[#D4AF37] pl-3'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-105 ${
                  isActive ? 'text-amber-400' : 'text-slate-400 group-hover:text-slate-300'
                }`}
              />
              <span className="truncate">{item.label}</span>
              {item.highlight && (
                <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold border border-blue-500/30">
                  IT
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Information & Sign Out */}
      <div className="p-3 border-t border-slate-800/80 bg-[#080E1F]">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-slate-900/60 border border-slate-800/50">
          <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-amber-400 text-xs shrink-0">
            {currentUser?.name
              ? currentUser.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
              : 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white truncate">
              {currentUser?.name || 'Authorized Officer'}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              @{currentUser?.username || 'user'}
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign Out"
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
