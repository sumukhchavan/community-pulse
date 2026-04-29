import React from 'react';
import { AlertTriangle, PhoneCall } from 'lucide-react';

interface Ghost { household_id: string; code: string; name?: string; area: string; consecutive_days: number; first_missed: string; }
interface Props  { ghosts?: Ghost[]; critical?: Ghost[]; total?: number; }

export const GhostPanel: React.FC<Props> = ({ ghosts = [], critical = [], total = 0 }) => {
  if (total === 0 && ghosts.length === 0) {
    return (
      <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-xl border border-emerald-200">
        <span className="text-2xl">✅</span>
        <div>
          <p className="font-semibold text-emerald-800 text-sm">All households active</p>
          <p className="text-xs text-emerald-600">No silent households detected today</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Banner */}
      <div className="flex items-center justify-between p-3 bg-red-50 rounded-xl border border-red-200">
        <div className="flex items-center gap-2">
          <span className="text-2xl">👻</span>
          <div>
            <p className="font-semibold text-red-800 text-sm">{total} Ghost Household{total !== 1 ? 's' : ''} Detected</p>
            <p className="text-xs text-red-600">Households not reporting as usual</p>
          </div>
        </div>
        <div className="bg-red-500 text-white text-xs font-black w-8 h-8 rounded-full flex items-center justify-center">{total}</div>
      </div>

      {/* Critical (3+ days) */}
      {critical.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-red-600 uppercase tracking-wide flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Critical — 3+ days silent
          </p>
          {critical.map(g => (
            <div key={g.household_id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-red-200 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center text-sm font-black text-red-700">{g.code}</div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{g.name || `House ${g.code}`}</p>
                  <p className="text-xs text-slate-400">{g.area} · {g.consecutive_days} days silent</p>
                </div>
              </div>
              <button className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-medium transition-colors">
                <PhoneCall className="w-3 h-3" /> Alert
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Today's new ghosts */}
      {ghosts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-amber-600 uppercase tracking-wide">Silent Today</p>
          <div className="flex flex-wrap gap-2">
            {ghosts.map(g => (
              <div key={g.household_id} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs">
                <span>👻</span>
                <span className="font-semibold text-amber-700">{g.code}</span>
                <span className="text-amber-500">{g.area.split(' (')[0]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
