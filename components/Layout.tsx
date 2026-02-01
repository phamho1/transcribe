
import React from 'react';
import { User } from '../types';
import { ICONS } from '../constants';

interface LayoutProps {
  user: User | null;
  onLogout: () => void;
  onLogin: () => void;
  activeView: string;
  setActiveView: (view: string) => void;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ user, onLogout, onLogin, activeView, setActiveView, children }) => {
  const isLanding = activeView === 'landing';
  
  const navItems = [
    { id: 'landing', label: 'Home', icon: ICONS.Layout },
    { id: 'transcribe', label: 'Transcriber', icon: ICONS.Microphone },
  ];

  if (user) {
    navItems.splice(1, 0, { id: 'dashboard', label: 'Dashboard', icon: ICONS.Layout });
    navItems.push({ id: 'history', label: 'History', icon: ICONS.History });
    if (user.role === 'admin') {
      navItems.push({ id: 'admin', label: 'Admin Panel', icon: ICONS.User });
    }
  }

  if (isLanding) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <main className="flex-1">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <aside className="w-64 bg-white border-r border-slate-200 flex-shrink-0 flex flex-col z-20 shadow-sm transition-all duration-300">
        <div className="p-6">
          <button 
            onClick={() => setActiveView('landing')}
            className="flex items-center space-x-2 text-left hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">ICTE</div>
            <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 tracking-tight">Robots</h1>
          </button>
          <div className="flex items-center gap-2 mt-2">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Audio-to-text</p>
            <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 text-[8px] font-black uppercase rounded border border-amber-100" title="Data saved to this browser only">Local Mode</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                  activeView === item.id
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 ${activeView === item.id ? 'text-white' : ''}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          {user ? (
            <>
              <div className="flex items-center p-3 rounded-xl bg-slate-50 mb-4 border border-slate-100">
                <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 border border-white flex items-center justify-center text-indigo-700 font-bold uppercase shadow-sm">
                  {user.name.charAt(0)}
                </div>
                <div className="ml-3 overflow-hidden">
                  <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                  <p className="text-[10px] text-indigo-500 font-black uppercase tracking-tighter">{user.subscription} Plan</p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="w-full flex items-center px-4 py-2 text-sm font-bold text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <ICONS.Logout className="mr-3 h-5 w-5" />
                Sign Out
              </button>
            </>
          ) : (
            <button
              onClick={onLogin}
              className="w-full flex items-center justify-center px-4 py-3 text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-xl shadow-indigo-100 active:scale-[0.98]"
            >
              Sign In / Register
            </button>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto scroll-smooth">
        <div className="min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
