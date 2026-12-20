import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastProvider } from './components/common/ToastProvider';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { PerspectiveBanner } from './components/layout/PerspectiveBanner';
import { LoginView } from './components/auth/LoginView';

// Dashboards
import { SuperadminDashboard } from './components/dashboard/SuperadminDashboard';
import { DistrictPastorDashboard } from './components/dashboard/DistrictPastorDashboard';
import { DistrictSecretariatDashboard } from './components/dashboard/DistrictSecretariatDashboard';
import { LocalAssemblyDashboard } from './components/dashboard/LocalAssemblyDashboard';

// Core & New Modules
import { HouseholdCollectionView } from './components/collection/HouseholdCollectionView';
import { HouseholdsDirectoryView } from './components/households/HouseholdsDirectoryView';
import { MembersDirectoryView } from './components/members/MembersDirectoryView';
import { NewMembersView } from './components/members/NewMembersView';
import { MembershipRegistrationForm } from './components/members/MembershipRegistrationForm';
import { MembershipFormBuilderView } from './components/members/MembershipFormBuilderView';
import { OfficersDirectoryView } from './components/officers/OfficersDirectoryView';
import { LocalAssembliesView } from './components/locals/LocalAssembliesView';
import { ChurchDataView } from './components/churchdata/ChurchDataView';
import { AttendanceAdminView } from './components/attendance/AttendanceAdminView';
import { VisitationView } from './components/visitation/VisitationView';
import { FinanceView } from './components/finance/FinanceView';
import { OfficersWelfareView } from './components/welfare/OfficersWelfareView';
import { DocumentsView } from './components/documents/DocumentsView';
import { ReportsReturnsView } from './components/reports/ReportsReturnsView';

// Superadmin Modules
import { UserManagementView } from './components/admin/UserManagementView';
import { AuditLogsView } from './components/admin/AuditLogsView';
import { SystemSettingsView } from './components/admin/SystemSettingsView';

import {
  ShieldAlert,
  LayoutDashboard,
  ClipboardPlus,
  Home,
  Users,
  Menu,
} from 'lucide-react';

const TAB_TITLES: Record<string, string> = {
  dashboard: 'District & Assembly Overview',
  collection: 'Household Data Collection',
  households: 'Households Directory',
  members: 'Church Members Directory',
  membership_registration: 'Church Membership Registration Form',
  new_members: 'New Members & Converts',
  form_config: 'Membership Form Configuration',
  officers: 'Church Officers Directory',
  locals: 'Local Assemblies Register',
  church_data: 'District Data & Ministries',
  attendance: 'Attendance Management',
  visitation: 'District Visitation (DVMS)',
  finance: 'Finance & Tithe Ledger',
  welfare: 'Officers Welfare Reconciliation',
  documents: 'Minutes, Documents & Templates',
  reports: 'Official Reports & Returns',
  users: 'User Accounts & Access',
  audit: 'Security Audit Logs',
  settings: 'System Settings & Sync',
};

const MainAppContent: React.FC = () => {
  const { currentUser, effectivePortal, effectiveRole, hasPermission } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Reset tab cleanly on user change or logout
  useEffect(() => {
    setCurrentTab('dashboard');
    setSearchQuery('');
  }, [currentUser?.id]);

  if (!currentUser) {
    return <LoginView />;
  }

  const isAuthorizedTab = (tab: string): boolean => {
    switch (tab) {
      case 'users':
      case 'audit':
      case 'settings':
        return effectiveRole === 'superadmin';
      case 'form_config':
        return effectiveRole === 'superadmin' || hasPermission('membership_form.configure');
      case 'membership_registration':
        return hasPermission('members.create');
      case 'collection':
        return hasPermission('households.create');
      case 'households':
        return hasPermission('households.view');
      case 'attendance':
        return hasPermission('attendance.view');
      case 'visitation':
        return hasPermission('visitation.view');
      case 'church_data':
        return hasPermission('ministries.view');
      case 'finance':
        return hasPermission('finance.view');
      case 'welfare':
        return hasPermission('welfare.view');
      case 'documents':
        return hasPermission('documents.view');
      default:
        return true;
    }
  };

  const handleSelectTab = (tab: string) => {
    if (!isAuthorizedTab(tab)) return;
    setCurrentTab(tab);
    setSearchQuery('');
    setMobileMenuOpen(false);
  };

  const getTitle = () => {
    if (currentTab === 'dashboard') {
      if (effectivePortal === 'superadmin') return 'System Administration Dashboard';
      if (effectivePortal === 'district_pastor') return 'District Pastoral Dashboard';
      if (effectivePortal === 'district_secretariat') return 'District Secretariat Dashboard';
      return 'Local Assembly Workspace';
    }
    return TAB_TITLES[currentTab] || 'Dashboard';
  };

  const renderView = () => {
    if (!isAuthorizedTab(currentTab)) {
      return (
        <div className="bg-white rounded-2xl p-8 border border-rose-200 text-center max-w-lg mx-auto mt-10">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Access Restricted</h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Your authenticated role and jurisdiction do not have permission to view this module.
          </p>
          <button
            type="button"
            onClick={() => handleSelectTab('dashboard')}
            className="mt-4 px-4 py-2 bg-[#0B1B4F] text-white rounded-xl text-xs font-semibold cursor-pointer"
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
      case 'collection':
        return <HouseholdCollectionView onNavigate={handleSelectTab} />;
      case 'households':
        return <HouseholdsDirectoryView searchQuery={searchQuery} onNavigate={handleSelectTab} />;
      case 'members':
        return <MembersDirectoryView searchQuery={searchQuery} />;
      case 'membership_registration':
        return <MembershipRegistrationForm />;
      case 'form_config':
        return <MembershipFormBuilderView />;
      case 'new_members':
        return <NewMembersView searchQuery={searchQuery} />;
      case 'officers':
        return <OfficersDirectoryView searchQuery={searchQuery} />;
      case 'locals':
        return <LocalAssembliesView searchQuery={searchQuery} />;
      case 'church_data':
        return <ChurchDataView searchQuery={searchQuery} />;
      case 'attendance':
        return <AttendanceAdminView searchQuery={searchQuery} />;
      case 'visitation':
        return <VisitationView searchQuery={searchQuery} />;
      case 'finance':
        return <FinanceView searchQuery={searchQuery} />;
      case 'welfare':
        return <OfficersWelfareView searchQuery={searchQuery} />;
      case 'documents':
        return <DocumentsView searchQuery={searchQuery} />;
      case 'reports':
        return <ReportsReturnsView searchQuery={searchQuery} />;
      case 'users':
        return <UserManagementView />;
      case 'audit':
        return <AuditLogsView searchQuery={searchQuery} />;
      case 'settings':
        return <SystemSettingsView />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] overflow-x-clip w-full">
      <Sidebar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <PerspectiveBanner onResetTab={() => setCurrentTab('dashboard')} />
        <Header
          title={getTitle()}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickCollect={() => handleSelectTab('collection')}
          isOnline={isOnline}
        />

        <main className="flex-1 p-3.5 sm:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto min-w-0">
          {renderView()}
        </main>
      </div>

      {/* Fixed Mobile & Tablet Portrait Bottom Navigation (fixes 768px-1023px dead zone) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 pb-safe"
        aria-label="Mobile navigation"
      >
        {[
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'collection', label: 'Collect', icon: ClipboardPlus },
          { id: 'households', label: 'Houses', icon: Home },
          { id: 'members', label: 'Members', icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[56px] text-[10px] font-medium cursor-pointer ${
                active ? 'text-[#0B1B4F] font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${active ? 'text-[#12307D]' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center min-h-[56px] text-[10px] font-medium text-slate-500 cursor-pointer"
        >
          <Menu className="w-5 h-5 mb-0.5 text-slate-400" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <MainAppContent />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
