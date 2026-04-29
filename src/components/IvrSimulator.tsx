import React, { useState, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { translations } from '../data/translations';
import { Phone, PhoneOff, MessageSquare, Send, CheckCircle, ArrowLeft, Droplet, Zap, Trash2 } from 'lucide-react';
import VoiceFeedback from './VoiceFeedback';
import { BENCHMARKS } from '../data/mockData';

export const IvrSimulator: React.FC = () => {
  const { language, addLog, getCurrentFamily } = useAppState();
  const t = translations[language];
  const family = getCurrentFamily();

  const [mode, setMode] = useState<'menu' | 'call' | 'sms'>('menu');
  
  // IVR State
  const [ivrStep, setIvrStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedResource, setSelectedResource] = useState<'water' | 'electricity' | 'waste' | null>(null);
  const [typedAmount, setTypedAmount] = useState<string>('');
  const [ivrLogMsg, setIvrLogMsg] = useState<string>('');
  const [speakText, setSpeakText] = useState<string>('');

  // SMS State
  const [smsText, setSmsText] = useState<string>('');
  const [smsReceipt, setSmsReceipt] = useState<string>('');

  useEffect(() => {
    if (mode === 'call') {
      if (ivrStep === 1) {
        setSpeakText(t.ivrStep1 + " " + t.ivrStep2);
} else if (ivrStep === 2) {
  setSpeakText(`${t.press} ${typedAmount || '#'}... ${t.enterUnits} ${t.ivrStep3}`);
} else if (ivrStep === 3) {
  const savedAmount = selectedResource
          ? BENCHMARKS[selectedResource] - parseInt(typedAmount || '0')
          : 0;
        
        const feedback = `${t.ivrSuccess} ${savedAmount > 0 ? `${t.saved} ${savedAmount} ${t[selectedResource + 'Unit']}` : ''}`;
        setSpeakText(feedback);
        setIvrLogMsg(feedback);
      }
    } else {
      setSpeakText('');
    }
  }, [ivrStep, mode, selectedResource, language]);

  const startCall = () => {
    setMode('call');
    setIvrStep(1);
    setSelectedResource(null);
    setTypedAmount('');
    setIvrLogMsg('');
  };

  const handleKeypadPress = (num: string) => {
    if (ivrStep === 1) {
      if (num === '1') setSelectedResource('water');
      else if (num === '2') setSelectedResource('electricity');
      else if (num === '3') setSelectedResource('waste');
      else return;

      setIvrStep(2);
      setTypedAmount('');
    } else if (ivrStep === 2) {
      if (num === '#') {
        if (typedAmount && family) {
          const amount = parseInt(typedAmount);
          const currentUsage = { water: 10, electricity: 8, waste: 2 }; // Defaults
          
          if (selectedResource) {
            currentUsage[selectedResource] = amount;
          }

          // Fetch or maintain defaults for others if we don't have them
          addLog(family.id, currentUsage, 'voice');
          setIvrStep(3);
        }
      } else {
        // Append numbers
        if (typedAmount.length < 2) {
          setTypedAmount(prev => prev + num);
        }
      }
    }
  };

  const submitSms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsText.trim() || !family) return;

    // Simulate basic NLP parsing of SMS
    // e.g. "WATER 7" or "1 7"
    const text = smsText.toLowerCase().trim();
    let res: 'water' | 'electricity' | 'waste' = 'water';
    let amt = 0;

    if (text.includes('wat') || text.startsWith('1')) {
      res = 'water';
    } else if (text.includes('ele') || text.includes('pow') || text.startsWith('2')) {
      res = 'electricity';
    } else if (text.includes('was') || text.includes('gar') || text.startsWith('3')) {
      res = 'waste';
    }

    const match = text.match(/\d+/);
    if (match) {
      amt = parseInt(match[0]);
    } else {
      amt = 5; // Default fallback
    }

    const currentUsage = { water: 10, electricity: 8, waste: 2 };
    currentUsage[res] = amt;

    addLog(family.id, currentUsage, 'sms');

    const saved = BENCHMARKS[res] - amt;
    const resName = t[res];
    const unit = t[res + 'Unit'];
    
    setSmsReceipt(`SahaSanchay: SMS received! ${resName} used: ${amt} ${unit}. ${saved > 0 ? `Saved: ${saved} ${unit}!` : ''} Streak is now ${family.streak + 1} days!`);
    setSmsText('');
  };

  if (!family) {
    return <div className="p-4 bg-red-50 text-red-700 rounded-lg">{t.selectFamily}</div>;
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden max-w-md mx-auto">
      <div className="bg-emerald-800 p-4 text-white flex items-center justify-between">
        <div>
          <h3 className="font-bold text-lg flex items-center">
            <Phone className="w-5 h-5 mr-2 animate-pulse" />
            {t.ivrTitle}
          </h3>
          <p className="text-xs text-emerald-200">{t.ivrSub}</p>
        </div>
        {mode !== 'menu' && (
          <button 
            onClick={() => { setMode('menu'); setSmsReceipt(''); }}
            className="p-1.5 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white flex items-center gap-1 text-xs"
          >
            <ArrowLeft className="w-3 h-3" />
            {t.dashboard}
          </button>
        )}
      </div>

      <div className="p-4 bg-gray-50 flex flex-col items-center justify-center min-h-[300px]">
        {mode === 'menu' && (
          <div className="w-full space-y-4">
            <div className="text-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-sm font-medium text-gray-500 mb-1">{t.familyProfile}</p>
              <h4 className="text-xl font-bold text-gray-800">{family.name}</h4>
              <p className="text-xs text-gray-500">{t.area}: {family.area}</p>
            </div>

            <button
              onClick={startCall}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 shadow-lg hover:shadow-emerald-100 transform active:scale-98 transition"
            >
              <Phone className="w-6 h-6 fill-current" />
              {t.dialBtn}
            </button>

            <button
              onClick={() => { setMode('sms'); setSmsReceipt(''); }}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-100 transform active:scale-98 transition"
            >
              <MessageSquare className="w-6 h-6 fill-current" />
              {t.smsBtn}
            </button>
          </div>
        )}

        {mode === 'call' && (
          <div className="w-full max-w-[280px] bg-slate-900 text-white p-4 rounded-3xl border-[8px] border-slate-700 shadow-2xl flex flex-col items-center">
            {/* Phone Screen */}
            <div className={`w-full h-36 rounded-lg p-2 flex flex-col items-center justify-center text-center font-mono text-xs overflow-y-auto border-2 border-slate-600 ${
              ivrStep === 3 ? 'bg-emerald-950 text-emerald-400 border-emerald-500' : 'bg-slate-100 text-slate-800'
            }`}>
              {ivrStep === 1 && (
                <div className="space-y-1">
                  <p className="font-bold text-slate-500">1800-COMMUNITY</p>
                  <p className="text-emerald-600 font-bold animate-pulse">● Connected</p>
                  <hr className="my-1 border-slate-300" />
                  <p>{t.ivrStep1}</p>
                  <p className="font-bold text-emerald-700 mt-1">{t.ivrStep2}</p>
                </div>
              )}
              {ivrStep === 2 && (
                <div className="space-y-1">
                  <p className="font-bold text-slate-600 flex items-center justify-center gap-1">
                    {selectedResource === 'water' && <Droplet className="w-3 h-3 text-blue-500" />}
                    {selectedResource === 'electricity' && <Zap className="w-3 h-3 text-amber-500" />}
                    {selectedResource === 'waste' && <Trash2 className="w-3 h-3 text-stone-500" />}
                    {selectedResource ? t[selectedResource] : ''}
                  </p>
                  <hr className="my-1 border-slate-300" />
                  <p>{t.ivrStep3}</p>
                  <p className="text-xl font-bold tracking-widest text-emerald-600 bg-white px-2 py-0.5 rounded border border-slate-300 mt-1 min-h-[28px]">
                    {typedAmount || '_'}
                  </p>
                </div>
              )}
              {ivrStep === 3 && (
                <div className="space-y-1">
                  <CheckCircle className="w-6 h-6 text-emerald-400 mx-auto animate-bounce" />
                  <p className="font-bold text-sm">Success</p>
                  <p className="text-[10px] leading-tight text-emerald-300">{ivrLogMsg}</p>
                </div>
              )}
            </div>

            {/* Voice Feedback Tool */}
            {speakText && (
              <div className="mt-2 flex items-center gap-2 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                <span className="text-[10px] text-slate-400 font-mono">{t.ivrVoiceFeedback}</span>
                <VoiceFeedback text={speakText} autoPlay />
              </div>
            )}

{/* Keypad */}
{ivrStep !== 3 && (
  <div className="grid grid-cols-3 gap-2 mt-4 w-full px-2">
    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((key) => (
      <button
        key={key}
        onClick={() => handleKeypadPress(key)}
                    className={`h-11 rounded-xl bg-slate-800 border border-slate-700 flex flex-col items-center justify-center hover:bg-slate-700 active:bg-slate-600 font-bold text-base select-none ${
                      (ivrStep === 1 && (key === '1' || key === '2' || key === '3')) || (ivrStep === 2 && (key.match(/\d/) || key === '#'))
                        ? 'border-emerald-500 text-emerald-400 shadow shadow-emerald-500/20'
                        : 'text-slate-300'
                    }`}
                  >
                    {key}
                    {key === '1' && <span className="text-[8px] text-slate-500 font-normal">WATER</span>}
                    {key === '2' && <span className="text-[8px] text-slate-500 font-normal">ELEC</span>}
                    {key === '3' && <span className="text-[8px] text-slate-500 font-normal">WASTE</span>}
                  </button>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="w-full mt-4 flex justify-center">
              <button
                onClick={() => setMode('menu')}
                className={`py-2 px-6 rounded-full font-bold flex items-center justify-center gap-2 transition text-sm ${
                  ivrStep === 3
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                    : 'bg-red-500 hover:bg-red-600 text-white'
                }`}
              >
                {ivrStep === 3 ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Done
                  </>
                ) : (
                  <>
                    <PhoneOff className="w-4 h-4" />
                    {t.hangUp}
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {mode === 'sms' && (
          <div className="w-full max-w-[320px] bg-slate-200 p-3 rounded-2xl border-4 border-slate-300 shadow-xl flex flex-col h-[420px]">
            {/* Chat History */}
            <div className="flex-1 bg-slate-50 rounded-lg p-2 overflow-y-auto space-y-3 border border-slate-300 font-sans text-xs">
              <div className="text-center text-[10px] text-slate-400">Today</div>
              
              {smsReceipt && (
                <>
                  <div className="flex justify-end">
                    <div className="bg-blue-500 text-white p-2 rounded-l-lg rounded-tr-lg max-w-[80%] shadow-sm">
                      Reported Resource via SMS
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-emerald-100 text-emerald-800 p-2 rounded-r-lg rounded-tl-lg max-w-[80%] border border-emerald-200 shadow-sm flex items-start gap-1">
                      <CheckCircle className="w-3 h-3 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-bold text-[10px] text-emerald-700">SahaSanchay Bot</p>
                        <p>{smsReceipt}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Form */}
            <form onSubmit={submitSms} className="mt-2 flex gap-2">
              <input
                type="text"
                value={smsText}
                onChange={(e) => setSmsText(e.target.value)}
                placeholder="e.g., WATER 7 or 1 7"
                className="flex-1 px-3 py-2 rounded-lg text-xs bg-white border border-slate-300 focus:outline-none focus:border-blue-500 text-slate-800 font-mono"
              />
              <button
                type="submit"
                disabled={!smsText.trim()}
                className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            
            <div className="mt-1 bg-white border border-slate-200 rounded p-1.5 text-[10px] text-slate-500 font-mono flex flex-col gap-0.5">
              <p className="font-bold">Format Options:</p>
              <p>• WATER [Litres] (e.g. WATER 30)</p>
              <p>• ELEC [kWh] (e.g. ELEC 2.5)</p>
              <p>• WASTE [kg] (e.g. WASTE 1.5)</p>
              <p className="text-[9px] text-blue-500 mt-0.5">Or use numbers: 1 = Water, 2 = Elec, 3 = Waste</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default IvrSimulator;
