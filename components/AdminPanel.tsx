
import React, { useState, useEffect } from 'react';
import { User, SubscriptionStatus, PLAN_DETAILS } from '../types';
import { getStoredUsers, updateUser as updateUserService } from '../services/storageService';

const AdminPanel: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'mixed' | 'local'>('mixed');

  const refreshUsers = async () => {
    setLoading(true);
    // getStoredUsers now merges local and cloud data
    const fetchedUsers = await getStoredUsers();
    setUsers(fetchedUsers);
    setLoading(false);
  };

  useEffect(() => {
    refreshUsers();
  }, []);

  const updateStatus = async (userId: string, status: SubscriptionStatus) => {
    const userToUpdate = users.find(u => u.id === userId);
    if (!userToUpdate) return;

    let expiryDate: string | undefined = undefined;
    
    if (status === 'pro') {
      const tier = userToUpdate.planTier === 'none' ? 'monthly' : userToUpdate.planTier;
      const monthsToAdd = PLAN_DETAILS[tier].duration || 1;
      const date = new Date();
      date.setMonth(date.getMonth() + monthsToAdd);
      expiryDate = date.toISOString();
    }

    const updatedUser = { ...userToUpdate, subscription: status, expiryDate, isActivated: true };
    await updateUserService(updatedUser);
    
    // Refresh local list immediately for UI responsiveness
    setUsers(prev => prev.map(u => u.id === userId ? updatedUser : u));
  };

  const deleteUser = (userId: string) => {
    if (confirm('Are you sure you want to delete this user? This will remove them from the local display. Database deletion requires Supabase console access.')) {
      // For now, we can't fully delete from DB via API without backend logic or RLS policies allowing it,
      // but we can remove from local view.
      alert("Please delete the user directly from the Supabase dashboard for complete security removal.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Admin Console</h2>
          <p className="text-slate-500 mt-1 font-medium">Verify Pro Tier contributions and manage access rights.</p>
        </div>
        <div className="bg-indigo-600 px-6 py-2 rounded-2xl shadow-lg shadow-indigo-100 flex items-center space-x-2">
           <span className="text-xs font-black text-white uppercase tracking-widest">Authority Active</span>
           <button onClick={refreshUsers} className="text-white hover:text-indigo-200" title="Refresh Data">
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
           </button>
        </div>
      </header>

      {/* ENHANCED TECHNICAL NOTICE BOX */}
      <div className="p-8 bg-slate-50 border-2 border-slate-200 rounded-[2rem] shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
           <svg className="w-24 h-24 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>
        </div>
        <h4 className="text-slate-900 font-black text-sm uppercase mb-3 flex items-center">
          <span className="bg-indigo-100 text-indigo-600 p-1.5 rounded-lg mr-3">ℹ</span>
          System Status: Hybrid Storage Mode
        </h4>
        <div className="space-y-3 text-slate-600 text-xs leading-relaxed max-w-2xl">
          <p>
            <strong>Data Persistence:</strong> The dashboard is currently merging data from Local Storage and Cloud Database (if connected).
          </p>
          <ul className="list-disc ml-5 space-y-1 font-medium">
             <li>If the Cloud Database is active, you will see users from all devices.</li>
             <li>If Cloud is unreachable (invalid keys), you will only see users registered on this browser.</li>
             <li>Current User Count: <span className="font-bold text-slate-900">{users.length}</span></li>
          </ul>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Member Identity</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Tier Request</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Current Status</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Expiration</th>
                <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Operations</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-50 text-sm">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-10 text-slate-400 font-bold">Synchronizing data...</td></tr>
              ) : users.length === 0 ? (
                 <tr><td colSpan={5} className="text-center py-10 text-slate-400 font-bold">No registered users found in this storage context.</td></tr>
              ) : users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-5 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-xl bg-slate-900 flex items-center justify-center font-bold text-white shadow-md">
                        {user.name.charAt(0)}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-black text-slate-900">{user.name}</div>
                        <div className="text-[11px] font-medium text-slate-400">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="font-black text-slate-700 capitalize">{user.planTier || 'Standard'}</span>
                      {user.planTier && user.planTier !== 'none' && PLAN_DETAILS[user.planTier] && (
                        <span className="text-[10px] font-bold text-indigo-500">{PLAN_DETAILS[user.planTier].label} (${PLAN_DETAILS[user.planTier].price})</span>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                    <span className={`px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${
                      user.subscription === 'pro' ? 'bg-green-50 text-green-700 border-green-100' : 
                      user.subscription === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-100' : 
                      user.subscription === 'disapproved' ? 'bg-rose-50 text-rose-700 border-rose-100' : 
                      'bg-slate-50 text-slate-500 border-slate-100'
                    }`}>
                      {user.subscription}
                    </span>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-slate-500 font-bold">
                    {user.expiryDate ? new Date(user.expiryDate).toLocaleDateString() : <span className="text-slate-200">—</span>}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-right text-[11px] font-black uppercase tracking-widest space-x-4">
                    {user.role !== 'admin' && (
                      <>
                        {user.subscription !== 'pro' && (
                          <button onClick={() => updateStatus(user.id, 'pro')} className="text-emerald-600 hover:text-emerald-800 transition-colors">Approve</button>
                        )}
                        {user.subscription === 'pending' && (
                          <button onClick={() => updateStatus(user.id, 'disapproved')} className="text-rose-500 hover:text-rose-700 transition-colors">Reject</button>
                        )}
                        {user.subscription === 'pro' && (
                          <button onClick={() => updateStatus(user.id, 'expired')} className="text-amber-600 hover:text-amber-800 transition-colors">Revoke</button>
                        )}
                        <button onClick={() => deleteUser(user.id)} className="text-slate-300 hover:text-rose-600 transition-colors">Delete</button>
                      </>
                    )}
                    {user.role === 'admin' && <span className="text-indigo-600 italic font-black">Nexus Controller</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
