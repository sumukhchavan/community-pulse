import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Mic, MicOff, X, Volume2, Loader2 } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

const LANG_MAP: Record<string, string> = {
  en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', ta: 'ta-IN', te: 'te-IN',
};
const UNIT_MAP = { water: 'Litres', electricity: 'kWh', waste: 'kg' } as const;

interface Message { role: 'user' | 'assistant'; text: string; }
type ResourceKey = 'water' | 'electricity' | 'waste';

export const VoiceAssistant: React.FC = () => {
  const { language, setLanguage, setCurrentView, getCurrentFamily, families, addLog, getFamilySavings } = useAppState();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [unsupportedToast, setUnsupportedToast] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: 'Hello! I am your SahaSanchay voice assistant. Try: "Log water 30 litres", "Read my dashboard", "Switch to admin", or "Best family".' }
  ]);
  // Multi-step conversation state
  const [pendingResource, setPendingResource] = useState<ResourceKey | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  // KEY FIX: use a ref to avoid stale closures in onend
  const transcriptRef = useRef('');
  const pendingResourceRef = useRef<ResourceKey | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const supported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;

  // Keep pendingResourceRef in sync
  useEffect(() => { pendingResourceRef.current = pendingResource; }, [pendingResource]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speak = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setSpeaking(true);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG_MAP[language] || 'en-IN';
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(LANG_MAP[language] || 'en'));
    if (voice) u.voice = voice;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, [language]);

  const addMessage = useCallback((role: 'user' | 'assistant', text: string) => {
    setMessages(prev => [...prev, { role, text }]);
  }, []);

  const detectResource = (lower: string): ResourceKey | null => {
    if (/water|liter|litre|पानी|தண்ணீர்|నీరు|पाणी/.test(lower)) return 'water';
    if (/elec|power|kwh|बिजली|மின்|విద్యుత్|वीज/.test(lower)) return 'electricity';
    if (/waste|garbage|trash|कचरा|கழிவு|చెత్త|कचरा/.test(lower)) return 'waste';
    return null;
  };

  const parseCommand = useCallback((text: string): string => {
    const lower = text.toLowerCase().trim();
    const family = getCurrentFamily();

    // Navigation
    if (/(switch|go|open|show).*(admin|organis|organiz)/.test(lower)) { setCurrentView('admin'); return 'Switching to Organizer view.'; }
    if (/(switch|go|open|show).*(kiosk|public|board)/.test(lower)) { setCurrentView('kiosk'); return 'Opening Community Board.'; }
    if (/(switch|go|open|show).*(resident|home|my)/.test(lower)) { setCurrentView('resident'); return 'Going to Resident view.'; }
    if (/(switch|go|open|show).*(community)/.test(lower)) { setCurrentView('community'); return 'Opening Community view.'; }

    // Language
    if (/hindi|हिंदी/.test(lower)) { setLanguage('hi'); return 'Language switched to Hindi.'; }
    if (/marathi|मराठी/.test(lower)) { setLanguage('mr'); return 'Language switched to Marathi.'; }
    if (/tamil|தமிழ்/.test(lower)) { setLanguage('ta'); return 'Language switched to Tamil.'; }
    if (/telugu|తెలుగు/.test(lower)) { setLanguage('te'); return 'Language switched to Telugu.'; }
    if (/english/.test(lower)) { setLanguage('en'); return 'Language switched to English.'; }

    // Log with amount in same utterance: "water 30" / "log electricity 2.5"
    const numMatch = lower.match(/(\d+(?:\.\d+)?)/);
    const resource = detectResource(lower);
    if (resource && numMatch && family) {
      const amount = parseFloat(numMatch[1]);
      const usage: Record<ResourceKey, number> = { water: 10, electricity: 3, waste: 1 };
      usage[resource] = amount;
      addLog(family.id, usage, 'voice');
      // Send auto-fill event
      window.dispatchEvent(new CustomEvent('sahasanchay:voice-fill', { detail: { [resource]: amount } }));
      fetch('/api/voice-parse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transcript: text }) })
        .then(r => r.json()).then(p => { if (p.water != null || p.electricity != null) window.dispatchEvent(new CustomEvent('sahasanchay:voice-fill', { detail: p })); }).catch(() => {});
      return `Logged ${resource}: ${amount} ${UNIT_MAP[resource]} for ${family.headOfFamily}. Streak updated! ✅`;
    }

    // Resource name only → ask for amount
    if (resource && family && !numMatch) {
      setPendingResource(resource);
      pendingResourceRef.current = resource;
      return `How many ${UNIT_MAP[resource]} of ${resource} did you use today? Please say the number.`;
    }

    // Dashboard read
    if (/(read|tell|what|check|my).*(dashboard|score|streak|status|summary)/.test(lower)) {
      if (!family) return 'No family selected.';
      const savings = getFamilySavings(family.id);
      return `${family.headOfFamily}: Streak ${family.streak} days, Trust ${family.trustScore}%. Water saved ${savings.water}L, Electricity ${savings.electricity} kWh, Waste ${savings.waste} kg. Rewards: ${family.rewards.length}.`;
    }

    // Best family
    if (/(best|top|highest|leading|leader|winner)/.test(lower)) {
      const sorted = [...families].sort((a, b) => (b.streak + b.trustScore) - (a.streak + a.trustScore));
      const top = sorted[0];
      return `Top family: ${top.headOfFamily} from ${top.area.split(' (')[0]}, streak ${top.streak} days, trust ${top.trustScore}%.`;
    }

    if (/(streak|days|consistent)/.test(lower)) { if (!family) return 'No family selected.'; return `${family.headOfFamily} has a ${family.streak}-day streak.`; }
    if (/(trust|score|honest|reliab)/.test(lower)) { if (!family) return 'No family selected.'; return `${family.headOfFamily}'s trust score is ${family.trustScore}%.`; }
    if (/(help|what can|commands|options)/.test(lower)) return 'Say: "Water 30 litres", "Electricity 2.5 kWh", "Waste 1 kg", "Read my dashboard", "Switch to admin", "Best family", "Set language Hindi".';
    if (/(hello|hi|namaste|hey)/.test(lower)) { if (family) return `Namaste, ${family.headOfFamily}! How can I help?`; return 'Namaste! Say "help" for commands.'; }

    return `I heard: "${text}". Try saying "help" for available commands.`;
  }, [getCurrentFamily, families, addLog, getFamilySavings, setCurrentView, setLanguage]);

  const handleTranscriptEnd = useCallback((text: string) => {
    if (!text.trim()) return;
    addMessage('user', text);
    const family = getCurrentFamily();

    // MULTI-STEP: if awaiting amount from previous turn
    if (pendingResourceRef.current) {
      const resource = pendingResourceRef.current;
      const numMatch = text.match(/(\d+(?:\.\d+)?)/);
      if (numMatch && family) {
        const amount = parseFloat(numMatch[1]);
        const usage: Record<ResourceKey, number> = { water: 10, electricity: 3, waste: 1 };
        usage[resource] = amount;
        addLog(family.id, usage, 'voice');
        window.dispatchEvent(new CustomEvent('sahasanchay:voice-fill', { detail: { [resource]: amount } }));
        const response = `Logged ${resource}: ${amount} ${UNIT_MAP[resource]} for ${family.headOfFamily}. Streak updated! ✅`;
        addMessage('assistant', response);
        speak(response);
        setPendingResource(null);
        pendingResourceRef.current = null;
      } else {
        const response = `I didn't hear a number. Please say just the amount, for example "30" or "2 point 5".`;
        addMessage('assistant', response);
        speak(response);
      }
      return;
    }

    // Normal command parse
    const response = parseCommand(text);
    addMessage('assistant', response);
    setTimeout(() => speak(response), 200);
  }, [addMessage, getCurrentFamily, addLog, speak, parseCommand]);

  const startListening = useCallback(() => {
    if (!supported) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = LANG_MAP[language] || 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => { setListening(true); setTranscript(''); transcriptRef.current = ''; };

    recognition.onresult = (e) => {
      // Capture both interim and final — use final if available
      let finalText = '';
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interimText += e.results[i][0].transcript;
      }
      const combined = finalText || interimText;
      // Build full transcript from all results so far
      let full = '';
      for (let i = 0; i < e.results.length; i++) { full += e.results[i][0].transcript; }
      transcriptRef.current = full;
      setTranscript(full);
    };

    recognition.onend = () => {
      setListening(false);
      const captured = transcriptRef.current;
      transcriptRef.current = '';
      setTranscript('');
      handleTranscriptEnd(captured);
    };

    recognition.onerror = (e) => {
      setListening(false);
      if (e.error === 'no-speech') {
        addMessage('assistant', 'I didn\'t hear anything. Tap Speak and try again.');
      } else if (e.error === 'not-allowed') {
        addMessage('assistant', '🎙️ Microphone access denied. Please allow microphone in your browser settings.');
      }
    };

    try { recognition.start(); } catch (_) {}
  }, [supported, language, handleTranscriptEnd, addMessage]);

  const stopListening = () => { recognitionRef.current?.stop(); setListening(false); };
  const toggleListen = () => { if (listening) stopListening(); else startListening(); };

  if (!supported) {
    return (
      <>
        {unsupportedToast && (
          <div className="fixed bottom-24 right-6 z-50 bg-red-600 text-white text-xs px-4 py-2 rounded-xl shadow-lg">
            Voice not supported on this browser. Use Chrome.
          </div>
        )}
        <button id="voice-assistant-orb" onClick={() => { setUnsupportedToast(true); setTimeout(() => setUnsupportedToast(false), 3000); }}
          className="fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full shadow-2xl flex items-center justify-center bg-gradient-to-br from-violet-600 to-indigo-700 focus:outline-none">
          <Mic className="w-7 h-7 text-white/50" />
        </button>
      </>
    );
  }

  return (
    <>
      {/* Floating orb */}
      <button id="voice-assistant-orb"
        onClick={() => { if (!open) setOpen(true); else toggleListen(); }}
        className={`fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 focus:outline-none ${
          listening ? 'bg-red-500 scale-110 shadow-red-400/60'
          : speaking ? 'bg-emerald-500 scale-105 shadow-emerald-400/60'
          : 'bg-gradient-to-br from-violet-600 to-indigo-700 hover:scale-110 shadow-violet-500/40'
        }`} title="Voice Assistant" aria-label="Voice Assistant">
        {(listening || speaking) && (
          <>
            <span className="absolute inset-0 rounded-full animate-ping opacity-30 bg-current" />
            <span className="absolute inset-[-6px] rounded-full animate-ping opacity-20 bg-current" style={{ animationDelay: '0.3s' }} />
          </>
        )}
        {listening ? <MicOff className="w-7 h-7 text-white relative z-10" />
          : speaking ? <Volume2 className="w-7 h-7 text-white relative z-10 animate-bounce" />
          : <Mic className="w-7 h-7 text-white relative z-10" />}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[92vw] sm:w-96 bg-white rounded-3xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden" style={{ maxHeight: '70vh' }}>
          {/* Header */}
          <div className="bg-gradient-to-r from-violet-600 to-indigo-700 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${listening ? 'bg-red-400 animate-pulse' : speaking ? 'bg-green-400 animate-pulse' : 'bg-white/40'}`} />
              <span className="text-white font-bold text-sm tracking-wide">SahaSanchay Assistant</span>
            </div>
            <button onClick={() => { setOpen(false); stopListening(); window.speechSynthesis?.cancel(); }}
              className="text-white/70 hover:text-white transition p-1 rounded-full hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Multi-step indicator */}
          {pendingResource && (
            <div className="px-4 py-2 bg-indigo-50 border-b border-indigo-100 text-xs text-indigo-700 font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse inline-block" />
              Waiting for {pendingResource} amount — say a number (e.g. "30")
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center mr-2 flex-shrink-0 mt-0.5">
                    <Mic className="w-3.5 h-3.5 text-white" />
                  </div>
                )}
                <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs leading-relaxed shadow-sm ${
                  m.role === 'user' ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-white text-gray-700 border border-gray-200 rounded-bl-sm'
                }`}>{m.text}</div>
              </div>
            ))}
            {/* Live interim transcript */}
            {listening && transcript && (
              <div className="flex justify-end">
                <div className="max-w-[80%] px-3 py-2 rounded-2xl text-xs leading-relaxed bg-indigo-300/40 text-indigo-800 italic border border-indigo-200 rounded-br-sm">
                  {transcript}…
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Listening status bar */}
          {(listening || speaking) && (
            <div className={`px-4 py-2 text-center text-xs font-semibold flex items-center justify-center gap-2 ${listening ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
              {listening
                ? <><span className="w-2 h-2 rounded-full bg-red-500 animate-pulse inline-block" />Listening… speak now</>
                : <><Loader2 className="w-3 h-3 animate-spin" />Speaking response…</>}
            </div>
          )}

          {/* Quick commands */}
          <div className="px-3 py-2 border-t border-gray-100 bg-white">
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1.5">Quick Commands</p>
            <div className="flex flex-wrap gap-1.5">
              {['Water 30 litres', 'Electricity 2.5 kWh', 'Read my dashboard', 'Best family', 'Help'].map(cmd => (
                <button key={cmd} onClick={() => {
                  addMessage('user', cmd);
                  const res = parseCommand(cmd);
                  addMessage('assistant', res);
                  speak(res);
                }} className="text-[10px] px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-full border border-indigo-200 font-medium transition">
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Mic button */}
          <div className="p-3 border-t border-gray-100 bg-white flex items-center justify-center gap-3">
            <button id="voice-listen-btn" onClick={toggleListen}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-200 shadow-md ${
                listening ? 'bg-red-500 hover:bg-red-600 text-white scale-105'
                : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white'
              }`}>
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {listening ? 'Stop' : 'Speak'}
            </button>
            {speaking && (
              <button onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); }}
                className="text-xs text-gray-400 hover:text-gray-600 transition px-3 py-2 rounded-full hover:bg-gray-100">
                Stop Audio
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default VoiceAssistant;
