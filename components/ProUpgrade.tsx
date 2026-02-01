
import React, { useState } from 'react';
import { User, PLAN_DETAILS, PlanTier } from '../types';
import { updateUser as updateUserService } from '../services/storageService';

interface ProUpgradeProps {
  user: User | null;
  onSuccess: (updatedUser: User) => void;
  onCancel: () => void;
  onRequestLogin: () => void;
}

const PAYPAL_DIRECT_LINK = "https://www.paypal.com/ncp/payment/7W4QNH6LTEF7J";
// Using the raw version of the user-provided GitHub image link
const PAYPAL_QR_IMAGE_URL = "https://raw.githubusercontent.com/phamho1/icteaudio/861aeb7a9242630071c737062d34319f302338a3/ICTE_qr_code.png";

const ProUpgrade: React.FC<ProUpgradeProps> = ({ user, onSuccess, onCancel, onRequestLogin }) => {
  const [step, setStep] = useState<'info' | 'payment' | 'success'>('info');
  const [selectedTier, setSelectedTier] = useState<PlanTier>('monthly');
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePaymentRequest = async () => {
    if (!user) {
      onRequestLogin();
      return;
    }
    setIsProcessing(true);
    
    const updatedUser = { ...user, subscription: 'pending' as const, planTier: selectedTier };
    await updateUserService(updatedUser);
    
    setIsProcessing(false);
    setStep('success');
  };

  const tiers: PlanTier[] = ['monthly', 'quarterly', 'semi-annual', 'annual'];
  const currentPlan = PLAN_DETAILS[selectedTier];

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in zoom-in duration-500">
      {step === 'info' && (
        <div className="bg-white rounded-[3rem] shadow-2xl shadow-indigo-100 overflow-hidden border border-slate-100">
          <div className="p-10 md:p-16">
            <div className="text-center mb-12">
               <div className="inline-flex p-3 bg-indigo-600 rounded-2xl mb-6 shadow-xl shadow-indigo-100">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" /></svg>
               </div>
               <h2 className="text-5xl font-black text-slate-900 mb-4 tracking-tighter">Nexus Professional</h2>
               <p className="text-slate-500 max-w-xl mx-auto font-medium">Unlock unlimited live transcription, massive file support (25MB), and premium AI linguistic models.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
              {tiers.map((tier) => {
                const details = PLAN_DETAILS[tier];
                const isSelected = selectedTier === tier;
                return (
                  <button
                    key={tier}
                    onClick={() => setSelectedTier(tier)}
                    className={`relative p-8 rounded-3xl border-2 transition-all flex flex-col text-left group ${
                      isSelected 
                        ? 'border-indigo-600 bg-indigo-50/30 ring-8 ring-indigo-50 shadow-lg scale-[1.02]' 
                        : 'border-slate-100 bg-white hover:border-indigo-200'
                    }`}
                  >
                    {details.discount > 0 && (
                      <span className="absolute -top-3 left-6 bg-emerald-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-md">
                        -{details.discount}% Value
                      </span>
                    )}
                    <h3 className="font-black text-slate-900 text-lg mb-1">{details.label}</h3>
                    <div className="mt-auto">
                      <span className="text-3xl font-black text-indigo-600">${details.price}</span>
                      <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest ml-1">Total</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col items-center space-y-6">
              <button 
                onClick={() => setStep('payment')} 
                className="w-full max-w-md py-5 bg-indigo-600 text-white font-black rounded-[2rem] text-lg hover:bg-indigo-700 shadow-2xl shadow-indigo-100 transition-all active:scale-[0.98] flex items-center justify-center group"
              >
                Proceed to Payment (${currentPlan.price})
                <svg className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
              <button onClick={onCancel} className="text-xs font-black text-slate-400 uppercase tracking-widest hover:text-slate-600">Back to Dashboard</button>
            </div>
          </div>
        </div>
      )}

      {step === 'payment' && (
        <div className="bg-white rounded-[3rem] shadow-2xl shadow-indigo-100 p-12 text-center max-w-lg mx-auto border border-slate-100 animate-in slide-in-from-bottom-4">
          <h2 className="text-3xl font-black text-slate-900 mb-2 tracking-tight">Payment Terminal</h2>
          <p className="text-slate-500 text-sm mb-10 font-medium">Complete your contribution for the <span className="text-indigo-600 font-bold">{currentPlan.label}</span> tier</p>
          
          <div className="space-y-8">
            <div className="p-8 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-4 text-[10px] font-black text-indigo-500 uppercase tracking-[0.3em]">Official QR Code</div>
              
              <div className="bg-white p-6 rounded-3xl shadow-xl inline-block group transition-transform hover:scale-105 border border-slate-100">
                <img 
                  src={PAYPAL_QR_IMAGE_URL} 
                  alt="PayPal Payment QR" 
                  className="w-48 h-48 object-contain"
                />
              </div>

              <div className="mt-8 flex flex-col items-center bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Total Amount Due</span>
                <span className="font-black text-5xl text-indigo-600 tracking-tighter">${currentPlan.price}.00 <span className="text-xl text-slate-300">USD</span></span>
                <div className="mt-4 px-3 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded-lg uppercase tracking-widest">
                  {currentPlan.label} Professional License
                </div>
              </div>
            </div>

            <div className="flex flex-col space-y-4">
              <a 
                href={PAYPAL_DIRECT_LINK} 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full py-5 bg-[#0070ba] text-white font-black rounded-2xl flex items-center justify-center hover:bg-[#005ea6] transition-all shadow-xl shadow-blue-100 active:scale-95 group"
              >
                <span className="italic mr-1">Pay</span><span className="font-extrabold italic mr-3">Pal</span> Secure Portal
                <svg className="w-5 h-5 group-hover:rotate-12 transition-transform" fill="currentColor" viewBox="0 0 24 24"><path d="M20.007 21.003L22.133 7.103c.137-.895-.213-1.638-.975-2.072-1.134-.648-2.651-.831-4.148-.831h-8.13c-.941 0-1.747.708-1.839 1.644l-2.015 20.372a1.004 1.004 0 0 0 .997 1.101h4.632l.345-3.522h4.868c4.463 0 7.915-3.642 8.138-8.16l.001-.002zm-12.016-1.671L8.71 11.458c.036-.367.346-.644.715-.644h3.692c2.618 0 4.646 2.126 4.646 4.749 0 2.623-2.028 4.749-4.646 4.749h-3.126z"/></svg>
              </a>
              <button 
                onClick={handlePaymentRequest}
                disabled={isProcessing}
                className="text-xs font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest pt-2 flex items-center justify-center disabled:opacity-50"
              >
                {isProcessing ? "Verifying..." : "Confirm Payment Sent"}
                {!isProcessing && <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>}
              </button>
              <button onClick={() => setStep('info')} className="text-[10px] font-black text-slate-300 uppercase tracking-widest hover:text-slate-500">Modify Plan Selection</button>
            </div>
          </div>
        </div>
      )}

      {step === 'success' && (
        <div className="bg-white rounded-[3rem] shadow-2xl p-16 text-center space-y-8 max-w-2xl mx-auto border border-slate-100 animate-in zoom-in duration-500">
          <div className="h-24 w-24 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mx-auto mb-4 shadow-inner ring-8 ring-emerald-50/50">
            <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Transmission Received</h2>
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
            <p className="text-slate-500 leading-relaxed font-medium">
              Your request for the <span className="font-black text-indigo-600 uppercase tracking-widest text-sm">{currentPlan.label}</span> license has been queued for Admin verification. 
              Please allow up to 24 hours for our team to confirm your <span className="font-black text-slate-900">${currentPlan.price} USD</span> contribution.
            </p>
          </div>
          <button 
            onClick={() => user && onSuccess({ ...user, subscription: 'pending', planTier: selectedTier })} 
            className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl hover:bg-black transition-all shadow-2xl active:scale-[0.98]"
          >
            Return to Dashboard
          </button>
        </div>
      )}
    </div>
  );
};

export default ProUpgrade;
