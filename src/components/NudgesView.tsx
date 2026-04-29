import React from 'react';
import { useFetch } from '../hooks/useFetch';
import { SeasonalCalendar } from './SeasonalCalendar';
import { Lightbulb, RefreshCw, Sparkles } from 'lucide-react';

interface Nudge { type: string; area?: string; message: string; resource?: string; icon?: string; action?: string; reward_pts?: number; }
interface NudgeData { nudges: Nudge[]; cached: boolean; worst_resource?: string; }
interface SeasonalData { calendar: any[]; ai_insight?: string; current_month: number; }

const TYPE_STYLE: Record<string, string> = {
  alert:  'bg-red-50 border-red-200 text-red-800',
  tip:    'bg-amber-50 border-amber-200 text-amber-800',
  praise: 'bg-emerald-50 border-emerald-200 text-emerald-800',
};

export const NudgesView: React.FC = () => {
  const { data: nd,  loading: nl, refetch: nr } = useFetch<NudgeData>('/api/nudges');
  const { data: sd,  loading: sl             } = useFetch<SeasonalData>('/api/seasonal');

  const nudges   = nd?.nudges || [];
  const calendar = sd?.calendar || [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
          <Lightbulb className="w-6 h-6 text-amber-500" /> AI Nudges &amp; Tips
        </h2>
        <button onClick={nr} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* AI badge */}
      {nd && !nd.cached && (
        <div className="flex items-center gap-2 px-3 py-1.5 bg-violet-50 border border-violet-200 rounded-full text-xs font-semibold text-violet-700 w-fit">
          <Sparkles className="w-3.5 h-3.5" /> Fresh AI-generated nudges
        </div>
      )}

      {/* Nudge cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {nl ? [...Array(3)].map((_, i) => <div key={i} className="h-32 bg-slate-100 rounded-2xl animate-pulse"/>) : nudges.map((n, i) => (
          <div key={i} className={`rounded-2xl border p-5 flex flex-col gap-3 shadow-sm ${TYPE_STYLE[n.type] || 'bg-white border-slate-200'}`}>
            <div className="flex items-start justify-between gap-2">
              <span className="text-3xl">{n.icon || '💡'}</span>
              {n.reward_pts ? (
                <span className="text-xs font-black bg-white/70 border border-current/20 px-2 py-0.5 rounded-full">+{n.reward_pts} pts</span>
              ) : null}
            </div>
            <p className="text-sm font-semibold leading-snug">{n.message}</p>
            {n.action && <span className="text-xs font-bold uppercase tracking-wider opacity-70">{n.action}</span>}
            {n.area && <p className="text-[10px] opacity-60">{n.area}</p>}
          </div>
        ))}
      </div>

      {/* Seasonal Calendar */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-700 mb-4">📅 Seasonal Resource Risk Calendar</h3>
        {sl ? <div className="h-20 bg-slate-100 rounded-xl animate-pulse"/> :
          <SeasonalCalendar calendar={calendar} aiInsight={sd?.ai_insight} currentMonth={sd?.current_month} />}
      </div>
    </div>
  );
};
