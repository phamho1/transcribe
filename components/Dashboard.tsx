
import React, { useState } from 'react';
import { User, TranscriptionRecord } from '../types';
import { ICONS } from '../constants';

interface DashboardProps {
  user: User;
  onUpgrade: () => void;
  onUpdateUser: (updatedUser: User) => void;
  onDeleteTranscription: (id: string) => void;
  transcriptions: TranscriptionRecord[];
}

const Dashboard: React.FC<DashboardProps> = ({ user, onUpgrade, onUpdateUser, onDeleteTranscription, transcriptions }) => {
  const isPro = user.subscription === 'pro';
  const isPending = user.subscription === 'pending';

  // Password Change State
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (oldPassword !== user.password) {
      setPasswordError('Current password is incorrect.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    const updatedUser = { ...user, password: newPassword };
    await onUpdateUser(updatedUser);
    setPasswordSuccess('Password updated successfully!');
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => {
      setShowPasswordForm(false);
      setPasswordSuccess('');
    }, 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Nexus Dashboard</h2>
          <p className="text-slate-500 mt-1 font-medium">Workspace overview for <span className="text-indigo-600 font-bold">{user.name}</span></p>
        </div>
        
        <div className="flex items-center space-x-3">
          {isPro ? (
            <div className="px-6 py-3 bg-indigo-600 rounded-2xl shadow-xl shadow-indigo-100 flex items-center">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse mr-3"></div>
              <span className="text-xs font-black text-white uppercase tracking-widest">Pro License Active</span>
            </div>
          ) : isPending ? (
            <div className="px-6 py-3 bg-amber-500 rounded-2xl shadow-xl shadow-amber-100 flex items-center">
              <div className="w-2 h-2 bg-white rounded-full animate-bounce mr-3"></div>
              <span className="text-xs font-black text-white uppercase tracking-widest">Verifying Payment</span>
            </div>
          ) : (
            <button 
              onClick={onUpgrade}
              className="px-6 py-3 bg-white border-2 border-slate-200 rounded-2xl text-slate-600 font-black text-xs uppercase tracking-widest hover:border-indigo-500 hover:text-indigo-600 transition-all shadow-sm"
            >
              Upgrade Workspace
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="group bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 transition-all hover:-translate-y-1">
          <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 mb-6 group-hover:scale-110 transition-transform">
            <ICONS.Layout className="w-6 h-6" />
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Current Tier</p>
          <h3 className="text-2xl font-black text-slate-900 mt-1 capitalize">{user.subscription} Plan</h3>
          {user.expiryDate && (
            <p className="mt-4 text-xs font-bold text-slate-400">Next renewal: {new Date(user.expiryDate).toLocaleDateString()}</p>
          )}
        </div>

        <div className="group bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 transition-all hover:-translate-y-1">
          <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 mb-6 group-hover:scale-110 transition-transform">
            <ICONS.History className="w-6 h-6" />
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Archived Transcripts</p>
          <h3 className="text-3xl font-black text-slate-900 mt-1">{transcriptions.length}</h3>
          <p className="mt-4 text-xs font-bold text-slate-400">Stored in secure cloud</p>
        </div>

        <div className="group bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 transition-all hover:-translate-y-1">
          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Security State</p>
          <h3 className="text-xl font-black text-slate-900 mt-1">Verified</h3>
          <p className="mt-4 text-xs font-bold text-slate-400">Account active</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Recent Intelligence Activity</h3>
          </div>
          
          <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 overflow-hidden min-h-[300px]">
            {transcriptions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Identifier</th>
                      <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Timestamp</th>
                      <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-50 text-sm">
                    {transcriptions.slice(0, 5).map((record) => (
                      <tr key={record.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-8 py-5 whitespace-nowrap text-slate-900 font-black">{record.fileName}</td>
                        <td className="px-8 py-5 whitespace-nowrap text-slate-400 font-medium">{new Date(record.timestamp).toLocaleDateString()}</td>
                        <td className="px-8 py-5 whitespace-nowrap text-right">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTranscription(record.id);
                            }}
                            className="bg-slate-50 text-slate-400 hover:bg-rose-500 hover:text-white transition-all p-2.5 rounded-xl shadow-sm hover:shadow-lg active:scale-95"
                            title="Delete this transcript"
                            aria-label="Delete transcript"
                          >
                            <ICONS.Trash className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-[300px] p-10 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mb-4">
                  <ICONS.Layout className="w-8 h-8" />
                </div>
                <p className="text-slate-400 font-bold">No activity detected.</p>
                <p className="text-xs text-slate-300 mt-2">Transcriptions will appear here.</p>
              </div>
            )}
          </div>
        </section>

        {/* Security Settings */}
        <section className="space-y-6">
          <h3 className="text-xl font-black text-slate-900 tracking-tight">Security & Access</h3>
          
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100">
            {!showPasswordForm ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 mb-4">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                </div>
                <h4 className="font-black text-slate-900">Protect Your Account</h4>
                <p className="text-xs text-slate-500 mb-6 max-w-[200px] mx-auto">Update your password regularly to keep your transcripts secure.</p>
                <button 
                  onClick={() => setShowPasswordForm(true)}
                  className="px-6 py-2.5 bg-indigo-50 text-indigo-600 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-indigo-100 transition-colors"
                >
                  Change Password
                </button>
              </div>
            ) : (
              <form onSubmit={handlePasswordChange} className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2 tracking-widest">Current Password</label>
                  <input 
                    type="password" 
                    required 
                    value={oldPassword} 
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:bg-white focus:border-indigo-400 outline-none transition-all shadow-sm" 
                    placeholder="••••••••" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2 tracking-widest">New Password</label>
                  <input 
                    type="password" 
                    required 
                    value={newPassword} 
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:bg-white focus:border-indigo-400 outline-none transition-all shadow-sm" 
                    placeholder="Min 6 characters" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2 tracking-widest">Confirm New Password</label>
                  <input 
                    type="password" 
                    required 
                    value={confirmPassword} 
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:bg-white focus:border-indigo-400 outline-none transition-all shadow-sm" 
                    placeholder="••••••••" 
                  />
                </div>

                {passwordError && <p className="text-rose-500 text-[10px] font-black text-center">{passwordError}</p>}
                {passwordSuccess && <p className="text-emerald-500 text-[10px] font-black text-center">{passwordSuccess}</p>}

                <div className="flex gap-2 pt-2">
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 text-white font-black rounded-xl text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-[0.98]"
                  >
                    Save Changes
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setShowPasswordForm(false); setPasswordError(''); }}
                    className="px-4 py-3 bg-slate-100 text-slate-500 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
