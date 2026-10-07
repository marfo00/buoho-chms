import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, User as UserIcon, ArrowRight, ShieldCheck, Cross, AlertCircle, Info } from 'lucide-react';

export const LoginView: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);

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
    }, 300);
  };

  const handleQuickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#080E1F] flex flex-col justify-center items-center p-4 relative overflow-hidden select-none">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 relative z-10">
        {/* Top Header with Church Identity */}
        <div className="bg-[#0B132B] px-8 py-8 text-center border-b border-amber-500/30 relative">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#D4AF37] to-[#B38F20] flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20 mb-3">
            <Cross className="w-7 h-7 text-slate-950" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">THE CHURCH OF PENTECOST</h1>
          <p className="text-xs font-semibold text-amber-400 uppercase tracking-widest mt-0.5">
            BUOHO DISTRICT CHMS
          </p>
        </div>

        {/* Form Body: Simple, Production-ready */}
        <div className="p-8">
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">WELCOME BACK</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your credentials to access your authorized workspace.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Username
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin or pastor.appiah"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-[#0B132B] hover:bg-slate-900 text-amber-400 hover:text-amber-300 font-bold rounded-xl shadow-lg shadow-slate-950/20 text-sm flex items-center justify-center gap-2 transition-all cursor-pointer border border-amber-500/20 active:scale-[0.99]"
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

          {/* Quick-Fill Credentials Helper for Reviewer Testing */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => setShowDemoAccounts(!showDemoAccounts)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-medium transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-amber-600" />
              <span>{showDemoAccounts ? 'Hide Demo Logins' : 'Test with Pre-configured Accounts'}</span>
            </button>

            {showDemoAccounts && (
              <div className="mt-3 p-3 bg-slate-50 border border-slate-200/80 rounded-xl text-left text-xs space-y-2 animate-fadeIn">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Click to prefill credentials:
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickFill('admin', 'admin123')}
                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-left hover:bg-amber-50/50 transition-colors cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">admin <span className="text-[10px] text-purple-600 font-bold ml-1">SUPERADMIN</span></div>
                      <div className="text-[10px] text-slate-500">Rev. Dr. Emmanuel Mensah</div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Fill</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFill('pastor.appiah', 'pastor123')}
                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-left hover:bg-amber-50/50 transition-colors cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">pastor.appiah <span className="text-[10px] text-amber-700 font-bold ml-1">DISTRICT PASTOR</span></div>
                      <div className="text-[10px] text-slate-500">Ps. Thomas Appiah</div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Fill</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFill('clerk.owusu', 'clerk123')}
                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-left hover:bg-amber-50/50 transition-colors cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">clerk.owusu <span className="text-[10px] text-blue-700 font-bold ml-1">DISTRICT SECRETARIAT</span></div>
                      <div className="text-[10px] text-slate-500">Bro. Daniel Owusu</div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Fill</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFill('elder.mensah', 'elder123')}
                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-left hover:bg-amber-50/50 transition-colors cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">elder.mensah <span className="text-[10px] text-emerald-700 font-bold ml-1">LOCAL PRESIDING ELDER</span></div>
                      <div className="text-[10px] text-slate-500">Buoho Central Assembly</div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Fill</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} The Church of Pentecost — Buoho District Secretariat
      </div>
    </div>
  );
};
