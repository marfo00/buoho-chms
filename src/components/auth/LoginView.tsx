import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ChurchLogo } from '../common/ChurchLogo';
import { Lock, User as UserIcon, ArrowRight, AlertCircle, Info, Sparkles, CheckCircle2 } from 'lucide-react';

export const LoginView: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAccounts, setShowAccounts] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim()) {
      setError('Please enter your username.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = login(username, password);
      if (!res.success) {
        setError(res.error || 'Invalid credentials');
      }
      setLoading(false);
    }, 250);
  };

  const handleQuickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#060B1E] flex flex-col justify-center items-center p-3.5 sm:p-6 relative overflow-hidden select-none">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-5 right-5 w-72 h-72 bg-blue-600/10 rounded-full blur-[90px] pointer-events-none"></div>

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden border border-slate-100/90 relative z-10 transition-all">
        {/* Top Header with Official Church of Pentecost Identity */}
        <div className="bg-gradient-to-b from-[#0A132C] to-[#070D22] px-6 py-7 sm:px-8 sm:py-8 text-center border-b border-amber-500/30 relative">
          <div className="flex justify-center mb-3">
            <div className="p-1.5 rounded-full bg-white/5 ring-4 ring-amber-400/20 shadow-xl">
              <ChurchLogo size={68} />
            </div>
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight leading-snug">
            THE CHURCH OF PENTECOST
          </h1>
          <p className="text-[11px] font-bold text-amber-400 uppercase tracking-widest mt-1">
            BUOHO DISTRICT CHMS
          </p>
        </div>

        {/* Form Body: Simple & Production-ready */}
        <div className="p-6 sm:p-8">
          <div className="mb-6 text-center">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">WELCOME BACK</h2>
            <p className="text-xs text-slate-500 mt-1">
              Sign in to your authorized administrative portal
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Username
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin or pastor.appiah"
                  className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 sm:py-3.5 px-4 bg-[#0A132C] hover:bg-slate-900 text-amber-400 hover:text-amber-300 font-extrabold rounded-xl shadow-lg shadow-slate-950/20 text-sm flex items-center justify-center gap-2 transition-all cursor-pointer border border-amber-500/30 active:scale-[0.99]"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>SIGN IN</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Credential Pre-fill for Testing the 4 Portals */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => setShowAccounts(!showAccounts)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-semibold transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-amber-600" />
              <span>{showAccounts ? 'Hide Quick-Fill Accounts' : 'Explore Portals (Quick Logins)'}</span>
            </button>

            {showAccounts && (
              <div className="mt-3.5 p-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-left text-xs space-y-2 animate-fadeIn">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Tap to sign into any portal:
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickFill('admin', 'admin123')}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-purple-400 text-left hover:bg-purple-50/30 transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-xs">
                        admin <span className="text-[10px] text-purple-700 font-extrabold ml-1 bg-purple-100/60 px-1.5 py-0.2 rounded">SUPERADMIN</span>
                      </div>
                      <div className="text-[10px] text-slate-500">Rev. Dr. Emmanuel Mensah</div>
                    </div>
                    <span className="text-[10px] text-purple-600 font-bold">Select</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFill('pastor.appiah', 'pastor123')}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-amber-400 text-left hover:bg-amber-50/30 transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-xs">
                        pastor.appiah <span className="text-[10px] text-amber-800 font-extrabold ml-1 bg-amber-100/60 px-1.5 py-0.2 rounded">DIST. PASTOR</span>
                      </div>
                      <div className="text-[10px] text-slate-500">Ps. Thomas Appiah</div>
                    </div>
                    <span className="text-[10px] text-amber-700 font-bold">Select</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFill('clerk.owusu', 'clerk123')}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-left hover:bg-blue-50/30 transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-xs">
                        clerk.owusu <span className="text-[10px] text-blue-800 font-extrabold ml-1 bg-blue-100/60 px-1.5 py-0.2 rounded">SECRETARIAT</span>
                      </div>
                      <div className="text-[10px] text-slate-500">Bro. Daniel Owusu</div>
                    </div>
                    <span className="text-[10px] text-blue-700 font-bold">Select</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFill('elder.mensah', 'elder123')}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-left hover:bg-emerald-50/30 transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-xs">
                        elder.mensah <span className="text-[10px] text-emerald-800 font-extrabold ml-1 bg-emerald-100/60 px-1.5 py-0.2 rounded">LOCAL PRESIDING ELDER</span>
                      </div>
                      <div className="text-[10px] text-slate-500">Buoho Central Assembly</div>
                    </div>
                    <span className="text-[10px] text-emerald-700 font-bold">Select</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 text-center text-xs text-slate-500 font-medium">
        &copy; {new Date().getFullYear()} The Church of Pentecost — Buoho District Secretariat
      </div>
    </div>
  );
};
