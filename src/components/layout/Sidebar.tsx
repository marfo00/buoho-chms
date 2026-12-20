import React, { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardPlus,
  Home,
  Users,
  UserPlus,
  ShieldCheck,
  Building2,
  Network,
  CalendarCheck,
  MapPin,
  Wallet,
  HeartHandshake,
  FolderOpen,
  FileText,
  UserCog,
  ScrollText,
  Settings,
  LogOut,
  X,
  Eye,
  FilePlus2,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { PORTAL_LABELS, ROLE_LABELS, ROLE_TO_PORTAL } from '../../lib/permissions';
import { Role } from '../../types/chms';
import { ChurchLogo } from '../common/ChurchLogo';
import { PersonAvatar } from '../common/PersonAvatar';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}) => {
  const {
    currentUser,
    effectivePortal,
    effectiveRole,
    effectiveAssemblyId,
    effectiveAssemblyName,
    hasPermission,
    setPerspective,
    logout,
  } = useAuth();

  const [settings, setSettings] = useState(() => storageService.getSettings());
  const [assemblies, setAssemblies] = useState(() => storageService.getAssemblies());
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [switcherAssemblyId, setSwitcherAssemblyId] = useState(
    effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central'
  );

  React.useEffect(() => {
    const reload = () => {
      setSettings(storageService.getSettings());
      setAssemblies(storageService.getAssemblies());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const groups: NavGroup[] = [
    {
      title: 'Overview',
      items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      title: 'People & Households',
      items: [
        ...(hasPermission('households.create')
          ? [{ id: 'collection', label: 'Collection Mode', icon: ClipboardPlus, badge: 'Field' }]
          : []),
        ...(hasPermission('households.view')
          ? [{ id: 'households', label: 'Households', icon: Home }]
          : []),
        { id: 'members', label: 'Members', icon: Users },
        ...(hasPermission('members.create')
          ? [{ id: 'membership_registration', label: 'Membership Form', icon: FilePlus2 }]
          : []),
        { id: 'new_members', label: 'New Members', icon: UserPlus },
      ],
    },
    {
      title: 'Church Structure',
      items: [
        { id: 'officers', label: 'Officers', icon: ShieldCheck },
        { id: 'locals', label: 'Local Assemblies', icon: Building2 },
        ...(hasPermission('ministries.view')
          ? [{ id: 'church_data', label: 'Data & Ministries', icon: Network }]
          : []),
      ],
    },
    {
      title: 'Operations',
      items: [
        ...(hasPermission('attendance.view')
          ? [{ id: 'attendance', label: 'Attendance', icon: CalendarCheck }]
          : []),
        ...(hasPermission('visitation.view')
          ? [{ id: 'visitation', label: 'Visitation (DVMS)', icon: MapPin }]
          : []),
      ],
    },
    {
      title: 'Stewardship',
      items: [
        ...(hasPermission('finance.view')
          ? [{ id: 'finance', label: 'Finance & Tithe', icon: Wallet }]
          : []),
        ...(hasPermission('welfare.view')
          ? [{ id: 'welfare', label: 'Officers Welfare', icon: HeartHandshake }]
          : []),
      ],
    },
    {
      title: 'Records & Reports',
      items: [
        ...(hasPermission('documents.view')
          ? [{ id: 'documents', label: 'Minutes & Docs', icon: FolderOpen }]
          : []),
        { id: 'reports', label: 'Reports & Returns', icon: FileText },
      ],
    },
  ];

  if (effectiveRole === 'superadmin' || hasPermission('membership_form.configure')) {
    groups.push({
      title: 'Administration',
      items: [
        ...(hasPermission('membership_form.configure')
          ? [{ id: 'form_config', label: 'Form Builder', icon: SlidersHorizontal }]
          : []),
        ...(effectiveRole === 'superadmin'
          ? [
              { id: 'users', label: 'User Accounts', icon: UserCog },
              { id: 'audit', label: 'Audit Logs', icon: ScrollText },
              { id: 'settings', label: 'System Settings', icon: Settings },
            ]
          : []),
      ],
    });
  }

  const handleSwitchPerspective = (role: Role) => {
    if (role === 'superadmin') {
      setPerspective(null);
      onSelectTab('dashboard');
      setShowSwitcher(false);
      return;
    }
    const portalType = ROLE_TO_PORTAL[role];
    const targetAsm = assemblies.find((a) => a.id === switcherAssemblyId) || assemblies[0];
    setPerspective({
      role,
      portalType,
      assemblyId: portalType === 'local_assembly' ? targetAsm?.id : undefined,
      assemblyName: portalType === 'local_assembly' ? targetAsm?.name : undefined,
    });
    onSelectTab('dashboard');
    setShowSwitcher(false);
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0B1B4F] text-white w-[264px] select-none">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <ChurchLogo
          size="md"
          label={settings.logoLabel || settings.districtName}
          customLogoUrl={settings.logoUrl}
          showSubtext
        />
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scope Summary */}
      <div className="px-4 py-2.5 border-b border-white/10 bg-[#08153E] text-[11px]">
        <div className="font-semibold text-[#F8C300] uppercase tracking-wider">
          {PORTAL_LABELS[effectivePortal]} Portal
        </div>
        <div className="text-slate-300 truncate mt-0.5">
          {effectiveAssemblyName || settings.districtName}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {groups
          .filter((g) => g.items.length > 0)
          .map((group) => (
            <div key={group.title}>
              <div className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] rounded-xl text-[13px] font-medium transition-colors cursor-pointer text-left ${
                        active
                          ? 'bg-[#12307D] text-white ring-1 ring-[#F8C300]/40'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-[#F8C300]' : 'text-slate-400'}`}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#F8C300]">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
      </nav>

      {/* Superadmin Perspective Switcher */}
      {currentUser?.role === 'superadmin' && (
        <div className="px-3 py-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => setShowSwitcher((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Eye className="w-3.5 h-3.5 text-[#F8C300]" />
              Switch Perspective
            </span>
            <span className="text-[10px] text-slate-400">{showSwitcher ? 'Hide' : 'Open'}</span>
          </button>

          {showSwitcher && (
            <div className="mt-2 p-2.5 rounded-xl bg-[#08153E] border border-white/10 space-y-2 text-xs">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Assembly Scope</div>
              <select
                value={switcherAssemblyId}
                onChange={(e) => setSwitcherAssemblyId(e.target.value)}
                className="w-full bg-[#0B1B4F] border border-white/15 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
              >
                {assemblies.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 gap-1 pt-1">
                {(
                  [
                    'superadmin',
                    'district_pastor',
                    'district_clerk',
                    'local_presiding_elder',
                    'local_secretary',
                  ] as Role[]
                ).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleSwitchPerspective(role)}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                      effectiveRole === role
                        ? 'bg-[#F8C300] text-[#0B1B4F] font-semibold'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {ROLE_LABELS[role]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* User Footer */}
      <div className="p-3 border-t border-white/10 flex items-center gap-2.5 shrink-0">
        <PersonAvatar name={currentUser?.name || 'User'} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-white truncate">{currentUser?.name}</div>
          <div className="text-[10px] text-slate-400 truncate">{ROLE_LABELS[effectiveRole]}</div>
        </div>
        <button
          type="button"
          onClick={logout}
          title="Sign out"
          aria-label="Sign out"
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:flex shrink-0 h-screen sticky top-0 border-r border-slate-200">
        {navContent}
      </aside>

      {/* Mobile & Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
