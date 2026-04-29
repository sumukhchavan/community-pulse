import React, { useEffect, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { translations } from '../data/translations';
import { Droplet, Zap, Trash2, Award, Megaphone, Trophy, Landmark } from 'lucide-react';

export const CommunityKiosk: React.FC = () => {
  const { language, families, nudges, getAreaSavings } = useAppState();
  const t = translations[language];

  const [tickerIndex, setTickerIndex] = useState(0);

  // Rotate through nudges every 8 seconds for the kiosk display
  useEffect(() => {
    if (nudges.length === 0) return;
    const interval = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % nudges.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [nudges.length]);

  // Calculate totals
  let totalWaterSaved = 0;
  let totalElecSaved = 0;
  let totalWasteSaved = 0;

  const areaSavings = getAreaSavings();
  Object.values(areaSavings).forEach(area => {
    totalWaterSaved += area.water;
    totalElecSaved += area.electricity;
    totalWasteSaved += area.waste;
  });

  // Calculate area leaderboard
  const areaLeaderboard = Object.keys(areaSavings).map(areaName => ({
    name: areaName,
    water: areaSavings[areaName].water,
    electricity: areaSavings[areaName].electricity,
    waste: areaSavings[areaName].waste,
    score: areaSavings[areaName].water + areaSavings[areaName].electricity + (areaSavings[areaName].waste * 5) // Weighted score
  })).sort((a, b) => b.score - a.score);

  // Calculate family leaderboard (consistency + trust)
  const familyLeaderboard = [...families]
    .filter(f => f.streak > 0 && f.trustScore >= 80)
    .sort((a, b) => {
      if (b.streak !== a.streak) return b.streak - a.streak;
      return b.trustScore - a.trustScore;
    })
    .slice(0, 5);

  const activeNudge = nudges[tickerIndex];

  return (
    <div className="bg-slate-900 text-white min-h-[85vh] rounded-3xl p-6 shadow-2xl border-4 border-slate-800 flex flex-col gap-6 font-sans">
      
      {/* KIOSK HEADER */}
      <div className="text-center border-b border-slate-800 pb-4 flex items-center justify-center gap-3">
        <Landmark className="w-8 h-8 text-emerald-400 animate-pulse" />
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
            {t.kioskTitle}
          </h2>
          <p className="text-xs text-slate-400 font-bold tracking-widest uppercase mt-0.5">
            {t.kioskSubtitle}
          </p>
        </div>
      </div>

      {/* LIVE BROADCAST SCROLLER / MARQUEE */}
      {activeNudge && (
        <div className={`p-4 rounded-2xl flex items-center gap-4 transition-all duration-500 border border-opacity-30 shadow-lg ${
          activeNudge.type === 'alert' ? 'bg-red-950 border-red-500 text-red-200' : 
          activeNudge.type === 'tip' ? 'bg-amber-950 border-amber-500 text-amber-200' : 
          'bg-emerald-950 border-emerald-500 text-emerald-200'
        }`}>
          <div className={`p-3 rounded-xl flex-shrink-0 animate-bounce ${
            activeNudge.type === 'alert' ? 'bg-red-900 text-red-200' : 
            activeNudge.type === 'tip' ? 'bg-amber-900 text-amber-200' : 
            'bg-emerald-900 text-emerald-200'
          }`}>
            <Megaphone className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-black/30 tracking-wider">
              {activeNudge.area} • {activeNudge.type}
            </span>
            <p className="text-base font-bold leading-tight mt-1 animate-fade-in">
              “{activeNudge.message}”
            </p>
          </div>
        </div>
      )}

      {/* TOTALS DISPLAY - BIG VISUAL METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* WATER */}
        <div className="bg-gradient-to-br from-blue-900 to-indigo-950 rounded-2xl p-6 text-center border border-blue-800 shadow-lg relative overflow-hidden flex flex-col items-center justify-center">
          <Droplet className="w-14 h-14 text-blue-400 fill-blue-500/10 mb-2 animate-pulse" />
          <h3 className="text-xs font-bold tracking-widest text-blue-400 uppercase">{t.totalCommunitySavings} ({t.water})</h3>
          <span className="text-5xl font-black text-white mt-1 font-mono">{totalWaterSaved}</span>
          <span className="text-sm font-bold text-blue-300 mt-1">{t.waterUnit} {t.saved}</span>
          {/* Visual decoration */}
          <div className="absolute -right-10 -bottom-10 opacity-5">
            <Droplet className="w-36 h-36 text-white fill-current" />
          </div>
        </div>

        {/* ELECTRICITY */}
        <div className="bg-gradient-to-br from-amber-900 to-amber-950 rounded-2xl p-6 text-center border border-amber-800 shadow-lg relative overflow-hidden flex flex-col items-center justify-center">
          <Zap className="w-14 h-14 text-amber-400 fill-amber-500/10 mb-2 animate-pulse" />
          <h3 className="text-xs font-bold tracking-widest text-amber-400 uppercase">{t.totalCommunitySavings} ({t.electricity})</h3>
          <span className="text-5xl font-black text-white mt-1 font-mono">{totalElecSaved}</span>
          <span className="text-sm font-bold text-amber-300 mt-1">{t.elecUnit} {t.saved}</span>
          <div className="absolute -right-10 -bottom-10 opacity-5">
            <Zap className="w-36 h-36 text-white fill-current" />
          </div>
        </div>

        {/* WASTE */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-950 rounded-2xl p-6 text-center border border-slate-700 shadow-lg relative overflow-hidden flex flex-col items-center justify-center">
          <Trash2 className="w-14 h-14 text-slate-400 mb-2 animate-pulse" />
          <h3 className="text-xs font-bold tracking-widest text-slate-400 uppercase">{t.totalCommunitySavings} ({t.waste})</h3>
          <span className="text-5xl font-black text-white mt-1 font-mono">{totalWasteSaved}</span>
          <span className="text-sm font-bold text-slate-300 mt-1">{t.wasteUnit} {t.saved}</span>
          <div className="absolute -right-10 -bottom-10 opacity-5">
            <Trash2 className="w-36 h-36 text-white" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        
        {/* LEADERBOARD BY AREA (Shared Accountability) */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-800">
          <h3 className="text-xl font-bold text-emerald-400 mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            {t.leaderboardArea}
          </h3>
          <p className="text-xs text-slate-400 mb-4">{t.familySavingsDiff} (Healthy area-wise competition)</p>
          
          <div className="space-y-4">
            {areaLeaderboard.map((area, index) => {
              // Calculate percent of maximum to make a relative bar chart
              const maxScore = areaLeaderboard[0].score || 1;
              const percent = (area.score / maxScore) * 100;
              
              return (
                <div key={area.name} className="flex items-center gap-3">
                  {/* Position Badge */}
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-sm ${
                    index === 0 ? 'bg-amber-500 text-slate-900' :
                    index === 1 ? 'bg-slate-300 text-slate-900' :
                    index === 2 ? 'bg-amber-700 text-white' : 'bg-slate-700 text-slate-300'
                  }`}>
                    {index + 1}
                  </div>
                  
                  {/* Area details & bar */}
                  <div className="flex-1">
                    <div className="flex justify-between items-baseline mb-1">
                      <h4 className="text-sm font-bold text-slate-200">{area.name.split(' (')[0]}</h4>
                      <span className="text-xs font-bold text-emerald-400 font-mono">
                        {area.water}💧 | {area.electricity}⚡
                      </span>
                    </div>
                    
                    <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${
                          index === 0 ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 
                          index === 1 ? 'bg-gradient-to-r from-blue-400 to-indigo-500' :
                          'bg-slate-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* FAMILY CONSISTENCY CHAMPIONS — Enhanced Leaderboard */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700">
          <h3 className="text-xl font-bold text-amber-400 mb-1 flex items-center gap-2">
            <Award className="w-5 h-5 animate-pulse" />
            {t.leaderboardFamily}
          </h3>
          <p className="text-xs text-slate-400 mb-4">Ranked by streak × trust score. Updated live.</p>

          <div className="space-y-3">
            {[...families]
              .sort((a, b) => (b.streak * 2 + b.trustScore) - (a.streak * 2 + a.trustScore))
              .slice(0, 6)
              .map((f, index) => {
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
                const score = f.streak * 2 + f.trustScore;
                const maxScore = families.reduce((m, fam) => Math.max(m, fam.streak * 2 + fam.trustScore), 1);
                const pct = Math.round((score / maxScore) * 100);
                const barColor = index === 0
                  ? 'from-amber-400 to-yellow-500'
                  : index === 1 ? 'from-slate-300 to-slate-400'
                  : index === 2 ? 'from-amber-700 to-amber-600'
                  : 'from-emerald-600 to-teal-600';

                return (
                  <div key={f.id} className={`rounded-xl p-3 border transition-all ${
                    index < 3 ? 'border-slate-600 bg-slate-700/60' : 'border-slate-700/50 bg-slate-800/30'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl leading-none">{medal}</span>
                        <div>
                          <p className="text-sm font-bold text-slate-100 leading-tight">{f.headOfFamily}</p>
                          <p className="text-[10px] text-slate-400">{f.area.split(' (')[0]}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <span className="text-base font-black text-orange-400 font-mono">{f.streak}</span>
                          <p className="text-[9px] text-slate-500 uppercase">days</p>
                        </div>
                        <div>
                          <span className="text-base font-black text-emerald-400 font-mono">{f.trustScore}%</span>
                          <p className="text-[9px] text-slate-500 uppercase">trust</p>
                        </div>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-1000`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-0.5">
                      <span className="text-[9px] text-slate-500">Score: {score}</span>
                      <span className="text-[9px] text-slate-500">{pct}% of top</span>
                    </div>
                  </div>
                );
              })}
          </div>

          {families.filter(f => f.streak > 0).length === 0 && (
            <p className="text-center text-slate-500 text-xs font-medium py-6">
              No active streaks yet! Report via IVR or SMS to top the board!
            </p>
          )}
        </div>

      </div>

      {/* KIOSK FOOTER SCROLLING */}
      <div className="mt-auto border-t border-slate-800 pt-3 text-center text-[10px] text-slate-500 font-mono flex justify-between items-center">
        <span>SahaSanchay Public Terminal V1.0</span>
        <span className="flex items-center gap-1 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
          Live Sync Active (SMS Gateway)
        </span>
      </div>

    </div>
  );
};
export default CommunityKiosk;
