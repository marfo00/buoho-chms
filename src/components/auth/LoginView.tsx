import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User as UserIcon, ShieldCheck, AlertCircle, ArrowRight, Database, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { ChurchLogo } from '../common/ChurchLogo';

export const LoginView: React.FC = () => {
  const {
    login,
    setupInitialAdmin,
    needsSetup,
    persistenceReady,
    missingEnvVars,
    configError,
    authLoading,
    refreshAuthStatus,
  } = useAuth();
  const settings = storageService.getSettings();

  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [retryingStatus, setRetryingStatus] = useState(false);

  const showConfigError = !authLoading && !persistenceReady;
  const showSetupForm = persistenceReady && needsSetup && mode === 'setup';

  const handleRetryStatus = async () => {
    setRetryingStatus(true);
    await refreshAuthStatus();
    setRetryingStatus(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await login(username.trim(), password);
    setSubmitting(false);
    if (!res.success) {
      setError(res.error || 'Unable to sign in.');
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await setupInitialAdmin({
      username: username.trim(),
      name: fullName.trim(),
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error || 'Setup failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] lg:bg-[#0B1B4F] flex flex-col lg:flex-row">
      {/* Left Institutional Brand Panel */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-12 text-white relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #F8C300 0, transparent 42%), radial-gradient(circle at 80% 85%, #1D4ED8 0, transparent 45%)',
          }}
        />
        <div className="relative z-10">
          <ChurchLogo
            size="lg"
            label={settings.logoLabel || settings.districtName}
            customLogoUrl={settings.logoUrl}
            showSubtext
          />
        </div>

        <div className="relative z-10 max-w-md">
          <div className="h-1 w-14 bg-[#F8C300] rounded-full mb-6" />
          <h1 className="text-4xl font-bold tracking-tight leading-[1.15]">
            {settings.districtName}
            <br />
            Church Management System
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed mt-4">
            A unified, secure administrative platform for house-to-house household records,
            membership care, pastoral visitation, attendance, finance, welfare, and official returns.
          </p>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          {settings.organizationName} &middot; {settings.areaName} &middot; Authorized Personnel Only
        </div>
      </div>

      {/* Right Authentication Surface */}
      <div className="flex-1 bg-[#F6F8FB] flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden flex justify-center mb-8">
            <div className="bg-[#0B1B4F] px-5 py-3 rounded-2xl text-white">
              <ChurchLogo
                size="md"
                label={settings.logoLabel || settings.districtName}
                customLogoUrl={settings.logoUrl}
                showSubtext
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-8 shadow-xs">
            {showConfigError ? (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                  <Database className="w-4 h-4" />
                  Database Configuration Required
                </div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Permanent Auth Storage Unavailable
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {configError ||
                    'This deployment cannot verify administrator accounts because permanent Supabase database credentials are missing.'}
                </p>
                {missingEnvVars.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                      Missing Environment Variables
                    </div>
                    <ul className="space-y-1 text-xs font-mono text-amber-900">
                      {missingEnvVars.map((envName) => (
                        <li key={envName}>&middot; {envName}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                  Run <span className="font-mono text-slate-800">supabase/migrations/003_permanent_auth_and_family_relationships.sql</span> in Supabase, add the server variables above in Vercel, and redeploy. Existing accounts are never deleted.
                </div>
                <button
                  type="button"
                  onClick={() => void handleRetryStatus()}
                  disabled={retryingStatus}
                  className="w-full h-11 bg-[#0B1B4F] hover:bg-[#12307D] disabled:opacity-60 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${retryingStatus ? 'animate-spin' : ''}`} />
                  {retryingStatus ? 'Checking...' : 'Retry Connection'}
                </button>
              </div>
            ) : (
              <>
            {persistenceReady && needsSetup && !authLoading && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    !showSetupForm ? 'bg-white text-[#0B1B4F] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('setup'); setError(''); }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    showSetupForm ? 'bg-white text-[#0B1B4F] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  First-Time Setup
                </button>
              </div>
            )}

            {showSetupForm ? (
              <form onSubmit={handleSetup} className="space-y-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12307D] mb-1">
                    <ShieldCheck className="w-4 h-4" />
                    First-Time Setup
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Create Administrator
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    No administrator account has been configured yet. Create the primary Superadmin login to initialize this system.
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. District Administrator"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#12307D]/20 focus:border-[#12307D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#12307D]/20 focus:border-[#12307D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@church.org"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#12307D]/20 focus:border-[#12307D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password (min 8 chars)</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#12307D]/20 focus:border-[#12307D]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#12307D]/20 focus:border-[#12307D]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-[#0B1B4F] hover:bg-[#12307D] disabled:opacity-60 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting ? 'Initializing...' : 'Initialize System'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <p className="text-[11px] font-bold tracking-widest uppercase text-[#12307D]">
                    WELCOME BACK
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
                    Sign in to your account
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Your role and assembly access are assigned automatically after sign-in.
                  </p>
                </div>

                {persistenceReady && needsSetup && !authLoading && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <div>
                      No administrator account exists on this server yet.{' '}
                      <button
                        type="button"
                        onClick={() => { setMode('setup'); setError(''); }}
                        className="font-semibold underline cursor-pointer"
                      >
                        Create Administrator
                      </button>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="login-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-username"
                      type="text"
                      required
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#12307D]/20 focus:border-[#12307D]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#12307D]/20 focus:border-[#12307D]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-[#0B1B4F] hover:bg-[#12307D] disabled:opacity-60 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting ? 'Signing in...' : 'SIGN IN'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
              </>
            )}
          </div>

          <p className="text-center text-[11px] text-slate-500 mt-5">
            {settings.districtName} &middot; {settings.country} &middot; Secure Session
          </p>
        </div>
      </div>
    </div>
  );
};
