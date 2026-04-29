import React from 'react';

const RISK_COLOR: Record<number, string> = {
  1: 'bg-green-100 text-green-800',
  2: 'bg-yellow-100 text-yellow-700',
  3: 'bg-orange-200 text-orange-800',
  4: 'bg-red-200 text-red-800',
  5: 'bg-red-500 text-white',
};
const RISK_EMOJI = ['🟢','🟡','🟠','🔴','🚨'];
const RISK_LABEL = ['Low','Mild','Medium','High','Critical'];

interface MonthData { month: number; month_name: string; risk_level: number; notes: { resource_type: string; note: string }[]; }
interface Props { calendar?: MonthData[]; aiInsight?: string | null; currentMonth?: number; }

export const SeasonalCalendar: React.FC<Props> = ({
  calendar = [], aiInsight = null, currentMonth = new Date().getMonth() + 1,
}) => (
  <div className="space-y-4">
    {aiInsight && (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <p className="text-sm font-medium text-amber-800 leading-snug">{aiInsight}</p>
      </div>
    )}

    <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
      {calendar.map(({ month, month_name, risk_level, notes }) => {
        const isCurrent = month === currentMonth;
        const risk = Math.min(5, Math.max(1, risk_level)) as 1|2|3|4|5;
        return (
          <div key={month} title={notes?.map(n => n.note).join('\n') || ''}
            className={`relative flex flex-col items-center gap-1 p-2 rounded-xl cursor-default group
              transition-all hover:scale-105 ${RISK_COLOR[risk]}
              ${isCurrent ? 'ring-2 ring-emerald-600' : ''}`}>
            <span className="text-[10px] font-bold">{month_name}</span>
            <span className="text-base">{RISK_EMOJI[risk - 1]}</span>
            <span className="text-[9px] font-semibold opacity-70">{RISK_LABEL[risk - 1]}</span>
            {isCurrent && <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-600 rounded-full border-2 border-white"/>}
            {notes?.length > 0 && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20 w-44 bg-gray-900 text-white text-xs rounded-lg p-2 shadow-xl">
                <p className="font-semibold mb-1">Month {month} — Risk {risk}/5</p>
                {notes.map((n, i) => <p key={i} className="text-gray-300 text-[10px] leading-snug">{n.resource_type}: {n.note}</p>)}
              </div>
            )}
          </div>
        );
      })}
    </div>

    <div className="flex flex-wrap gap-2 text-xs">
      {RISK_LABEL.map((label, i) => (
        <span key={i} className={`px-2 py-0.5 rounded-full font-medium ${RISK_COLOR[i+1 as 1|2|3|4|5]}`}>
          {RISK_EMOJI[i]} {label}
        </span>
      ))}
    </div>
  </div>
);
