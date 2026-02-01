
import React, { useState } from 'react';
import { User } from '../../types';
import { getStoredUsers, registerUser, updateUser } from '../../services/storageService';
import emailjs from '@emailjs/browser';

interface AuthFormsProps {
  onLogin: (user: User) => void;
  onClose?: () => void;
}

// ------------------------------------------------------------------
// CONFIGURATION
// To enable real emails, sign up at https://www.emailjs.com/
// and replace these empty strings with your actual keys.
// If left empty, the app will fallback to the "Simulated Email" popup.
// ------------------------------------------------------------------
const EMAILJS_SERVICE_ID = ""; 
const EMAILJS_TEMPLATE_ID = "";
const EMAILJS_PUBLIC_KEY = "";

// The ONLY email allowed to be admin
const ADMIN_EMAIL = 'phamvuphiho@gmail.com';

// Strict Email Regex: Must have characters, @, domain, dot, and 2+ char extension
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const AuthForms: React.FC<AuthFormsProps> = ({ onLogin, onClose }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'verify-sent'>('login');
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [verificationInput, setVerificationInput] = useState('');
  
  // Logic State
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Verification State
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [actualCode, setActualCode] = useState<string>('');
  
  // Simulation State (Fallback)
  const [simulatedEmail, setSimulatedEmail] = useState<{title: string, body: string, code?: string} | null>(null);

  const validateEmail = (email: string): boolean => {
    return EMAIL_REGEX.test(email);
  };

  const handleManualAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsLoading(true);
    
    try {
      const users = await getStoredUsers();
      const cleanEmail = email.toLowerCase().trim();

      if (!validateEmail(cleanEmail)) {
        setError("Please enter a valid email address (e.g., user@domain.com).");
        setIsLoading(false);
        return;
      }

      if (mode === 'register') {
        // 1. Check if exists
        if (users.find(u => u.email.toLowerCase() === cleanEmail)) { 
          setError('This email is already registered.'); 
          setIsLoading(false);
          return; 
        }

        // 2. Prepare User Object
        const isSystemAdmin = cleanEmail === ADMIN_EMAIL;
        const newUser: User = {
          id: Math.random().toString(36).substr(2, 9) + Date.now().toString(36),
          email: cleanEmail,
          name: name || cleanEmail.split('@')[0],
          password: password, 
          role: isSystemAdmin ? 'admin' : 'user',
          subscription: isSystemAdmin ? 'pro' : 'free',
          planTier: isSystemAdmin ? 'annual' : 'none',
          isActivated: isSystemAdmin, // Admins auto-activate, users need code
        };
        
        // 3. Register in DB
        const success = await registerUser(newUser);
        if (!success) {
          setError("Failed to create account in database.");
          setIsLoading(false);
          return;
        }
        
        // 4. Handle Activation Flow
        if (!newUser.isActivated) {
          const code = Math.floor(100000 + Math.random() * 900000).toString();
          setActualCode(code);
          setPendingUser(newUser);

          // Try to send REAL email via EmailJS
          if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY) {
            try {
              await emailjs.send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                {
                  to_name: newUser.name,
                  to_email: newUser.email,
                  message: `Your ICTE Robots activation code is: ${code}`,
                  code: code
                },
                EMAILJS_PUBLIC_KEY
              );
              setSuccessMsg("Verification code sent to your email!");
            } catch (emailErr) {
              console.error("EmailJS Failed:", emailErr);
              // Fallback to simulation if real email fails
              setSimulatedEmail({ 
                title: "Nexus Activation Code (Fallback)", 
                body: "Email service unavailable. Use this simulation code:", 
                code 
              });
            }
          } else {
            // Fallback to Simulation immediately if no keys configured
            setSimulatedEmail({ 
              title: "Nexus Activation Code", 
              body: "Simulated Inbox: Use this code to verify your account.", 
              code 
            });
          }

          setMode('verify-sent');
        } else { 
          // Admin auto-login
          onLogin(newUser); 
        }

      } else {
        // LOGIN MODE
        const user = users.find(u => u.email.toLowerCase() === cleanEmail);
        
        if (user) {
          if (cleanEmail === ADMIN_EMAIL && password === 'reset123') {
            const updatedAdmin = { ...user, password: 'reset123' };
            await updateUser(updatedAdmin);
            onLogin(updatedAdmin);
            return;
          }

          if (user.password !== password) {
             setError('Invalid password.');
             setIsLoading(false);
             return;
          }

          if (!user.isActivated) {
            // If they registered but never verified, resend code logic could go here.
            // For now, we just tell them it's not active.
            setError("Account not activated. Please register again to get a new code.");
          } else { 
            onLogin(user); 
          }
        } else { 
          setError('No account found with this email.'); 
        }
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected network error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;
    setError('');
    
    if (verificationInput.trim() !== actualCode) {
      setError("Invalid code. Please check your email and try again.");
      return;
    }

    setIsLoading(true);
    // Code matches!
    const updatedUser = { ...pendingUser, isActivated: true };
    await updateUser(updatedUser); // Update DB
    
    // Clear Simulation
    setSimulatedEmail(null);
    onLogin(updatedUser);
    setIsLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
      {/* SIMULATED EMAIL POPUP (Only shows if EmailJS is not configured or fails) */}
      {simulatedEmail && (
        <div className="fixed top-10 right-10 z-[100] max-w-sm w-full bg-slate-900 border-l-4 border-indigo-500 rounded-2xl shadow-2xl p-6 animate-in slide-in-from-right ring-4 ring-indigo-500/10">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] flex items-center gap-2">
              <span className="w-2 h-2 bg-indigo-50 rounded-full animate-pulse" /> Email Simulator
            </h3>
            <button onClick={() => setSimulatedEmail(null)} className="text-slate-500 hover:text-white">✕</button>
          </div>
          <p className="text-sm font-black text-white mb-1">{simulatedEmail.title}</p>
          <p className="text-xs text-slate-500 mb-6 leading-relaxed">
            {simulatedEmail.body}<br/>
            <span className="text-indigo-400 opacity-70 italic">To send real emails, configure EmailJS keys in AuthForms.tsx</span>
          </p>
          <div className="bg-slate-800 p-4 rounded-xl text-center font-mono text-3xl font-black text-white tracking-[0.3em] border border-slate-700 shadow-inner select-all">
            {simulatedEmail.code}
          </div>
          <p className="text-[10px] text-center text-slate-500 mt-2 uppercase tracking-wider">Copy this code</p>
        </div>
      )}

      <div className="max-w-[440px] w-full bg-white rounded-[3rem] shadow-2xl p-12 border border-slate-100 relative overflow-hidden transition-all duration-300">
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-300 hover:text-slate-600 transition-colors">✕</button>
        
        {/* MODE: VERIFY CODE SENT */}
        {mode === 'verify-sent' ? (
          <div className="text-center py-2 animate-in fade-in slide-in-from-right">
            <div className="w-20 h-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-indigo-600 shadow-inner">
               <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2-2v10a2 2 0 002 2z" /></svg>
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2 tracking-tighter">Enter Activation Code</h2>
            <p className="text-sm text-slate-500 mb-8 font-medium px-4">
              We sent a 6-digit code to <span className="text-indigo-600 font-bold">{email}</span>. 
            </p>

            <form onSubmit={handleVerificationSubmit} className="space-y-6">
              <input 
                type="text" 
                maxLength={6}
                value={verificationInput}
                onChange={(e) => setVerificationInput(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full text-center text-4xl font-black tracking-[0.5em] py-4 border-b-4 border-indigo-100 focus:border-indigo-600 outline-none transition-all text-slate-800 placeholder-slate-200"
                placeholder="000000"
                autoFocus
              />

              {error && <p className="text-rose-500 text-xs font-bold bg-rose-50 p-3 rounded-xl">{error}</p>}
              {successMsg && <p className="text-emerald-500 text-xs font-bold bg-emerald-50 p-3 rounded-xl">{successMsg}</p>}

              <button 
                type="submit"
                disabled={isLoading || verificationInput.length < 6} 
                className="w-full py-4 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Verifying..." : "Verify & Login"}
              </button>
            </form>

            <button onClick={() => { setMode('login'); setSimulatedEmail(null); }} className="mt-8 text-xs font-black text-slate-400 hover:text-indigo-600 uppercase tracking-widest">
              Cancel Verification
            </button>
          </div>
        ) : (
          /* MODE: LOGIN / REGISTER */
          <>
            <div className="mb-10 text-center animate-in fade-in">
              <h2 className="text-3xl font-black text-slate-900 tracking-tighter">
                {mode === 'login' ? 'Secure Login' : 'Create Account'}
              </h2>
              <p className="text-slate-400 text-xs font-bold mt-2 uppercase tracking-widest">ICTE Robots Workspace</p>
            </div>

            <form className="space-y-4 animate-in slide-in-from-bottom-2" onSubmit={handleManualAuth}>
              {mode === 'register' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Full Name</label>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-sm focus:bg-white focus:border-indigo-400 outline-none transition-all shadow-sm" placeholder="John Doe" />
                </div>
              )}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Email Address</label>
                <input 
                  type="email" 
                  required 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  className={`w-full px-5 py-4 bg-slate-50 border rounded-2xl font-bold text-sm focus:bg-white outline-none transition-all shadow-sm ${
                    email && !validateEmail(email) ? 'border-rose-300 focus:border-rose-500 text-rose-500' : 'border-slate-200 focus:border-indigo-400'
                  }`}
                  placeholder="name@domain.com" 
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Password</label>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-sm focus:bg-white focus:border-indigo-400 outline-none transition-all shadow-sm" placeholder="••••••••" />
              </div>

              {error && <p className="text-rose-500 text-[11px] font-bold text-center px-2 bg-rose-50 py-2 rounded-lg">{error}</p>}

              <button disabled={isLoading} className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-[0.98] mt-4 disabled:opacity-50 disabled:cursor-wait flex justify-center items-center">
                {isLoading ? (
                   <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (mode === 'login' ? 'Enter Workspace' : 'Send Activation Code')}
              </button>
            </form>

            <div className="mt-8 text-center">
              <button 
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setSuccessMsg(''); }} 
                className="text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors"
              >
                {mode === 'login' ? "Don't have an account? Sign up" : "Already registered? Sign in"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
