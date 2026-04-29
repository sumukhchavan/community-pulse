import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { translations } from '../data/translations';
import { BENCHMARKS } from '../data/mockData';
import { Award, Calendar, CheckCircle, HelpCircle, Droplet, Zap, Trash2, ShieldCheck } from 'lucide-react';
import VoiceFeedback from './VoiceFeedback';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';

export const ResidentDashboard: React.FC = () => {
  const { language, getCurrentFamily, getFamilySavings } = useAppState();
  const t = translations[language];
  const family = getCurrentFamily();

  if (!family) {
    return <div className="p-4 bg-red-50 text-red-700 rounded-lg">{t.selectFamily}</div>;
  }

  const savings = getFamilySavings(family.id);

  // Build 7-day sparkline data from family history
  const sparklineData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const log = family.history.find(l => l.date === dateStr);
    return {
      day: d.toLocaleDateString('en', { weekday: 'short' }),
      water: log ? log.usage.water : BENCHMARKS.water,
      electricity: log ? log.usage.electricity : BENCHMARKS.electricity,
      waste: log ? log.usage.waste : BENCHMARKS.waste,
    };
  });

  // Calculate trust score color
  const getTrustColor = (score: number) => {
    if (score >= 90) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (score >= 70) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getTrustBarColor = (score: number) => {
    if (score >= 90) return 'bg-emerald-500';
    if (score >= 70) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const getRewardIcon = (key: string) => {
    switch (key) {
      case 'reward1': return <Award className="w-8 h-8 text-amber-500" />;
      case 'reward2': return <ShieldCheck className="w-8 h-8 text-blue-500" />;
      case 'reward3': return <Calendar className="w-8 h-8 text-purple-500" />;
      case 'reward4': return <CheckCircle className="w-8 h-8 text-rose-500" />;
      default: return <Award className="w-8 h-8 text-emerald-500" />;
    }
  };

  const dashboardAudioMsg = `${t.welcome} ${family.headOfFamily}. ${t.streak} ${family.streak} ${t.waterUnit}. ${t.trustScore} ${family.trustScore}%. ${t.saved} ${savings.water} ${t.waterUnit}, ${savings.electricity} ${t.elecUnit}.`;

  return (
    <div className="space-y-6">
      {/* Header Profile */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl p-6 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="bg-emerald-800 text-emerald-100 text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">{t.familyProfile}</span>
          <h2 className="text-3xl font-extrabold mt-1 tracking-tight">{family.name}</h2>
          <p className="text-emerald-100 font-medium text-sm mt-1 flex items-center">
            <span className="opacity-80">{t.area}:</span> 
            <span className="ml-1 font-bold underline decoration-wavy decoration-emerald-300">{family.area}</span>
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white/10 p-2 rounded-xl backdrop-blur-sm">
          <p className="text-xs font-medium text-emerald-100 max-w-[120px] leading-tight">
            {language === 'en' ? 'Listen to your dashboard' : 'अपना डैशबोर्ड सुनें'}
          </p>
          <VoiceFeedback text={dashboardAudioMsg} />
        </div>
      </div>

      {/* Main Scoring Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Streak / Consistency */}
        <div className="bg-white rounded-2xl p-6 border border-gray-150 shadow-md flex items-center gap-4 hover:shadow-lg transition relative overflow-hidden">
          <div className="bg-orange-100 p-4 rounded-2xl text-orange-600">
            <Calendar className="w-10 h-10 animate-pulse" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">{t.consistencyScore}</h3>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-gray-800">{family.streak}</span>
              <span className="text-gray-500 font-medium text-sm">{t.streak}</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">{t.consistencyDescription}</p>
          </div>
          {family.streak > 0 && (
            <div className="absolute -right-6 -bottom-6 opacity-10 rotate-12">
              <Calendar className="w-24 h-24 text-orange-500" />
            </div>
          )}
        </div>

        {/* Trust Score */}
        <div className={`bg-white rounded-2xl p-6 border shadow-md flex flex-col hover:shadow-lg transition ${getTrustColor(family.trustScore)}`}>
          <div className="flex items-center gap-4 mb-3">
            <div className={`p-4 rounded-2xl ${family.trustScore >= 90 ? 'bg-emerald-100' : family.trustScore >= 70 ? 'bg-amber-100' : 'bg-red-100'}`}>
              <ShieldCheck className="w-10 h-10" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold opacity-80 uppercase tracking-wider">{t.trustScore}</h3>
              <span className="text-4xl font-extrabold">{family.trustScore}%</span>
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden border border-gray-300">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${getTrustBarColor(family.trustScore)}`}
              style={{ width: `${family.trustScore}%` }}
            ></div>
          </div>
          <p className="text-xs font-medium opacity-80 mt-2">{t.trustDescription}</p>
        </div>
      </div>

      {/* Rewards System */}
      <div className="bg-white rounded-2xl p-6 border border-gray-150 shadow-md">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-6 h-6 text-amber-500" />
          <h3 className="text-lg font-bold text-gray-800">{t.activeRewards}</h3>
        </div>

        {family.rewards.length === 0 ? (
          <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-6 text-center">
            <HelpCircle className="w-8 h-8 text-gray-300 mx-auto mb-1" />
            <p className="text-sm font-bold text-gray-500">{t.rewardMilestone} 7 {t.rewardDays}</p>
            <p className="text-xs text-gray-400 mt-1">Consistency and honest reports earn tokens!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {family.rewards.map((rewardKey) => (
              <div 
                key={rewardKey} 
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl shadow-sm hover:scale-101 transition cursor-pointer"
                onClick={() => {
                  const msg = `${t[rewardKey]}. Claim this at the community center.`;
                  // Quick speech feedback
                  if ('speechSynthesis' in window) {
                    const u = new SpeechSynthesisUtterance(msg);
                    u.lang = language === 'en' ? 'en-IN' : language === 'hi' ? 'hi-IN' : 'mr-IN';
                    window.speechSynthesis.speak(u);
                  } else {
                    alert(msg);
                  }
                }}
              >
                <div className="bg-white p-2 rounded-xl border border-amber-100 shadow-sm">
                  {getRewardIcon(rewardKey)}
                </div>
                <div>
                  <h4 className="font-bold text-amber-900 text-sm">{t[rewardKey]}</h4>
                  <span className="text-[10px] px-1.5 py-0.5 bg-amber-200 text-amber-800 rounded font-bold uppercase">{t.verified}</span>
                </div>
              </div>
            ))}
            
            {/* Show next milestone nudge */}
            {family.rewards.length < 4 && (
              <div className="border border-dashed border-gray-300 bg-gray-50/50 rounded-xl p-4 flex items-center justify-center text-center">
                <p className="text-xs text-gray-400 font-medium">
                  {t.rewardMilestone} {family.rewards.length === 1 ? '14' : family.rewards.length === 2 ? '21' : '30'} {t.rewardDays}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Audits / Honesty Indicator */}
        {family.audits && family.audits.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-3">
            <div className="bg-emerald-100 text-emerald-700 p-2 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">{t.honestyBadge}</p>
              <p className="text-xs text-gray-500">{t.honestyDesc} ({t.verified} {family.audits.length}x)</p>
            </div>
          </div>
        )}
      </div>

      {/* Visual Resource Savings */}
      <div className="bg-white rounded-2xl p-6 border border-gray-150 shadow-md">
        <h3 className="text-lg font-bold text-gray-800 mb-4">{t.history}</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {/* Water Saved */}
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-blue-600 uppercase">{t.water}</p>
                <h4 className="text-2xl font-black text-blue-800 mt-1">{savings.water} <span className="text-xs font-bold">{t.waterUnit}</span></h4>
                <p className="text-[10px] text-blue-500 mt-0.5">{t.saved} ({t.resourceWaterDesc})</p>
              </div>
              <Droplet className="w-8 h-8 text-blue-400 fill-blue-400/20" />
            </div>
            <div className="mt-3 h-12">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparklineData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ fontSize: '10px', padding: '2px 6px', borderRadius: '6px' }}
                    formatter={(v: number) => [`${v} ${t.waterUnit}`, t.water]} />
                  <Area type="monotone" dataKey="water" stroke="#3B82F6" strokeWidth={2}
                    fill="url(#waterGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[9px] text-blue-400 font-medium mt-1 text-right">7-day trend ↑ lower = better</p>
          </div>

          {/* Electricity Saved */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase">{t.electricity}</p>
                <h4 className="text-2xl font-black text-amber-800 mt-1">{savings.electricity} <span className="text-xs font-bold">{t.elecUnit}</span></h4>
                <p className="text-[10px] text-amber-500 mt-0.5">{t.saved} ({t.resourceElecDesc})</p>
              </div>
              <Zap className="w-8 h-8 text-amber-400 fill-amber-400/20" />
            </div>
            <div className="mt-3 h-12">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparklineData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="elecGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ fontSize: '10px', padding: '2px 6px', borderRadius: '6px' }}
                    formatter={(v: number) => [`${v} ${t.elecUnit}`, t.electricity]} />
                  <Area type="monotone" dataKey="electricity" stroke="#F59E0B" strokeWidth={2}
                    fill="url(#elecGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[9px] text-amber-400 font-medium mt-1 text-right">7-day trend ↑ lower = better</p>
          </div>

          {/* Waste Reduced */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-stone-600 uppercase">{t.waste}</p>
                <h4 className="text-2xl font-black text-stone-800 mt-1">{savings.waste} <span className="text-xs font-bold">{t.wasteUnit}</span></h4>
                <p className="text-[10px] text-stone-500 mt-0.5">{t.saved} ({t.resourceWasteDesc})</p>
              </div>
              <Trash2 className="w-8 h-8 text-stone-400" />
            </div>
            <div className="mt-3 h-12">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparklineData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wasteGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#78716C" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#78716C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ fontSize: '10px', padding: '2px 6px', borderRadius: '6px' }}
                    formatter={(v: number) => [`${v} ${t.wasteUnit}`, t.waste]} />
                  <Area type="monotone" dataKey="waste" stroke="#78716C" strokeWidth={2}
                    fill="url(#wasteGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[9px] text-stone-400 font-medium mt-1 text-right">7-day trend ↑ lower = better</p>
          </div>
        </div>

        {/* Recent Reporting Logs in Visual Form */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-gray-100">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-150">
                <th className="p-3">{language === 'en' ? 'Date' : 'तारीख'}</th>
                <th className="p-3">{t.water}</th>
                <th className="p-3">{t.electricity}</th>
                <th className="p-3">{t.waste}</th>
                <th className="p-3">{language === 'en' ? 'Mode' : 'माध्यम'}</th>
              </tr>
            </thead>
            <tbody>
              {family.history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-gray-400 font-medium">{t.noHistory}</td>
                </tr>
              ) : (
                family.history.slice(0, 5).map((log) => {
                  const waterSaved = BENCHMARKS.water - log.usage.water;
                  const elecSaved = BENCHMARKS.electricity - log.usage.electricity;
                  const wasteSaved = BENCHMARKS.waste - log.usage.waste;

                  return (
                    <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition">
                      <td className="p-3 font-mono font-bold text-gray-500">{log.date}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-700">{log.usage.water}</span>
                          <span className="text-gray-400 text-[10px]">{t.waterUnit}</span>
                          {waterSaved > 0 && (
                            <span className="px-1 py-0.2 bg-blue-100 text-blue-700 rounded text-[9px] font-bold">
                              +{waterSaved} {t.saved}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-700">{log.usage.electricity}</span>
                          <span className="text-gray-400 text-[10px]">{t.elecUnit}</span>
                          {elecSaved > 0 && (
                            <span className="px-1 py-0.2 bg-amber-100 text-amber-700 rounded text-[9px] font-bold">
                              +{elecSaved} {t.saved}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-700">{log.usage.waste}</span>
                          <span className="text-gray-400 text-[10px]">{t.wasteUnit}</span>
                          {wasteSaved > 0 && (
                            <span className="px-1 py-0.2 bg-stone-100 text-stone-700 rounded text-[9px] font-bold">
                              +{wasteSaved} {t.saved}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${
                          log.reportedVia === 'voice' 
                            ? 'bg-emerald-100 text-emerald-700' 
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {log.reportedVia === 'voice' ? '📞 IVR' : '💬 SMS'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default ResidentDashboard;
