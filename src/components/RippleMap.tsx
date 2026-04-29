import React from 'react';

const NODES = [
  { id: 'FAM001', x: 80,  y: 60,  ripple: 3, ghost: false },
  { id: 'FAM002', x: 150, y: 90,  ripple: 2, ghost: false },
  { id: 'FAM003', x: 110, y: 150, ripple: 0, ghost: true  },
  { id: 'FAM004', x: 230, y: 55,  ripple: 1, ghost: false },
  { id: 'FAM005', x: 270, y: 110, ripple: 3, ghost: false },
  { id: 'FAM006', x: 250, y: 170, ripple: 1, ghost: false },
  { id: 'FAM007', x: 355, y: 75,  ripple: 0, ghost: true  },
  { id: 'FAM008', x: 330, y: 150, ripple: 2, ghost: false },
  { id: 'FAM009', x: 170, y: 210, ripple: 0, ghost: false },
  { id: 'FAM010', x: 205, y: 250, ripple: 1, ghost: false },
];

const EDGES = [
  { from: 'FAM001', to: 'FAM002' }, { from: 'FAM001', to: 'FAM008' },
  { from: 'FAM005', to: 'FAM010' }, { from: 'FAM005', to: 'FAM004' },
  { from: 'FAM002', to: 'FAM009' },
];

function pos(id: string) { return NODES.find(n => n.id === id) || { x: 0, y: 0 }; }

interface Props { influencerIds?: string[]; }

export const RippleMap: React.FC<Props> = ({ influencerIds = [] }) => (
  <div className="bg-gradient-to-br from-sky-50 to-emerald-50 rounded-2xl p-4 overflow-hidden border border-emerald-100">
    <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2 text-sm">
      🌊 Ripple Score Map
      <span className="text-xs font-normal text-slate-400">— behavior contagion</span>
    </h3>

    <div className="relative" style={{ height: 290 }}>
      <svg viewBox="0 0 440 290" className="w-full h-full" style={{ overflow: 'visible' }}>
        <defs>
          <pattern id="rg" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(5,150,105,0.07)" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="440" height="290" fill="url(#rg)" rx="12"/>

        {/* Edges */}
        {EDGES.map(({ from, to }, i) => {
          const f = pos(from); const t = pos(to);
          return (
            <line key={i} x1={f.x} y1={f.y} x2={t.x} y2={t.y}
              stroke="rgba(5,150,105,0.35)" strokeWidth="2" strokeDasharray="6,4">
              <animate attributeName="stroke-dashoffset" from="0" to="-20" dur="1.5s" repeatCount="indefinite"/>
            </line>
          );
        })}

        {/* Ripple rings for influencers */}
        {NODES.filter(n => n.ripple >= 2).map(n =>
          [1,2,3].map((ring, ri) => (
            <circle key={`${n.id}-${ri}`} cx={n.x} cy={n.y} r={ring * 20}
              fill="none" stroke="rgba(5,150,105,0.2)" strokeWidth="1.5" opacity="0">
              <animate attributeName="r"       from={ring*8} to={ring*26} dur="2.5s" begin={`${ri*0.8}s`} repeatCount="indefinite"/>
              <animate attributeName="opacity" from="0.6"    to="0"       dur="2.5s" begin={`${ri*0.8}s`} repeatCount="indefinite"/>
            </circle>
          ))
        )}

        {/* Nodes */}
        {NODES.map(n => {
          const isInf   = n.ripple >= 2;
          const isGhost = n.ghost;
          return (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r={isInf ? 18 : 13}
                fill={isGhost ? 'rgba(239,68,68,0.15)' : isInf ? 'rgba(5,150,105,0.9)' : 'rgba(217,119,6,0.75)'}
                stroke={isGhost ? '#ef4444' : isInf ? '#059669' : '#d97706'} strokeWidth="2"/>
              <text x={n.x} y={n.y+1} textAnchor="middle" dominantBaseline="middle"
                fontSize={isInf ? '8' : '7'} fontWeight="bold" fill="white">{n.id.replace('FAM','F')}</text>
              {isGhost && <text x={n.x+14} y={n.y-14} fontSize="12">👻</text>}
              {isInf   && <text x={n.x+16} y={n.y-16} fontSize="12">🌊</text>}
            </g>
          );
        })}
      </svg>
    </div>

    <div className="flex items-center gap-4 mt-2 text-xs text-slate-500 flex-wrap">
      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-600 inline-block"/>Ripple Influencer</span>
      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-500 inline-block"/>Active Household</span>
      <span className="flex items-center gap-1">👻 Ghost Household</span>
      <span className="flex items-center gap-1"><span className="inline-block w-6 border-t-2 border-dashed border-emerald-400"/>Ripple Link</span>
    </div>
  </div>
);
