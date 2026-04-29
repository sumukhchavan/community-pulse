import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useFetch } from '../hooks/useFetch';
import { Trophy, Star, Zap, Droplet, Trash2 } from 'lucide-react';

interface Reward { id: string; code: string; name: string; area: string; points: number; streak: number; trust_score: number; }
interface RewardData { rewards: Reward[]; total_points: number; milestones: { threshold: number; label: string; achieved: boolean }[]; next_milestone: { threshold: number; label: string }; }

const BADGES = [
  { id: 'water',  name: 'Aqua Guardian',  icon: Droplet, color: 'text-blue-600 bg-blue-50 border-blue-200',    threshold: 50,  desc: 'Log water 50+ days'     },
  { id: 'energy', name: 'Energy Saver',   icon: Zap,     color: 'text-amber-600 bg-amber-50 border-amber-200',  threshold: 30,  desc: 'Log electricity 30 days' },
  { id: 'waste',  name: 'Waste Warrior',  icon: Trash2,  color: 'text-stone-600 bg-stone-50 border-stone-200',  threshold: 20,  desc: 'Log waste 20+ times'     },
  { id: 'streak', name: 'Streak Legend',  icon: Star,    color: 'text-violet-600 bg-violet-50 border-violet-200', threshold: 14, desc: '14-day reporting streak' },
];

export const RewardsView: React.FC = () => {
  const { data, loading } = useFetch<RewardData>('/api/rewards');
  const fired = useRef(false);

  useEffect(() => {
    if (data && !fired.current && data.total_points >= 1000) {
      fired.current = true;
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.5 }, colors: ['#059669','#d97706','#3b82f6'] });
    }
  }, [data]);

  const rewards   = data?.rewards || [];
  const total     = data?.total_points || 0;
  const milestones = data?.milestones || [];
  const next      = data?.next_milestone;
  const pct       = next ? Math.min(100, Math.round((total / next.threshold) * 100)) : 100;

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
        <Trophy className="w-6 h-6 text-amber-500" /> Community Rewards
      </h2>

      {/* Community progress */}
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-200 shadow-sm">
        <p className="text-xs font-black uppercase tracking-widest text-amber-600 mb-1">Community Points Pool</p>
        <div className="flex items-end gap-3">
          <span className="text-5xl font-black text-amber-700">{total.toLocaleString()}</span>
          <span className="text-lg text-amber-500 mb-1">/ {next?.threshold.toLocaleString() || '∞'} pts</span>
        </div>
        <div className="mt-3 h-3 bg-amber-200 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-1000" style={{ width: `${pct}%` }}/>
        </div>
        {next && <p className="text-xs text-amber-600 mt-1.5 font-medium">Next: {next.label} ({next.threshold - total} pts to go)</p>}
      </div>

      {/* Milestones */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {milestones.map(m => (
          <div key={m.threshold} className={`p-4 rounded-2xl border text-center transition-all ${m.achieved ? 'bg-emerald-50 border-emerald-200 shadow-md' : 'bg-slate-50 border-slate-200 opacity-50'}`}>
            <p className="text-2xl mb-1">{m.achieved ? '✅' : '🔒'}</p>
            <p className="text-xs font-bold text-slate-700">{m.label}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{m.threshold.toLocaleString()} pts</p>
          </div>
        ))}
      </div>

      {/* Badges */}
      <div>
        <h3 className="text-lg font-bold text-slate-700 mb-3">🏅 Achievement Badges</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {BADGES.map(b => {
            const Icon = b.icon;
            const topFamily = rewards[0];
            const earned = topFamily && (b.id === 'streak' ? topFamily.streak >= b.threshold : topFamily.points >= b.threshold * 2);
            return (
              <div key={b.id} className={`flex flex-col items-center gap-2 p-4 rounded-2xl border ${b.color} ${earned ? 'shadow-md' : 'opacity-50 grayscale'}`}>
                <Icon className="w-8 h-8"/>
                <p className="text-xs font-black text-center">{b.name}</p>
                <p className="text-[10px] text-center opacity-70">{b.desc}</p>
                {earned && <span className="text-[10px] font-black text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">EARNED ✓</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Top households */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-700 mb-4">🏆 Points Leaderboard</h3>
        {loading ? <div className="space-y-2">{[...Array(5)].map((_,i) => <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse"/>)}</div> : (
          <div className="space-y-2">
            {rewards.slice(0, 8).map((r, idx) => {
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx+1}`;
              return (
                <div key={r.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                  <span className="text-lg w-8 text-center">{medal}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{r.name}</p>
                    <p className="text-[10px] text-slate-400">{r.area.split(' (')[0]}</p>
                  </div>
                  <div className="flex gap-3 text-right">
                    <div><p className="text-sm font-black text-orange-500">{r.streak}🔥</p><p className="text-[9px] text-slate-400">streak</p></div>
                    <div><p className="text-sm font-black text-emerald-600">{r.points}</p><p className="text-[9px] text-slate-400">pts</p></div>
                    <div><p className="text-sm font-black text-blue-600">{r.trust_score}%</p><p className="text-[9px] text-slate-400">trust</p></div>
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
