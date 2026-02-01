
import React, { useState, useRef, useEffect } from 'react';
import { TranscriptionLanguage, LANGUAGE_LABELS, User } from '../types';
import { ICONS } from '../constants';
import { transcribeAudioFile, createLiveTranscriptionSession } from '../services/geminiService';
import { saveTranscription } from '../services/storageService';

interface TranscriptionToolProps {
  user: User | null;
  onTranscriptionComplete: () => void;
  onRequestLogin: () => void;
}

const MAX_FREE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_PRO_SIZE = 25 * 1024 * 1024; // 25MB

const TIPS = [
  "Scanning linguistic patterns...",
  "Identifying speaker nuances...",
  "Filtering background noise...",
  "Mapping semantic structure...",
  "Optimizing grammar syntax...",
  "Cross-referencing vocabulary...",
  "Analyzing tone and pacing..."
];

const PROCESSING_STEPS = [
  'Reading File',
  'Analyzing Audio',
  'Generating Text',
  'Finalizing'
];

const TranscriptionTool: React.FC<TranscriptionToolProps> = ({ user, onTranscriptionComplete, onRequestLogin }) => {
  const [selectedLang, setSelectedLang] = useState<TranscriptionLanguage>(TranscriptionLanguage.English);
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('Copy');
  
  // UX Sensors
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [currentTip, setCurrentTip] = useState(TIPS[0]);
  
  const liveSessionRef = useRef<any>(null);
  const progressIntervalRef = useRef<any>(null);
  const tipIntervalRef = useRef<any>(null);

  const wordCount = transcription.trim() ? transcription.trim().split(/\s+/).length : 0;

  useEffect(() => {
    if (isUploading) {
      tipIntervalRef.current = setInterval(() => {
        setCurrentTip(TIPS[Math.floor(Math.random() * TIPS.length)]);
      }, 2500);
    } else {
      clearInterval(tipIntervalRef.current);
    }
    return () => clearInterval(tipIntervalRef.current);
  }, [isUploading]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcription);
      setCopyStatus('Copied!');
      setTimeout(() => setCopyStatus('Copy'), 2000);
    } catch (err) {
      setError("Clipboard access failed.");
    }
  };

  const handleDownload = () => {
    if (!user) {
      onRequestLogin();
      return;
    }
    const blob = new Blob([transcription], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ict-robots-${new Date().getTime()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check limits immediately
    const isPro = user?.subscription === 'pro';
    const limit = isPro ? MAX_PRO_SIZE : MAX_FREE_SIZE;

    if (file.size > limit) {
       if (!user) {
        setError("Guest limit is 5MB. Sign in to access your library!");
        onRequestLogin();
      } else if (user.subscription === 'pending') {
        setError("Your Pro upgrade is currently pending verification. Limit remains 5MB.");
      } else {
        setError(`Limit reached (5MB). Please upgrade to Pro for 25MB uploads.`);
      }
      return;
    }
    
    setError('');
    setSelectedFile(file);
    setTranscription('');
    // Reset process state
    setUploadProgress(0);
    setCurrentStepIndex(0);
  };

  const startProcessing = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setError('');
    setUploadProgress(0);
    setCurrentStepIndex(0);
    
    let progress = 0;
    progressIntervalRef.current = setInterval(() => {
      progress += Math.random() * 1.5;
      if (progress > 95) progress = 95; // Hold at 95%
      
      setUploadProgress(Math.floor(progress));
      
      // Update steps based on progress thresholds
      if (progress < 25) setCurrentStepIndex(0); // Reading
      else if (progress < 55) setCurrentStepIndex(1); // Analyzing
      else if (progress < 85) setCurrentStepIndex(2); // Generating
      else setCurrentStepIndex(3); // Finalizing
      
    }, 150);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
           const base64Data = (reader.result as string).split(',')[1];
           const text = await transcribeAudioFile(base64Data, selectedFile.type, selectedLang);
           
           clearInterval(progressIntervalRef.current);
           setUploadProgress(100);
           setCurrentStepIndex(4); // All done
           setTranscription(text);
           
           if (user) {
             await saveTranscription({
               id: Math.random().toString(36).substr(2, 9),
               userId: user.id,
               fileName: selectedFile.name,
               language: LANGUAGE_LABELS[selectedLang],
               content: text,
               timestamp: Date.now(),
             });
             onTranscriptionComplete();
           }
        } catch (apiErr) {
           setError("AI Processing failed. The file might be corrupted or too complex.");
        } finally {
           setIsUploading(false);
        }
      };
      reader.readAsDataURL(selectedFile);
    } catch (err: any) {
      setError("File reading failed.");
      setIsUploading(false);
      clearInterval(progressIntervalRef.current);
    }
  };

  const startLive = async () => {
    // STRICT SECURITY: ONLY active 'pro' members can use live session
    if (!user || user.subscription !== 'pro') {
      if (!user) {
        setError("Sign in required for live sessions.");
        onRequestLogin();
      } else if (user.subscription === 'pending') {
        setError("Verification Pending: Your Pro access will be active within 24 hours of payment.");
      } else {
        setError("Live Transcription is a Professional Tier feature.");
      }
      return;
    }

    setTranscription('');
    setIsRecording(true);
    setError('');
    setSelectedFile(null); // Clear file selection if switching to live

    try {
      liveSessionRef.current = await createLiveTranscriptionSession(
        selectedLang,
        (text) => {
          setTranscription(prev => prev + ' ' + text);
        },
        (err) => {
          setError(err);
          stopLive();
        }
      );
    } catch (err: any) {
      setError("Mic Access Denied.");
      setIsRecording(false);
    }
  };

  const stopLive = () => {
    if (liveSessionRef.current) {
      liveSessionRef.current.then((session: any) => session.close());
      liveSessionRef.current = null;
    }
    setIsRecording(false);

    if (transcription.trim() && user) {
      saveTranscription({
        id: Math.random().toString(36).substr(2, 9),
        userId: user.id,
        fileName: 'Live Recording',
        language: LANGUAGE_LABELS[selectedLang],
        content: transcription,
        timestamp: Date.now(),
      });
      onTranscriptionComplete();
    }
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, []);

  return (
    <div className="space-y-8">
      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row gap-6 items-center">
        
        <div className="w-full lg:w-72">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-1">Native Language</label>
          <div className="relative group">
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value as TranscriptionLanguage)}
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-4 px-5 text-slate-900 font-bold focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 outline-none appearance-none transition-all cursor-pointer"
            >
              {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
            <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
        </div>

        <div className="flex flex-1 w-full gap-4">
          {!isRecording ? (
            <button
              disabled={isUploading}
              onClick={startLive}
              className={`flex-1 flex items-center justify-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black rounded-2xl hover:shadow-2xl hover:shadow-indigo-200 transition-all active:scale-[0.98] ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <ICONS.Microphone className="mr-3 h-6 w-6" />
              Live Session
            </button>
          ) : (
            <button
              onClick={stopLive}
              className="flex-1 flex items-center justify-center px-8 py-4 bg-rose-500 text-white font-black rounded-2xl hover:shadow-2xl hover:shadow-rose-100 transition-all animate-pulse"
            >
              <span className="mr-3 h-3 w-3 rounded-full bg-white shadow-sm"></span>
              Stop Session
            </button>
          )}

          <label className={`flex-1 flex items-center justify-center px-8 py-4 bg-white border-2 border-slate-100 text-slate-900 font-black rounded-2xl hover:border-indigo-500 hover:text-indigo-600 cursor-pointer transition-all shadow-sm ${isUploading ? 'opacity-50 cursor-wait' : ''}`}>
            <ICONS.Upload className="mr-3 h-6 w-6 text-indigo-500" />
            Select Audio
            <input type="file" className="hidden" accept="audio/*" onChange={handleFileSelect} disabled={isUploading || isRecording} />
          </label>
        </div>
      </div>

      {/* File Sensor Area */}
      {selectedFile && !isRecording && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-500">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
             <div className="flex items-center space-x-4 w-full md:w-auto">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm border border-slate-100">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900 text-sm truncate max-w-[200px]">{selectedFile.name}</h4>
                  <p className="text-xs text-slate-500 font-medium">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
             </div>

             {!isUploading && (
               <button 
                 onClick={startProcessing}
                 className="w-full md:w-auto px-6 py-3 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
               >
                 Start Transcribing
               </button>
             )}
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-l-4 border-rose-500 text-rose-700 text-sm font-bold rounded-r-xl flex items-center animate-bounce-short">
          <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
          {error}
        </div>
      )}

      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-3xl blur opacity-20 group-hover:opacity-30 transition duration-1000"></div>
        <div className="relative bg-white rounded-2xl overflow-hidden border border-slate-100">
          <div className="flex flex-col md:flex-row justify-between md:items-center px-6 py-4 bg-slate-50 border-b border-slate-100 gap-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center">
              <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2"></span>
              Transcript Output
              <span className="ml-4 text-[10px] text-slate-400 font-bold bg-white px-2 py-1 rounded-md border border-slate-200">
                {wordCount} words
              </span>
            </h3>
            
            <div className="flex items-center space-x-3">
              {transcription && (
                <>
                  <button 
                    onClick={handleCopy}
                    className="text-xs font-black text-slate-600 hover:text-indigo-600 flex items-center bg-white border border-slate-200 px-3 py-1.5 rounded-lg transition-all"
                  >
                    {copyStatus}
                  </button>
                  <button 
                    onClick={handleDownload}
                    className="text-xs font-black text-indigo-600 hover:text-indigo-800 flex items-center bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Download .txt
                  </button>
                </>
              )}
              <div className="flex items-center space-x-2">
                <span className={`h-2 w-2 rounded-full ${isUploading || isRecording ? 'bg-amber-400 animate-pulse' : transcription ? 'bg-green-500' : 'bg-slate-300'}`}></span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                  {isUploading ? 'Analysing' : isRecording ? 'Recording' : transcription ? 'Complete' : 'Idle'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="min-h-[300px] max-h-[500px] overflow-y-auto bg-white text-slate-800 text-lg leading-relaxed font-medium transition-all relative">
            {isUploading ? (
              // MISSION CONTROL PANEL
              <div className="absolute inset-0 bg-slate-900 text-white flex flex-col items-center justify-center overflow-hidden scan-grid">
                 <div className="absolute inset-x-0 h-[2px] bg-indigo-500/50 shadow-[0_0_10px_rgba(99,102,241,1)] animate-scan-line z-10"></div>
                 
                 {/* Center Content */}
                 <div className="relative z-20 w-full max-w-lg px-8">
                   
                   {/* Main Progress Circle */}
                   <div className="flex justify-center mb-8">
                     <div className="relative w-32 h-32 flex items-center justify-center">
                       <svg className="w-full h-full transform -rotate-90">
                         <circle cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-800" />
                         <circle cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-indigo-500 transition-all duration-300 ease-linear" strokeDasharray="377" strokeDashoffset={377 - (377 * uploadProgress) / 100} />
                       </svg>
                       <div className="absolute flex flex-col items-center">
                         <span className="text-3xl font-black tracking-tighter">{uploadProgress}%</span>
                         <span className="text-[9px] uppercase tracking-widest text-indigo-400">Processed</span>
                       </div>
                     </div>
                   </div>

                   {/* Step Tracker */}
                   <div className="flex justify-between items-center mb-10 relative">
                      {/* Connector Line */}
                      <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-800 -z-10"></div>
                      
                      {PROCESSING_STEPS.map((step, index) => {
                         const isActive = index === currentStepIndex;
                         const isCompleted = index < currentStepIndex;
                         
                         return (
                           <div key={step} className="flex flex-col items-center group">
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${isCompleted ? 'bg-emerald-500 border-emerald-500' : isActive ? 'bg-indigo-600 border-indigo-500 scale-125 shadow-[0_0_10px_rgba(99,102,241,0.6)]' : 'bg-slate-900 border-slate-700'}`}>
                                 {isCompleted && <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>}
                              </div>
                              <span className={`absolute mt-6 text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${isActive ? 'text-white' : isCompleted ? 'text-emerald-500' : 'text-slate-600'} ${isActive ? 'opacity-100' : 'opacity-0 md:opacity-100'}`}>
                                {step}
                              </span>
                           </div>
                         );
                      })}
                   </div>

                   {/* Scanning Waveform */}
                   <div className="h-10 flex items-center justify-center gap-1 mb-4 opacity-50">
                      {[...Array(20)].map((_, i) => (
                        <div key={i} className="w-1 bg-indigo-500 rounded-full wave-bar" style={{ animationDelay: `${i * 0.05}s`, height: `${Math.random() * 100}%` }}></div>
                      ))}
                   </div>

                   {/* Intelligence Tips */}
                   <div className="text-center h-6">
                      <p className="text-xs text-indigo-300 font-mono animate-pulse">{currentTip}</p>
                   </div>

                 </div>
              </div>
            ) : isRecording ? (
              <div className="p-8 space-y-4">
                 <div className="flex items-center space-x-1 h-8">
                    <div className="w-1 bg-indigo-600 animate-music-bar-1"></div>
                    <div className="w-1 bg-purple-600 animate-music-bar-2"></div>
                    <div className="w-1 bg-pink-500 animate-music-bar-3"></div>
                    <div className="w-1 bg-indigo-400 animate-music-bar-2"></div>
                    <div className="w-1 bg-purple-400 animate-music-bar-1"></div>
                 </div>
                 <p className="text-slate-800 italic">{transcription || 'Capturing voice data...'}</p>
              </div>
            ) : transcription ? (
              <div className="p-8 whitespace-pre-wrap selection:bg-indigo-100">
                {transcription}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-20 text-center p-8">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 mb-4">
                  <ICONS.Microphone className="w-8 h-8" />
                </div>
                <p className="text-slate-400 font-medium text-sm">Capture or upload audio to see text here.<br/><span className="text-[10px] uppercase font-black text-slate-300">Limits: 5MB Free / 25MB Pro (~30 mins)</span></p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes music-bar-1 { 0%, 100% { height: 4px; } 50% { height: 24px; } }
        @keyframes music-bar-2 { 0%, 100% { height: 8px; } 50% { height: 16px; } }
        @keyframes music-bar-3 { 0%, 100% { height: 12px; } 50% { height: 32px; } }
        .animate-music-bar-1 { animation: music-bar-1 0.8s ease-in-out infinite; }
        .animate-music-bar-2 { animation: music-bar-2 0.7s ease-in-out infinite; }
        .animate-music-bar-3 { animation: music-bar-3 0.6s ease-in-out infinite; }
        @keyframes bounce-short { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        .animate-bounce-short { animation: bounce-short 1s ease-in-out infinite; }
      `}</style>
    </div>
  );
};

export default TranscriptionTool;
