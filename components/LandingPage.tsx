
import React from 'react';
import { ICONS } from '../constants';
import { User } from '../types';
import TranscriptionTool from './TranscriptionTool';

interface LandingPageProps {
  user: User | null;
  onTranscriptionComplete: () => void;
  onRequestLogin: () => void;
  onGoToDashboard: () => void;
  onViewPricing: () => void;
  onLogout: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ 
  user, 
  onTranscriptionComplete, 
  onRequestLogin, 
  onGoToDashboard, 
  onViewPricing,
  onLogout
}) => {
  const isLoggedIn = !!user;

  return (
    <div className="relative min-h-screen">
      {/* Top Navigation Bar for Full Page Experience */}
      <nav className="sticky top-0 z-50 bg-white/70 backdrop-blur-lg border-b border-slate-100 px-6 py-4 md:px-12">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-md shadow-indigo-100">ICTE</div>
            <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 tracking-tight">Robots</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <div className="flex items-center space-x-4">
                <button 
                  onClick={onGoToDashboard}
                  className="hidden md:flex items-center px-4 py-2 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
                >
                  <ICONS.Layout className="h-4 w-4 mr-2" />
                  Dashboard
                </button>
                <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold border border-indigo-200">
                  {user.name.charAt(0)}
                </div>
                <button 
                  onClick={onLogout}
                  className="text-xs font-bold text-slate-400 hover:text-rose-500 transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button 
                onClick={onRequestLogin}
                className="px-6 py-2 bg-indigo-600 text-white font-black text-sm rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 active:scale-95"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Background Decor */}
      <div className="absolute top-0 right-0 -z-10 w-1/2 h-[700px] bg-gradient-to-bl from-indigo-100 to-transparent rounded-bl-full opacity-30 blur-3xl"></div>
      <div className="absolute bottom-0 left-0 -z-10 w-1/3 h-[700px] bg-gradient-to-tr from-purple-100 to-transparent rounded-tr-full opacity-30 blur-3xl"></div>

      <div className="px-6 py-12 md:px-12 max-w-5xl mx-auto space-y-16">
        
        {/* Header Section */}
        <header className="text-center space-y-8 animate-in fade-in slide-in-from-top-4 duration-1000">
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-black uppercase tracking-[0.2em] mb-4 shadow-sm">
            AI-Powered Precision Transcription
          </div>
          <h1 className="text-6xl md:text-8xl font-black text-slate-900 leading-[0.95] tracking-tighter">
            ICTE Robots:<br/>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500">
              Audio-to-text
            </span>
          </h1>
          
          <p className="text-lg text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
            Instantly convert speech into high-quality text across 8+ global languages. 
            Trusted by professionals for meetings, lectures, and content creation.
          </p>

          {/* Instructions */}
          <div className="max-w-3xl mx-auto p-8 bg-white/80 backdrop-blur-sm rounded-[2rem] border border-white shadow-2xl shadow-indigo-50/50 space-y-6">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em]">How to get started</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              <div className="flex flex-col space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-sm font-bold shadow-lg shadow-indigo-200">1</div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Select Language</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Choose the native language spoken in your audio file or live session.</p>
                </div>
              </div>
              <div className="flex flex-col space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-sm font-bold shadow-lg shadow-purple-200">2</div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Input Audio</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Drop an audio file (up to 5MB/25MB) or use your microphone for real-time capture.</p>
                </div>
              </div>
              <div className="flex flex-col space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-pink-500 text-white flex items-center justify-center text-sm font-bold shadow-lg shadow-pink-200">3</div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Export Text</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Review the output in the panel below and download it as a .txt file.</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Functional Tool Zone */}
        <section id="transcriber" className="animate-in fade-in zoom-in duration-700">
          <div className="bg-white rounded-[3rem] shadow-[0_30px_70px_rgba(79,70,229,0.12)] border border-indigo-50 p-6 md:p-12 relative overflow-hidden group">
            {/* Inner Glow/Accent */}
            <div className="absolute top-0 left-0 w-3 h-full bg-gradient-to-b from-indigo-500 via-purple-500 to-pink-500"></div>
            
            <div className="relative z-10">
              <div className="mb-8 flex items-center justify-between">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">AI Workspace</h2>
                <div className="hidden sm:flex space-x-2">
                  <div className="px-3 py-1 bg-green-50 text-green-600 text-[10px] font-black uppercase rounded-lg border border-green-100">Gemini 3 Pro Active</div>
                  <div className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black uppercase rounded-lg border border-slate-100">Privacy Secured</div>
                </div>
              </div>
              <TranscriptionTool 
                user={user}
                onTranscriptionComplete={onTranscriptionComplete}
                onRequestLogin={onRequestLogin}
              />
            </div>
          </div>
        </section>

        {/* Action Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-12">
          {/* Personal Library */}
          <div className="group relative bg-gradient-to-br from-white to-indigo-50/50 p-10 rounded-[2.5rem] border border-indigo-100 shadow-sm transition-all hover:shadow-2xl hover:-translate-y-2">
             <div className="absolute top-8 right-8 text-indigo-100 group-hover:text-indigo-200 group-hover:rotate-12 transition-all duration-500">
                <ICONS.Layout className="h-20 w-20" />
             </div>
             <h4 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Personal Library</h4>
             <p className="text-slate-500 mb-8 text-sm leading-relaxed max-w-xs">Registered members can save unlimited transcripts and access their history across all devices (up to 5MB uploads).</p>
             <button 
                onClick={isLoggedIn ? onGoToDashboard : onRequestLogin}
                className="inline-flex items-center px-8 py-4 bg-white border-2 border-indigo-600 text-indigo-600 font-black rounded-2xl hover:bg-indigo-600 hover:text-white transition-all shadow-md active:scale-95"
             >
                {isLoggedIn ? 'Access My Files' : 'Sign Up to Save Files'}
             </button>
          </div>

          {/* Go Professional */}
          <div className="group relative bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 p-10 rounded-[2.5rem] border border-indigo-500 shadow-2xl shadow-indigo-100 transition-all hover:shadow-indigo-200 hover:-translate-y-2 text-white">
             <div className="absolute top-8 right-8 text-white text-opacity-10 group-hover:text-opacity-20 group-hover:scale-110 transition-all duration-500">
                <ICONS.User className="h-20 w-20" />
             </div>
             <h4 className="text-3xl font-black mb-3 tracking-tight">Go Professional</h4>
             <p className="text-indigo-100 mb-8 text-sm leading-relaxed max-w-xs">Get premium features: live transcription, larger file uploads (25MB / 30 minutes), and specialized language AI.</p>
             <button 
                onClick={onViewPricing}
                className="inline-flex items-center px-8 py-4 bg-white text-indigo-600 font-black rounded-2xl hover:bg-indigo-50 transition-all shadow-xl active:scale-95"
             >
                View Pro Plans
             </button>
          </div>

          {/* Text-to-Speech Section - UPDATED COLOR */}
          <div className="group relative bg-gradient-to-br from-pink-600 via-rose-600 to-red-700 p-10 rounded-[2.5rem] border border-rose-500 shadow-xl transition-all hover:shadow-2xl hover:-translate-y-2 text-white">
             <div className="absolute top-8 right-8 text-white text-opacity-10 group-hover:text-opacity-20 group-hover:scale-110 transition-all duration-500">
                <ICONS.Speaker className="h-20 w-20" />
             </div>
             <h4 className="text-3xl font-black mb-3 tracking-tight">ICTE: Text-to-Speech</h4>
             <p className="text-rose-100 mb-8 text-sm leading-relaxed max-w-xs">Instantly transform any text into natural-sounding speech. Perfect for accessibility, learning, and content creation.</p>
             <a 
                href="https://icte-text-speech.vercel.app/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center px-8 py-4 bg-white text-rose-600 font-black rounded-2xl hover:bg-rose-50 transition-all shadow-xl active:scale-95"
             >
                Open TTS App
             </a>
          </div>

          {/* ICTE Robots Ecosystem Section */}
          <div className="group relative bg-gradient-to-br from-slate-800 to-slate-900 p-10 rounded-[2.5rem] border border-slate-700 shadow-xl transition-all hover:shadow-2xl hover:-translate-y-2 text-white">
             <div className="absolute top-8 right-8 text-white text-opacity-10 group-hover:text-opacity-20 group-hover:rotate-12 transition-all duration-500">
                <ICONS.Cpu className="h-20 w-20" />
             </div>
             <h4 className="text-3xl font-black mb-3 tracking-tight">ICTE Ecosystem</h4>
             <p className="text-slate-300 mb-8 text-sm leading-relaxed max-w-xs">Explore the official home of ICTE Robots. Discover our hardware solutions, robotic intelligence, and official community news.</p>
             <a 
                href="https://i-cte.org/robot" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center px-8 py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 transition-all shadow-xl active:scale-95"
             >
                Explore Ecosystem
             </a>
          </div>

          {/* ICTE Conference Section */}
          <div className="group relative bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 p-10 rounded-[2.5rem] border border-orange-400 shadow-xl transition-all hover:shadow-2xl hover:-translate-y-2 text-white">
             <div className="absolute top-8 right-8 text-white text-opacity-10 group-hover:text-opacity-20 group-hover:rotate-12 transition-all duration-500">
                <ICONS.GraduationCap className="h-20 w-20" />
             </div>
             <h4 className="text-3xl font-black mb-3 tracking-tight">ICTE Conference</h4>
             <p className="text-orange-100 mb-8 text-sm leading-relaxed max-w-xs">Join the International Conference of TESOL & Education. A global platform for researchers and educators to share innovation.</p>
             <a 
                href="https://i-cte.org" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center px-8 py-4 bg-white text-orange-600 font-black rounded-2xl hover:bg-orange-50 transition-all shadow-xl active:scale-95"
             >
                Visit Conference
             </a>
          </div>

          {/* AsiaCALL Section */}
          <div className="group relative bg-gradient-to-br from-sky-600 via-sky-700 to-sky-800 p-10 rounded-[2.5rem] border border-sky-500 shadow-xl transition-all hover:shadow-2xl hover:-translate-y-2 text-white">
             <div className="absolute top-8 right-8 text-white text-opacity-10 group-hover:text-opacity-20 group-hover:scale-110 transition-all duration-500">
                <ICONS.Globe className="h-20 w-20" />
             </div>
             <h4 className="text-3xl font-black mb-3 tracking-tight">AsiaCALL</h4>
             <p className="text-sky-100 mb-8 text-sm leading-relaxed max-w-xs">Explore Computer-Assisted Language Learning with AsiaCALL. Connecting the language technology community across Asia.</p>
             <a 
                href="https://asiacall.info" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center px-8 py-4 bg-white text-sky-600 font-black rounded-2xl hover:bg-sky-50 transition-all shadow-xl active:scale-95"
             >
                AsiaCALL Home
             </a>
          </div>
        </section>

        {/* Footer info */}
        <footer className="text-center pt-12 pb-8 border-t border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-[0.2em]">
          <p>© {new Date().getFullYear()} ICTE Robots. Powerful Audio-to-text intelligence.</p>
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;
