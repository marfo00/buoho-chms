import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { PerspectiveBanner } from './components/layout/PerspectiveBanner';
import { LoginView } from './components/auth/LoginView';

// Dashboards
import { SuperadminDashboard } from './components/dashboard/SuperadminDashboard';
import { DistrictPastorDashboard } from './components/dashboard/DistrictPastorDashboard';
import { DistrictSecretariatDashboard } from './components/dashboard/DistrictSecretariatDashboard';
import { LocalAssemblyDashboard } from './components/dashboard/LocalAssemblyDashboard';

// Core modules
import { OfficersDirectoryView } from './components/officers/OfficersDirectoryView';
import { MembersDirectoryView } from './components/members/MembersDirectoryView';
import { NewMembersView } from './components/members/NewMembersView';
import { OfficersWelfareView } from './components/welfare/OfficersWelfareView';
import { ReportsReturnsView } from './components/reports/ReportsReturnsView';
import { AttendanceAdminView } from './components/attendance/AttendanceAdminView';
import { LocalAssembliesView } from './components/locals/LocalAssembliesView';

// Superadmin modules
import { UserManagementView } from './components/admin/UserManagementView';
import { AuditLogsView } from './components/admin/AuditLogsView';
import { SystemSettingsView } from './components/admin/SystemSettingsView';

import {
  ShieldAlert,
  LayoutDashboard,
  Users,
  ShieldCheck,
  HeartHandshake,
  FileText,
  Menu,
} from 'lucide-react';

const MainAppContent: React.FC = () => {
  const { currentUser, effectivePortal, effectiveRole, hasPermission } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return <LoginView />;
  }

  // Security guard for restricted routes
  const isAuthorizedTab = (tab: string): boolean => {
    if (tab === 'users' || tab === 'audit' || tab === 'settings') {
      return effectiveRole === 'superadmin';
    }
    if (tab === 'welfare') {
      return (
        effectiveRole === 'superadmin' ||
        effectiveRole === 'district_pastor' ||
        effectiveRole === 'district_clerk'
      );
    }
    if (tab === 'attendance' && effectivePortal !== 'superadmin' && effectivePortal !== 'local_assembly') {
      return false;
    }
    return true;
  };

  const handleSelectTab = (tab: string) => {
    if (!isAuthorizedTab(tab)) {
      return;
    }
    setCurrentTab(tab);
    setMobileMenuOpen(false);
  };

  // Determine page title
  const getPageTitle = () => {
    switch (currentTab) {
      case 'dashboard':
        if (effectivePortal === 'superadmin') return 'System Administration Dashboard';
        if (effectivePortal === 'district_pastor') return 'District Pastoral Dashboard';
        if (effectivePortal === 'district_secretariat') return 'Secretariat Compilation Dashboard';
        return 'Local Presiding Elder Workspace';
      case 'members':
        return 'Church Members Directory';
      case 'new_members':
        return 'New Members & Movement Registry';
      case 'officers':
        return 'Church Officers Directory';
      case 'locals':
        return 'Local Assemblies Register';
      case 'attendance':
        return 'Service Attendance Administration';
      case 'welfare':
        return 'Officers Welfare & WhatsApp Reconciliation';
      case 'reports':
        return 'Official Reports & District Returns';
      case 'users':
        return 'System User Accounts & Security';
      case 'audit':
        return 'Security Audit Logs';
      case 'settings':
        return 'System Configuration & Settings';
      default:
        return 'Dashboard';
    }
  };

  // Render appropriate view
  const renderCurrentView = () => {
    if (!isAuthorizedTab(currentTab)) {
      return (
        <div className="bg-white rounded-2xl p-8 sm:p-12 border border-rose-200 text-center max-w-lg mx-auto mt-8 sm:mt-12 shadow-sm">
          <ShieldAlert className="w-12 h-12 text-rose-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">Access Restricted</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Your authenticated role and jurisdiction do not have authorization to view this administrative module.
          </p>
          <button
            onClick={() => setCurrentTab('dashboard')}
            className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      );
    }

    switch (currentTab) {
      case 'dashboard':
        if (effectivePortal === 'superadmin') return <SuperadminDashboard onNavigate={handleSelectTab} />;
        if (effectivePortal === 'district_pastor') return <DistrictPastorDashboard onNavigate={handleSelectTab} />;
        if (effectivePortal === 'district_secretariat') return <DistrictSecretariatDashboard onNavigate={handleSelectTab} />;
        return <LocalAssemblyDashboard onNavigate={handleSelectTab} />;

      case 'members':
        return <MembersDirectoryView />;

      case 'new_members':
        return <NewMembersView />;

      case 'officers':
        return <OfficersDirectoryView />;

      case 'locals':
        return <LocalAssembliesView />;

      case 'attendance':
        return <AttendanceAdminView />;

      case 'welfare':
        return <OfficersWelfareView />;

      case 'reports':
        return <ReportsReturnsView />;

      case 'users':
        return <UserManagementView />;

      case 'audit':
        return <AuditLogsView />;

      case 'settings':
        return <SystemSettingsView />;

      default:
        return <SuperadminDashboard onNavigate={handleSelectTab} />;
    }
  };

  const hasWelfareAccess =
    effectiveRole === 'superadmin' ||
    effectiveRole === 'district_pastor' ||
    effectiveRole === 'district_clerk';

  return (
    <div className="min-h-screen bg-[#F4F6FB] flex flex-col font-sans text-slate-800 antialiased selection:bg-amber-400 selection:text-slate-950">
      <PerspectiveBanner />
      <div className="flex-1 flex min-w-0">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={handleSelectTab}
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0 min-h-screen">
          <Header
            title={getPageTitle()}
            subtitle="Buoho District • The Church of Pentecost"
            onSearch={setSearchQuery}
            onToggleMobileMenu={() => setMobileMenuOpen(true)}
          />
          <main className="flex-1 p-3.5 sm:p-6 md:p-8 pb-24 md:pb-8 overflow-y-auto max-w-7xl w-full mx-auto">
            {renderCurrentView()}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (Handset & Phone UX with safe area) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#070D22]/95 backdrop-blur-lg border-t border-slate-800/80 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-30 flex items-center justify-around shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
        <button
          onClick={() => handleSelectTab('dashboard')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            currentTab === 'dashboard'
              ? 'text-amber-400 bg-amber-400/10 font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          onClick={() => handleSelectTab('members')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            currentTab === 'members'
              ? 'text-amber-400 bg-amber-400/10 font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Members</span>
        </button>

        <button
          onClick={() => handleSelectTab('officers')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            currentTab === 'officers'
              ? 'text-amber-400 bg-amber-400/10 font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Officers</span>
        </button>

        {hasWelfareAccess ? (
          <button
            onClick={() => handleSelectTab('welfare')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              currentTab === 'welfare'
                ? 'text-amber-400 bg-amber-400/10 font-black'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Welfare</span>
          </button>
        ) : (
          <button
            onClick={() => handleSelectTab('reports')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              currentTab === 'reports'
                ? 'text-amber-400 bg-amber-400/10 font-black'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Returns</span>
          </button>
        )}

        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
