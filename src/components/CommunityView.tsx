import React from 'react';
import { useFetch } from '../hooks/useFetch';
import { RippleMap } from './RippleMap';
import { GhostPanel } from './GhostPanel';
import { RefreshCw, Users } from 'lucide-react';

interface LeaderboardEntry {
  id: string; code: string; name: string; area: string;
  report_count: number; points: number; streak: number; trust_score: number;
  rank: number; ripple_score: number; is_ripple_influencer: boolean;
}
interface GhostData { ghost_today: any[]; ghost_critical: any[]; total_ghosts: number; }
interface LeaderboardData { leaderboard: LeaderboardEntry[]; period: string; totals: any[]; }

// ── Change 4: Static mock data ─────────────────────────────────────────────
const MOCK_LEADERBOARD = [
  { rank: 1, medal: '🥇', name: 'Sharma Family',  area: 'Ward 4 - Kurla',      members: 4, water: 48,  elec: 3.2, trust: 9, streak: 14 },
  { rank: 2, medal: '🥈', name: 'Devi Household', area: 'Block B - Govandi',    members: 3, water: 30,  elec: 2.1, trust: 8, streak: 11 },
  { rank: 3, medal: '🥉', name: 'Rajan Family',   area: 'Sector 7 - Dharavi',   members: 5, water: 55,  elec: 4.0, trust: 8, streak: 9  },
  { rank: 4, medal: '#4', name: 'Patil House',     area: 'Ward 4 - Kurla',      members: 2, water: 22,  elec: 1.8, trust: 7, streak: 7  },
  { rank: 5, medal: '#5', name: 'Begum Family',   area: 'Block B - Govandi',    members: 6, water: 72,  elec: 5.1, trust: 6, streak: 5  },
  { rank: 6, medal: '#6', name: 'Kumar Home',      area: 'Sector 7 - Dharavi',   members: 3, water: 36,  elec: 2.9, trust: 5, streak: 3  },
];

const MOCK_NUDGES = [
  { emoji: '🌊', color: 'from-blue-50 to-cyan-50', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-700', stat: '120L', text: 'Ward 4 families saved', suffix: 'of water this week — that\'s 48 plastic bottles worth!' },
  { emoji: '⚡', color: 'from-amber-50 to-yellow-50', border: 'border-amber-200', badge: 'bg-amber-100 text-amber-700', stat: '12 kWh', text: 'Block B reduced electricity by', suffix: '— enough to charge 800 phones!' },
  { emoji: '♻️', color: 'from-emerald-50 to-teal-50', border: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-700', stat: '45 kg', text: 'Dharavi families separated', suffix: 'of waste — great recycling effort!' },
];

const MOCK_REWARDS = [
  { medal: '🥇', gradient: 'from-amber-400 via-yellow-300 to-amber-500', shadow: 'shadow-amber-200', name: 'Sharma Family', desc: 'Earned Gold! 14-day streak + Trust Score 9/10', tier: 'Gold Badge' },
  { medal: '🥈', gradient: 'from-slate-300 via-gray-200 to-slate-400', shadow: 'shadow-slate-200', name: 'Devi Household', desc: 'Earned Silver! 11-day streak + Trust Score 8/10', tier: 'Silver Badge' },
  { medal: '🥉', gradient: 'from-amber-700 via-amber-600 to-amber-800', shadow: 'shadow-amber-300', name: 'Rajan Family', desc: 'Earned Bronze! 9-day streak + Trust Score 8/10', tier: 'Bronze Badge' },
];
// ──────────────────────────────────────────────────────────────────────────────

export const CommunityView: React.FC = () => {
  const [period, setPeriod] = React.useState<'week'|'month'>('week');
  const { data: lb,    loading: lbLoad,    refetch: lbRefetch    } = useFetch<LeaderboardData>(`/api/leaderboard?period=${period}`);
  const { data: ghost, loading: ghostLoad, refetch: ghostRefetch } = useFetch<GhostData>('/api/ghost-check');

  const leaderboard = lb?.leaderboard || [];
  const ghosts      = ghost?.ghost_today || [];
  const critical    = ghost?.ghost_critical || [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
          <Users className="w-6 h-6 text-emerald-600" /> Community Overview
        </h2>
        <button onClick={() => { lbRefetch(); ghostRefetch(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Ripple Map */}
      <RippleMap influencerIds={leaderboard.filter(h => h.is_ripple_influencer).map(h => h.code)} />

      {/* Ghost Panel */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">👻 Ghost Household Detection</h3>
        {ghostLoad ? <p className="text-sm text-slate-400 animate-pulse">Checking households…</p>
          : <GhostPanel ghosts={ghosts} critical={critical} total={ghost?.total_ghosts || 0} />}
      </div>

      {/* ── CHANGE 4: Community Leaderboard (mock) ───────────────────────── */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-slate-800">🏆 Community Leaderboard</h3>
          <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-200">This Week</span>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[2rem_1fr_auto_auto_auto_auto] gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
          <span>#</span><span>Family</span><span>Water</span><span>Elec</span><span>Trust</span><span>Streak</span>
        </div>

        <div className="space-y-2">
          {MOCK_LEADERBOARD.map((f, idx) => (
            <div key={f.rank} className={`grid grid-cols-[2rem_1fr_auto_auto_auto_auto] gap-2 items-center p-3 rounded-xl border transition-all ${
              idx === 0 ? 'bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200' :
              idx === 1 ? 'bg-gradient-to-r from-slate-50 to-gray-50 border-slate-200' :
              idx === 2 ? 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200' :
              'bg-slate-50 border-slate-100'
            }`}>
              <span className="text-lg leading-none">{f.medal}</span>
              <div>
                <p className="text-sm font-bold text-slate-800 leading-tight">{f.name}</p>
                <p className="text-[10px] text-slate-400">{f.area} · {f.members} members</p>
              </div>
              <span className="text-xs font-bold text-blue-600 whitespace-nowrap">{f.water}L</span>
              <span className="text-xs font-bold text-amber-600 whitespace-nowrap">{f.elec} kWh</span>
              <span className="text-xs font-bold text-emerald-600 whitespace-nowrap">⭐{f.trust}/10</span>
              <span className="text-xs font-bold text-orange-500 whitespace-nowrap">{f.streak}d</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── CHANGE 4: Community Nudges (mock) ────────────────────────────── */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-5">💬 Community Nudges</h3>
        <div className="space-y-3">
          {MOCK_NUDGES.map((n, i) => (
            <div key={i} className={`flex items-center gap-4 p-4 rounded-2xl border bg-gradient-to-r ${n.color} ${n.border}`}>
              <span className="text-3xl flex-shrink-0">{n.emoji}</span>
              <p className="text-sm text-slate-700 leading-relaxed">
                {n.text}{' '}
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-black ${n.badge} mx-1`}>{n.stat}</span>
                {n.suffix}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── CHANGE 4: Reward Badges (mock) ───────────────────────────────── */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-5">🎖️ Community Rewards</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {MOCK_REWARDS.map((r, i) => (
            <div key={i} className={`rounded-2xl overflow-hidden shadow-md ${r.shadow}`}>
              <div className={`bg-gradient-to-br ${r.gradient} p-5 flex flex-col items-center text-center`}>
                <span className="text-5xl mb-2 drop-shadow">{r.medal}</span>
                <span className="text-xs font-black uppercase tracking-widest text-white/90 bg-black/20 px-3 py-1 rounded-full mb-3">{r.tier}</span>
                <h4 className="text-base font-black text-white drop-shadow leading-tight">{r.name}</h4>
              </div>
              <div className="bg-white px-4 py-3">
                <p className="text-xs text-slate-600 leading-relaxed text-center">{r.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live API Leaderboard (kept for reference) */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-700">📡 Live API Leaderboard</h3>
          <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
            {(['week','month'] as const).map(p => (
              <button key={p} onClick={() => { setPeriod(p); lbRefetch(); }}
                className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${period === p ? 'bg-white shadow text-emerald-700' : 'text-slate-500'}`}>
                {p === 'week' ? '7 Days' : '30 Days'}
              </button>
            ))}
          </div>
        </div>

        {lbLoad ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) =>
            <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse"/>)}</div>
        ) : (
          <div className="space-y-2">
            {leaderboard.slice(0, 10).map((h, idx) => {
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx+1}`;
              const pct = Math.min(100, Math.round((h.points / (leaderboard[0]?.points || 1)) * 100));
              return (
                <div key={h.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${idx < 3 ? 'border-amber-200 bg-amber-50/50' : 'border-slate-100 bg-slate-50'}`}>
                  <span className="text-xl w-8 text-center">{medal}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{h.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div className="flex-1 h-1 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500 transition-all duration-700" style={{ width: `${pct}%` }}/>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3 text-right flex-shrink-0">
                    <div><p className="text-sm font-black text-orange-500">{h.streak}</p><p className="text-[9px] text-slate-400">days</p></div>
                    <div><p className="text-sm font-black text-emerald-600">{h.points}</p><p className="text-[9px] text-slate-400">pts</p></div>
                    {h.is_ripple_influencer && <span className="self-center text-lg" title="Ripple Influencer">🌊</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
