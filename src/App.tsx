import React, { useEffect, useRef, useState } from 'react';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { LanguageSelector } from './components/LanguageSelector';
import { IvrSimulator } from './components/IvrSimulator';
import { ResidentDashboard } from './components/ResidentDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLogin } from './components/AdminLogin';
import { CommunityKiosk } from './components/CommunityKiosk';
import { CommunityView } from './components/CommunityView';
import { NudgesView } from './components/NudgesView';
import { RewardsView } from './components/RewardsView';
import { VoiceAssistant } from './components/VoiceAssistant';
import { translations } from './data/translations';
import {
  Phone, Users, Landmark, Droplet, Zap, Trash2,
  AlertCircle, Lightbulb, Star, Globe, Trophy, HeartPulse,
} from 'lucide-react';

type View = 'resident' | 'admin' | 'kiosk' | 'community' | 'nudges' | 'rewards';

// ── Nudge Ticker ──────────────────────────────────────────────────────────────
const NudgeTicker: React.FC = () => {
  const { nudges } = useAppState();
  const typeStyle: Record<string, string> = {
    alert:  'text-red-700 bg-red-50',
    tip:    'text-amber-700 bg-amber-50',
    praise: 'text-emerald-700 bg-emerald-50',
  };
  const TypeIcon: Record<string, React.ReactNode> = {
    alert:  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />,
    tip:    <Lightbulb   className="w-3.5 h-3.5 flex-shrink-0" />,
    praise: <Star        className="w-3.5 h-3.5 flex-shrink-0 fill-current" />,
  };
  if (!nudges.length) return null;
  const items = [...nudges, ...nudges];
  return (
    <div className="bg-white border-b border-gray-100 shadow-sm overflow-hidden h-8 flex items-center">
      <span className="bg-emerald-800 text-white text-[10px] font-black uppercase tracking-widest px-3 h-full flex items-center flex-shrink-0 shadow-md">LIVE</span>
      <div className="flex-1 overflow-hidden">
        <div className="flex items-center gap-8 whitespace-nowrap" style={{ animation: 'ticker-scroll 38s linear infinite' }}>
          {items.map((n, i) => (
            <span key={`${n.id}-${i}`} className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full ${typeStyle[n.type] || 'text-gray-600'}`}>
              {TypeIcon[n.type]}
              <span className="font-bold">{n.area}:</span>{n.message}
            </span>
          ))}
        </div>
      </div>
      <style>{`@keyframes ticker-scroll{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}`}</style>
    </div>
  );
};

// ── Main App ──────────────────────────────────────────────────────────────────
const AppContent: React.FC = () => {
  const { language, currentView, setCurrentView, families, selectedFamilyId, setSelectedFamilyId, adminToken } = useAppState();
  const view = currentView as View;
  const t = translations[language];
  const [viewMode, setViewMode] = useState<'website' | 'phone'>('website');

  const NAV: { id: View; icon: React.ElementType; label: string }[] = [
    { id: 'resident',  icon: Phone,      label: 'Resident'  },
    { id: 'community', icon: Globe,      label: 'Community' },
    { id: 'nudges',    icon: Lightbulb,  label: 'Nudges'    },
    { id: 'rewards',   icon: Trophy,     label: 'Rewards'   },
    { id: 'admin',     icon: Users,      label: 'Organizer' },
    { id: 'kiosk',     icon: Landmark,   label: 'Board'     },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 font-sans antialiased">
      {/* VIEW MODE TOGGLE */}
      <div className="bg-slate-100 border-b border-slate-200 py-1.5 flex justify-center gap-2">
        <button
          onClick={() => setViewMode('website')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all duration-200 ${
            viewMode === 'website'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'text-slate-500 hover:bg-slate-200'
          }`}
        >
          🖥️ Website View
        </button>
        <button
          onClick={() => setViewMode('phone')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all duration-200 ${
            viewMode === 'phone'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'text-slate-500 hover:bg-slate-200'
          }`}
        >
          📱 Phone View
        </button>
      </div>
      {/* HEADER */}
      <header className="bg-emerald-900 text-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setCurrentView('resident')}>
            <div className="bg-white p-1.5 rounded-xl shadow-inner flex items-center justify-center">
              <div className="flex gap-0.5">
                <Droplet className="w-5 h-5 text-blue-500 fill-blue-500/20" />
                <Zap      className="w-5 h-5 text-amber-500 fill-amber-500/20" />
                <Trash2   className="w-5 h-5 text-stone-500" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight leading-none bg-gradient-to-r from-emerald-200 to-white bg-clip-text text-transparent">
                {t.appName}
              </h1>
              <p className="text-[10px] font-bold tracking-wider text-emerald-200 uppercase mt-0.5 opacity-80">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-center">
            <div className="bg-emerald-950 p-1 rounded-xl border border-emerald-800/50 flex gap-0.5 shadow-inner flex-wrap justify-center">
              {NAV.map(({ id, icon: Icon, label }) => (
                <button key={id} onClick={() => setCurrentView(id)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                    view === id ? 'bg-emerald-600 text-white shadow-md' : 'text-emerald-300 hover:bg-emerald-900/50 hover:text-white'
                  }`}>
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
            <LanguageSelector />
          </div>
        </div>
      </header>

      {/* NUDGE TICKER */}
      <NudgeTicker />

      {/* FAMILY SELECTOR (resident / admin only) */}
      {(view === 'resident' || view === 'admin') && (
        <div className="bg-white border-b border-gray-200 py-2 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 text-gray-500 font-medium">
              <span className="animate-ping w-1.5 h-1.5 rounded-full bg-emerald-500"/>
              {view === 'resident' ? 'Simulating a basic-phone resident logging data' : 'Simulating a community organiser inspecting data'}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="familySelector" className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">
                {view === 'resident' ? 'Acting As:' : 'Focus Family:'}
              </label>
              <select id="familySelector" value={selectedFamilyId} onChange={e => setSelectedFamilyId(e.target.value)}
                className="rounded-lg border-gray-300 text-xs py-1.5 pl-2 pr-8 font-bold text-slate-700 bg-gray-50 border focus:outline-none focus:ring-2 focus:ring-emerald-500">
                {families.map(f => <option key={f.id} value={f.id}>{f.headOfFamily} ({f.area.split(' (')[0]})</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* MAIN — website or phone frame */}
      {viewMode === 'phone' ? (
        /* ── Phone Frame ─────────────────────────────────── */
        <div className="flex-1 flex items-start justify-center py-8 bg-slate-200 overflow-x-hidden">
          <div style={{
            width: 375,
            minHeight: 700,
            background: '#1a1a1a',
            borderRadius: 40,
            boxShadow: '0 32px 80px rgba(0,0,0,0.5), inset 0 0 0 2px #333',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            position: 'relative',
          }}>
            {/* Notch */}
            <div style={{ height: 28, background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <div style={{ width: 120, height: 20, background: '#111', borderRadius: '0 0 16px 16px' }} />
            </div>
            {/* Screen */}
            <div style={{ flex: 1, overflowY: 'auto', background: '#f8fafc', WebkitOverflowScrolling: 'touch' }}>
              <main className="px-3 py-4">
                {view === 'resident' && (
                  <div className="space-y-4">
                    <IvrSimulator />
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-emerald-800 text-xs shadow-sm">
                      <p className="font-bold mb-1">💡 How it works:</p>
                      <p className="leading-relaxed">Dial a toll-free IVR number — no smartphone needed. Builds Trust Score and unlocks community rewards.</p>
                    </div>
                    <ResidentDashboard />
                  </div>
                )}
                {view === 'community' && <CommunityView />}
                {view === 'nudges'    && <NudgesView />}
                {view === 'rewards'   && <RewardsView />}
                {view === 'admin'     && (adminToken ? <AdminDashboard /> : <AdminLogin />)}
                {view === 'kiosk'     && <CommunityKiosk />}
              </main>
            </div>
            {/* Home bar */}
            <div style={{ height: 28, background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <div style={{ width: 100, height: 4, background: '#444', borderRadius: 4 }} />
            </div>
          </div>
        </div>
      ) : (
        /* ── Website View ────────────────────────────────── */
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {view === 'resident' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              <div className="lg:col-span-1 lg:sticky lg:top-24">
                <IvrSimulator />
                <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-emerald-800 text-xs shadow-sm">
                  <p className="font-bold mb-1">💡 How it works for informal settlements:</p>
                  <p className="leading-relaxed">
                    Residents use a <strong>basic talk-and-text phone</strong> (no smartphone, no data) to call a toll-free number.
                    An automated <strong>IVR voice menu</strong> guides them. Data triggers streaks, builds <strong>Trust Score</strong>, and unlocks community rewards.
                  </p>
                </div>
              </div>
              <div className="lg:col-span-2"><ResidentDashboard /></div>
            </div>
          )}
          {view === 'community' && <CommunityView />}
          {view === 'nudges'    && <NudgesView />}
          {view === 'rewards'   && <RewardsView />}
          {view === 'admin'     && (adminToken ? <AdminDashboard /> : <AdminLogin />)}
          {view === 'kiosk'     && <CommunityKiosk />}
        </main>
      )}

      <footer className="bg-white border-t border-gray-200 py-4 text-center text-xs text-gray-400 font-medium">
        SahaSanchay (सहसंचय) — Developed for <strong>Theme 01: Tech for Sustainable Impact</strong>.
        Built for low-literacy, offline-first informal settlements. Backend: Express + SQLite.
      </footer>

      <VoiceAssistant />
    </div>
  );
};

export default function App() {
  return (
    <AppStateProvider>
      <AppContent />
    </AppStateProvider>
  );
}
