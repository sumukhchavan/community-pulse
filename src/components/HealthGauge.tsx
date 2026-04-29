import React, { useEffect, useRef, useState } from 'react';

const RADIUS = 90;
const CIRC   = 2 * Math.PI * RADIUS;

function getColor(score: number) {
  if (score <= 40) return { stroke: '#ef4444', text: 'text-red-500',    label: 'Critical', bg: 'bg-red-50'    };
  if (score <= 70) return { stroke: '#d97706', text: 'text-amber-600',  label: 'Moderate', bg: 'bg-amber-50'  };
  return             { stroke: '#059669', text: 'text-emerald-600', label: 'Healthy',  bg: 'bg-emerald-50' };
}

interface Props {
  score?: number;
  subScores?: { water?: number; electricity?: number; waste?: number };
}

export const HealthGauge: React.FC<Props> = ({ score = 0, subScores = {} }) => {
  const [displayed, setDisplayed] = useState(0);
  const [done, setDone]           = useState(false);
  const raf = useRef<number>(0);

  useEffect(() => {
    let start: number | null = null;
    const target = Math.min(100, Math.max(0, score));
    const step = (ts: number) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 1800, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayed(Math.round(eased * target));
      if (p < 1) raf.current = requestAnimationFrame(step);
      else setDone(true);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [score]);

  const { stroke, text, label, bg } = getColor(displayed);
  const arcLen = CIRC * 0.75 * (displayed / 100);

  return (
    <div className={`flex flex-col items-center gap-4 p-6 rounded-2xl ${bg} transition-colors duration-500`}>
      <div className="relative">
        <svg width="220" height="180" viewBox="0 0 220 180">
          {/* Track */}
          <circle cx="110" cy="130" r={RADIUS} fill="none" stroke="rgba(0,0,0,0.08)"
            strokeWidth="14" strokeDasharray={`${CIRC * 0.75} ${CIRC * 0.25}`}
            strokeDashoffset={CIRC * 0.125} strokeLinecap="round" transform="rotate(135,110,130)" />
          {/* Score arc */}
          <circle cx="110" cy="130" r={RADIUS} fill="none" stroke={stroke}
            strokeWidth="14" strokeDasharray={`${arcLen} ${CIRC - arcLen}`}
            strokeLinecap="round" transform="rotate(135,110,130)"
            style={{ transition: 'stroke-dasharray 0.05s linear', filter: `drop-shadow(0 0 6px ${stroke}88)` }} />
          {/* Tick marks */}
          {[0,25,50,75,100].map(tick => {
            const rad = ((135 + (tick/100)*270) * Math.PI) / 180;
            return <line key={tick}
              x1={110+(RADIUS-14)*Math.cos(rad)} y1={130+(RADIUS-14)*Math.sin(rad)}
              x2={110+(RADIUS+4)*Math.cos(rad)}  y2={130+(RADIUS+4)*Math.sin(rad)}
              stroke="rgba(0,0,0,0.2)" strokeWidth="2" />;
          })}
          <text x="110" y="118" textAnchor="middle" fontSize="42" fontWeight="800" fill={stroke}>{displayed}</text>
          <text x="110" y="138" textAnchor="middle" fontSize="13" fill="rgba(0,0,0,0.45)">/100</text>
          <text x="110" y="158" textAnchor="middle" fontSize="12" fontWeight="600" fill={stroke}>{label}</text>
        </svg>
        {done && displayed >= 71 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-32 h-32 rounded-full border-2 border-emerald-400/30 animate-ping" style={{ animationDuration: '2s' }} />
          </div>
        )}
      </div>

      {/* Sub-scores */}
      <div className="w-full grid grid-cols-3 gap-2">
        {[
          { key: 'water',       icon: '💧', label: 'Water',       val: subScores.water       ?? 0 },
          { key: 'electricity', icon: '⚡', label: 'Electricity', val: subScores.electricity ?? 0 },
          { key: 'waste',       icon: '🗑️', label: 'Waste',       val: subScores.waste       ?? 0 },
        ].map(({ key, icon, label: lbl, val }) => (
          <div key={key} className="flex flex-col items-center gap-1 p-2 bg-white/60 rounded-xl">
            <span className="text-lg">{icon}</span>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div className="h-1.5 rounded-full transition-all duration-1000"
                style={{ width: `${val}%`, background: val >= 71 ? '#059669' : val >= 41 ? '#d97706' : '#ef4444' }} />
            </div>
            <span className="text-[10px] font-semibold text-gray-500">{lbl} {val}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
