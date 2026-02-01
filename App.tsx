
import React, { useState, useEffect } from 'react';
import { User, TranscriptionRecord } from './types';
import { 
  getStoredTranscriptions, 
  updateUser, 
  getLocalSession, 
  setLocalSession, 
  deleteTranscription,
  clearUserHistory,
  wipeAllHistory
} from './services/storageService';
import { AuthForms } from './components/Auth/AuthForms';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import TranscriptionTool from './components/TranscriptionTool';
import AdminPanel from './components/AdminPanel';
import ProUpgrade from './components/ProUpgrade';
import LandingPage from './components/LandingPage';
import { ICONS } from './constants';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState('landing');
  const [transcriptions, setTranscriptions] = useState<TranscriptionRecord[]>([]);
  const [showAuth, setShowAuth] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const user = getLocalSession();
    if (user) {
      setCurrentUser(user);
      loadTranscriptions(user.id);
    }
  }, []);

  const loadTranscriptions = async (userId: string) => {
    setIsRefreshing(true);
    try {
      const records = await getStoredTranscriptions(userId);
      setTranscriptions(records);
    } catch (err) {
      console.error("Failed to load transcriptions:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setLocalSession(user);
    loadTranscriptions(user.id);
    setShowAuth(false);
    if (activeView === 'landing' || activeView === 'upgrade') {
       setActiveView('dashboard');
    }
  };

  const handleUpdateUser = async (updatedUser: User) => {
    await updateUser(updatedUser);
    setCurrentUser(updatedUser);
  };

  const handleDeleteTranscription = async (id: string) => {
    if (window.confirm("Delete this transcription permanently?")) {
      // Optimistic Update: Remove from UI immediately
      setTranscriptions(prev => prev.filter(t => t.id !== id));
      
      // Perform deletion in background
      await deleteTranscription(id);
    }
  };

  const handleClearMyHistory = async () => {
    if (!currentUser) return;
    if (window.confirm("Clear all of YOUR transcriptions? This cannot be undone.")) {
      // Optimistic update
      setTranscriptions([]);
      
      // Background delete
      await clearUserHistory(currentUser.id);
    }
  };

  const handleWipeAllHistory = async () => {
    if (currentUser?.role !== 'admin') return;
    if (window.confirm("DANGER: Wipe ALL history for EVERY user in the system?")) {
      if (window.confirm("Final check: This will clear the entire database. Proceed?")) {
        // Optimistic update
        setTranscriptions([]);
        
        // Background wipe
        const success = await wipeAllHistory();
        if (success) {
          alert("Entire system history wiped successfully.");
        }
      }
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setLocalSession(null);
    setTranscriptions([]);
    setActiveView('landing');
  };

  const handleUpgradeClick = () => {
    setActiveView('upgrade');
  };

  const renderContent = () => {
    switch (activeView) {
      case 'landing':
        return (
          <LandingPage 
            user={currentUser}
            onTranscriptionComplete={() => currentUser && loadTranscriptions(currentUser.id)}
            onRequestLogin={() => setShowAuth(true)}
            onGoToDashboard={() => setActiveView('dashboard')}
            onViewPricing={() => setActiveView('upgrade')}
            onLogout={handleLogout}
          />
        );
      case 'dashboard':
        return currentUser ? (
          <div className="p-8 max-w-6xl mx-auto">
            <Dashboard 
              user={currentUser} 
              onUpgrade={handleUpgradeClick} 
              onUpdateUser={handleUpdateUser}
              onDeleteTranscription={handleDeleteTranscription}
              transcriptions={transcriptions} 
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-[70vh] text-center p-8">
            <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mb-6">
              <ICONS.User className="h-10 w-10" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-4">Registration Required</h2>
            <p className="text-slate-500 max-w-md mb-8">Accessing the dashboard and saving transcripts requires an account. Join the ICTE Robots community today.</p>
            <button 
              onClick={() => setShowAuth(true)}
              className="px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
            >
              Sign In or Register
            </button>
          </div>
        );
      case 'transcribe':
        return (
          <div className="p-8 max-w-5xl mx-auto">
            <h2 className="text-4xl font-black text-slate-900 mb-10 tracking-tighter">Professional Transcriber</h2>
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
              <TranscriptionTool 
                user={currentUser} 
                onTranscriptionComplete={() => currentUser && loadTranscriptions(currentUser.id)} 
                onRequestLogin={() => setShowAuth(true)}
              />
            </div>
          </div>
        );
      case 'history':
        return currentUser ? (
          <div className="space-y-6 max-w-5xl mx-auto p-8 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Transcription History</h2>
                <p className="text-slate-500 text-sm font-medium mt-1">Archived intelligence records for {currentUser.name}</p>
              </div>
              <div className="flex items-center gap-3">
                {currentUser.role === 'admin' && (
                  <button 
                    onClick={handleWipeAllHistory}
                    className="px-4 py-2 bg-rose-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-100 flex items-center"
                    title="Admin Wipe All"
                  >
                    <ICONS.Trash className="w-3 h-3 mr-2" />
                    Wipe Global History
                  </button>
                )}
                <button 
                  onClick={handleClearMyHistory}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-500 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-slate-50 hover:text-rose-500 transition-all shadow-sm"
                >
                  Clear My History
                </button>
              </div>
            </div>

            {isRefreshing && (
              <div className="py-12 flex justify-center">
                <div className="w-8 h-8 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
              </div>
            )}

            {!isRefreshing && (
              <div className="grid gap-6">
                {transcriptions.map(t => (
                  <div key={t.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
                    <div className="flex flex-wrap justify-between items-start mb-6 gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                            <ICONS.Speaker className="w-5 h-5" />
                          </div>
                          <h4 className="font-black text-xl text-slate-900 group-hover:text-indigo-600 transition-colors">{t.fileName}</h4>
                        </div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                          {t.language} • {new Date(t.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <button 
                        onClick={() => handleDeleteTranscription(t.id)}
                        className="bg-slate-50 text-slate-300 hover:bg-rose-500 hover:text-white transition-all p-3 rounded-xl shadow-sm hover:shadow-lg active:scale-95"
                        title="Delete record"
                      >
                        <ICONS.Trash className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="p-6 bg-slate-50/80 rounded-[1.5rem] text-slate-700 line-clamp-4 text-sm font-medium border border-slate-100 italic relative">
                      <span className="text-indigo-200 text-4xl absolute -top-1 -left-1 opacity-50">“</span>
                      {t.content}
                    </div>
                  </div>
                ))}
                {transcriptions.length === 0 && (
                  <div className="text-center py-32 bg-white rounded-[3rem] border border-dashed border-slate-200">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-200">
                      <ICONS.History className="h-10 w-10" />
                    </div>
                    <p className="text-slate-400 font-black uppercase tracking-widest text-sm">Vault Empty</p>
                    <p className="text-slate-300 text-xs mt-2">No transcription records detected in your archive.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : <div className="flex flex-col items-center justify-center h-[70vh] text-center p-8">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-300">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              </div>
              <h3 className="text-3xl font-black mb-4 tracking-tight">Archive Locked</h3>
              <p className="text-slate-500 mb-8 max-w-md mx-auto">Sign in to your ICTE Robots account to view and manage your secure transcript vault.</p>
              <button onClick={() => setShowAuth(true)} className="px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100">Sign In Now</button>
            </div>;
      case 'admin':
        return currentUser?.role === 'admin' ? <div className="p-8 max-w-6xl mx-auto"><AdminPanel /></div> : <div className="p-20 text-center font-bold text-rose-500 uppercase tracking-widest">Access Denied • Admin Clearance Required</div>;
      case 'upgrade':
        return (
          <div className="p-8 max-w-6xl mx-auto">
            <ProUpgrade 
              user={currentUser} 
              onSuccess={handleLogin} 
              onCancel={() => setActiveView('dashboard')} 
              onRequestLogin={() => setShowAuth(true)}
            />
          </div>
        );
      default:
        return (
          <LandingPage 
            user={currentUser} 
            onTranscriptionComplete={() => currentUser && loadTranscriptions(currentUser.id)}
            onRequestLogin={() => setShowAuth(true)} 
            onGoToDashboard={() => setActiveView('dashboard')} 
            onViewPricing={() => setActiveView('upgrade')} 
            onLogout={handleLogout}
          />
        );
    }
  };

  return (
    <>
      <Layout 
        user={currentUser} 
        onLogout={handleLogout} 
        onLogin={() => setShowAuth(true)}
        activeView={activeView} 
        setActiveView={setActiveView}
      >
        {renderContent()}
      </Layout>
      {showAuth && <AuthForms onLogin={handleLogin} onClose={() => setShowAuth(false)} />}
    </>
  );
};

export default App;
