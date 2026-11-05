import React, { useState, useEffect } from 'react';
import { api, User, getStoredToken, getStoredUser, setSession, clearSession } from './api';
import { Designer } from './Designer';
import { Dashboard } from './Dashboard';
import { Agents } from './Agents';
import { Layers, Activity, Users, LogOut, Shield, ShieldCheck } from 'lucide-react';

const DEMO_USERS = [
  { name: 'Admin', email: 'admin@athena.ai', password: 'admin123', role: 'admin' },
  { name: 'Designer', email: 'designer@athena.ai', password: 'designer123', role: 'designer' },
  { name: 'Manager', email: 'manager@athena.ai', password: 'manager123', role: 'manager' },
  { name: 'Approver', email: 'approver@athena.ai', password: 'approver123', role: 'approver' },
];

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [activeTab, setActiveTab] = useState<'designer' | 'dashboard' | 'agents'>('designer');
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState('admin@athena.ai');
  const [loginPassword, setLoginPassword] = useState('admin123');
  const [authError, setAuthError] = useState<string | null>(null);

  const handleLogin = async (email?: string, password?: string) => {
    try {
      setAuthError(null);
      const res = await api.login(email || loginEmail, password || loginPassword);
      setSession(res.access_token, res.user);
      setUser(res.user);
    } catch (err: any) {
      setAuthError(err.message || 'Login failed');
    }
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
  };

  const navigateToDashboard = (wfId: string) => {
    setActiveWorkflowId(wfId);
    setActiveTab('dashboard');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-slate-100">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Team Athena</h1>
              <p className="text-xs text-slate-400">Autonomous AI Agent Orchestration Platform</p>
            </div>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-rose-950/60 border border-rose-800 text-rose-300 text-xs rounded-lg">
              {authError}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              onClick={() => handleLogin()}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold py-2.5 rounded-lg transition mt-2 shadow-lg shadow-blue-900/30"
            >
              Sign In
            </button>
          </div>

          {/* Quick Demo Switcher */}
          <div className="mt-8 pt-6 border-t border-slate-800">
            <p className="text-xs text-slate-400 mb-3 font-semibold uppercase tracking-wider">
              Quick Switch Demo Roles:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.role}
                  onClick={() => {
                    setLoginEmail(u.email);
                    setLoginPassword(u.password);
                    handleLogin(u.email, u.password);
                  }}
                  className="p-2 text-xs bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-left transition"
                >
                  <span className="font-semibold text-slate-200 block">{u.name}</span>
                  <span className="text-[10px] text-slate-500 uppercase">{u.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Header */}
      <header className="h-14 border-b border-slate-800 bg-slate-900/80 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm tracking-wide text-white">ATHENA</span>
          </div>

          <nav className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('designer')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'designer'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Designer
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'dashboard'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" /> Monitor & Approvals
            </button>
            <button
              onClick={() => setActiveTab('agents')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'agents'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Agents
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-300 font-medium">{user.name}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
              {user.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            title="Log out"
            className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content View */}
      <main className="flex-1 overflow-hidden">
        {activeTab === 'designer' && <Designer onNavigateToDashboard={navigateToDashboard} />}
        {activeTab === 'dashboard' && <Dashboard initialWorkflowId={activeWorkflowId} />}
        {activeTab === 'agents' && <Agents />}
      </main>
    </div>
  );
};

