import React, { useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { translations } from '../data/translations';
import { BENCHMARKS, areas } from '../data/mockData';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ClipboardCheck, Users, AlertTriangle, MessageSquare, TrendingUp, Droplet, Zap, Trash2, CheckCircle, ShieldAlert, Flame, Star, LogOut } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { language, families, audits, addAudit, getAreaSavings, addNudge, nudges, getFamilySavings, setAdminToken } = useAppState();
  const t = translations[language];

  // Audit form state
  const [auditFamilyId, setAuditFamilyId] = useState<string>('');
  const [actualWater, setActualWater] = useState<number>(BENCHMARKS.water);
  const [actualElec, setActualElec] = useState<number>(BENCHMARKS.electricity);
  const [actualWaste, setActualWaste] = useState<number>(BENCHMARKS.waste);
  const [auditorName, setAuditorName] = useState<string>('');
  const [auditResult, setAuditResult] = useState<{ shown: boolean; success: boolean; msg: string }>({
    shown: false,
    success: false,
    msg: ''
  });

  // Nudge form state
  const [nudgeArea, setNudgeArea] = useState<string>('All Areas');
  const [nudgeMsg, setNudgeMsg] = useState<string>('');
  const [nudgeType, setNudgeType] = useState<'alert' | 'tip' | 'praise'>('alert');
  const [nudgeStatus, setNudgeStatus] = useState<string>('');

  // Selected family for auditing
  const selectedFamily = families.find(f => f.id === auditFamilyId);
  const todaysLog = selectedFamily?.history?.[0]?.date === new Date().toISOString().split('T')[0]
    ? selectedFamily.history[0]
    : null;

  const handleAuditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditFamilyId || !auditorName.trim()) return;

    const reportedUsage = todaysLog 
      ? todaysLog.usage 
      : { water: BENCHMARKS.water, electricity: BENCHMARKS.electricity, waste: BENCHMARKS.waste };

    const actualUsage = {
      water: actualWater,
      electricity: actualElec,
      waste: actualWaste
    };

    const isMatch = addAudit(auditFamilyId, reportedUsage, actualUsage, auditorName);

    setAuditResult({
      shown: true,
      success: isMatch,
      msg: isMatch ? t.auditResultMatch : t.auditResultMismatch
    });

    // Reset some form parts
    setAuditorName('');
    setAuditFamilyId('');
  };

  const handleNudgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nudgeMsg.trim()) return;

    addNudge(nudgeArea, nudgeMsg, nudgeType);
    setNudgeStatus(`${language === 'en' ? 'Broadcast sent to' : 'संदेश भेजा गया:'} ${nudgeArea}!`);
    setNudgeMsg('');
    setTimeout(() => setNudgeStatus(''), 3000);
  };

  // Compile Chart Data
  const areaSavings = getAreaSavings();
  const chartData = Object.keys(areaSavings).map(areaKey => ({
    name: areaKey.split(' (')[0], // shorten name for chart
    [t.water]: areaSavings[areaKey].water,
    [t.electricity]: areaSavings[areaKey].electricity,
    [t.waste]: areaSavings[areaKey].waste,
    families: areaSavings[areaKey].familiesCount
  }));

  // ── Smart Insight Cards ─────────────────────────────────────────────────────
  const highestRiskFamily = [...families].sort((a, b) => a.trustScore - b.trustScore)[0];
  const streakChamp = [...families].sort((a, b) => b.streak - a.streak)[0];
  const topSaverFamily = [...families].sort((a, b) => {
    const aSavings = getFamilySavings(a.id);
    const bSavings = getFamilySavings(b.id);
    return (bSavings.water + bSavings.electricity + bSavings.waste) - (aSavings.water + aSavings.electricity + aSavings.waste);
  })[0];
  const topSaverSavings = topSaverFamily ? getFamilySavings(topSaverFamily.id) : null;

  return (
    <div className="space-y-8">

      {/* ── SMART INSIGHT CARDS ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Highest Risk */}
        <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 rounded-2xl p-4 shadow-sm flex items-start gap-3">
          <div className="bg-red-100 p-2.5 rounded-xl flex-shrink-0">
            <ShieldAlert className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mb-0.5">⚠ Highest Risk Family</p>
            <h4 className="font-extrabold text-red-900 text-sm leading-tight">{highestRiskFamily?.headOfFamily}</h4>
            <p className="text-xs text-red-600 mt-0.5">{highestRiskFamily?.area.split(' (')[0]}</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-full border border-red-200">
                Trust: {highestRiskFamily?.trustScore}%
              </span>
              <span className="text-xs text-red-500">Needs follow-up</span>
            </div>
          </div>
        </div>

        {/* Top Saver */}
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 shadow-sm flex items-start gap-3">
          <div className="bg-emerald-100 p-2.5 rounded-xl flex-shrink-0">
            <Star className="w-6 h-6 text-emerald-600 fill-emerald-200" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-0.5">🌟 Top Saver This Week</p>
            <h4 className="font-extrabold text-emerald-900 text-sm leading-tight">{topSaverFamily?.headOfFamily}</h4>
            <p className="text-xs text-emerald-600 mt-0.5">{topSaverFamily?.area.split(' (')[0]}</p>
            {topSaverSavings && (
              <div className="mt-2 flex items-center gap-1.5">
                <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                  💧{topSaverSavings.water} ⚡{topSaverSavings.electricity} 🗑{topSaverSavings.waste}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Streak Champion */}
        <div className="bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-4 shadow-sm flex items-start gap-3">
          <div className="bg-orange-100 p-2.5 rounded-xl flex-shrink-0">
            <Flame className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-orange-500 mb-0.5">🔥 Streak Champion</p>
            <h4 className="font-extrabold text-orange-900 text-sm leading-tight">{streakChamp?.headOfFamily}</h4>
            <p className="text-xs text-orange-600 mt-0.5">{streakChamp?.area.split(' (')[0]}</p>
            <div className="mt-2">
              <span className="text-xs font-bold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full border border-orange-200">
                {streakChamp?.streak} consecutive days 🔥
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Overview stats */}
      <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100 relative">
        <button
          onClick={() => setAdminToken(null)}
          className="absolute top-6 right-6 flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-red-600 transition"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>

        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-emerald-500" />
          {t.adminTitle}
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-4 border border-gray-200">
            <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">{t.familyList}</p>
              <h4 className="text-2xl font-bold text-gray-800">{families.length} Families</h4>
              <p className="text-[10px] text-gray-400">Tracked across {areas.length} sectors</p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-4 border border-gray-200">
            <div className="bg-emerald-100 p-3 rounded-xl text-emerald-600">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">{t.auditStatus}</p>
              <h4 className="text-2xl font-bold text-gray-800">{audits.length} Conducted</h4>
              <p className="text-[10px] text-emerald-600 font-bold">
                {audits.filter(a => a.isMatch).length} Matched ({(audits.length > 0 ? (audits.filter(a => a.isMatch).length / audits.length * 100).toFixed(0) : 100)}%)
              </p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-4 border border-gray-200">
            <div className="bg-amber-100 p-3 rounded-xl text-amber-600">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">{t.nudgesTitle}</p>
              <h4 className="text-2xl font-bold text-gray-800">{nudges.length} Broadcats</h4>
              <p className="text-[10px] text-gray-400">Voice and SMS alerts</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* RANDOM AUDIT FORM */}
        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-1 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-indigo-500" />
            {t.conductAudit}
          </h3>
          <p className="text-xs text-gray-400 mb-4">{t.auditSub}</p>

          <form onSubmit={handleAuditSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">{t.selectFamily}</label>
              <select
                required
                value={auditFamilyId}
                onChange={(e) => {
                  setAuditFamilyId(e.target.value);
                  setAuditResult(prev => ({ ...prev, shown: false }));
                  // prefill actual with defaults
                  setActualWater(BENCHMARKS.water);
                  setActualElec(BENCHMARKS.electricity);
                  setActualWaste(BENCHMARKS.waste);
                }}
                className="w-full rounded-xl border border-gray-300 p-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">-- Choose Family --</option>
                {families.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.area.split(' (')[0]}) - Trust: {f.trustScore}%
                  </option>
                ))}
              </select>
            </div>

            {selectedFamily && (
              <div className="bg-indigo-50 rounded-xl p-3 border border-indigo-100 text-xs text-indigo-900 space-y-2">
                <p className="font-bold">
                  {t.auditReported} ({todaysLog ? 'Today via ' + todaysLog.reportedVia.toUpperCase() : 'No report today, benchmarking defaults'}):
                </p>
                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="bg-white p-1 rounded border border-indigo-200">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">{t.water}</p>
                    <p className="text-base font-black text-blue-600">
                      {todaysLog ? todaysLog.usage.water : BENCHMARKS.water}
                    </p>
                  </div>
                  <div className="bg-white p-1 rounded border border-indigo-200">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">{t.electricity}</p>
                    <p className="text-base font-black text-amber-600">
                      {todaysLog ? todaysLog.usage.electricity : BENCHMARKS.electricity}
                    </p>
                  </div>
                  <div className="bg-white p-1 rounded border border-indigo-200">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">{t.waste}</p>
                    <p className="text-base font-black text-stone-600">
                      {todaysLog ? todaysLog.usage.waste : BENCHMARKS.waste}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-xs font-bold text-gray-600 uppercase mb-1">{t.auditActual}</p>
              
              <div className="flex items-center gap-4 bg-gray-50 p-2 rounded-xl border border-gray-200">
                <Droplet className="w-5 h-5 text-blue-500" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-gray-700">{t.water} ({t.waterUnit})</p>
                  <p className="text-[10px] text-gray-400">Physical water count observed</p>
                </div>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={actualWater}
                  onChange={(e) => setActualWater(parseInt(e.target.value) || 0)}
                  className="w-16 text-center border-b-2 border-indigo-500 focus:outline-none bg-transparent font-bold"
                />
              </div>

              <div className="flex items-center gap-4 bg-gray-50 p-2 rounded-xl border border-gray-200">
                <Zap className="w-5 h-5 text-amber-500" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-gray-700">{t.electricity} ({t.elecUnit})</p>
                  <p className="text-[10px] text-gray-400">Hours appliances were running</p>
                </div>
                <input
                  type="number"
                  min="0"
                  max="24"
                  value={actualElec}
                  onChange={(e) => setActualElec(parseInt(e.target.value) || 0)}
                  className="w-16 text-center border-b-2 border-indigo-500 focus:outline-none bg-transparent font-bold"
                />
              </div>

              <div className="flex items-center gap-4 bg-gray-50 p-2 rounded-xl border border-gray-200">
                <Trash2 className="w-5 h-5 text-stone-500" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-gray-700">{t.waste} ({t.wasteUnit})</p>
                  <p className="text-[10px] text-gray-400">Bags of unsegregated trash</p>
                </div>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={actualWaste}
                  onChange={(e) => setActualWaste(parseInt(e.target.value) || 0)}
                  className="w-16 text-center border-b-2 border-indigo-500 focus:outline-none bg-transparent font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">{language === 'en' ? 'Verified By' : 'सत्यापनकर्ता का नाम'}</label>
              <input
                type="text"
                required
                value={auditorName}
                placeholder="e.g. Supervisor Sunita"
                onChange={(e) => setAuditorName(e.target.value)}
                className="w-full rounded-xl border border-gray-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={!auditFamilyId}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
            >
              <ClipboardCheck className="w-4 h-4" />
              {t.saveAudit}
            </button>
          </form>

          {auditResult.shown && (
            <div className={`mt-4 p-4 rounded-xl border flex items-start gap-3 animate-fade-in ${
              auditResult.success 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-red-50 border-red-200 text-red-800'
            }`}>
              {auditResult.success ? <CheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0" /> : <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />}
              <div>
                <h4 className="font-bold text-sm">{auditResult.success ? 'Audit Passed' : 'Audit Discrepancy'}</h4>
                <p className="text-xs leading-tight opacity-90">{auditResult.msg}</p>
              </div>
            </div>
          )}
        </div>

        {/* BROADCAST COMMUNITY NUDGES */}
        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100 flex flex-col h-full">
          <h3 className="text-lg font-bold text-gray-800 mb-1 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-500" />
            {t.nudgesTitle}
          </h3>
          <p className="text-xs text-gray-400 mb-4">Send behavior nudges & critical info via simulated IVR / SMS broadcast.</p>

          <form onSubmit={handleNudgeSubmit} className="space-y-4 flex-1 flex flex-col">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">{t.nudgeTarget}</label>
              <select
                value={nudgeArea}
                onChange={(e) => setNudgeArea(e.target.value)}
                className="w-full rounded-xl border border-gray-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800"
              >
                <option value="All Areas">All Areas (सर्व क्षेत्र)</option>
                {areas.map(a => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">{language === 'en' ? 'Nudge Type' : 'संदेश प्रकार'}</label>
              <div className="grid grid-cols-3 gap-2">
                {(['alert', 'tip', 'praise'] as const).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setNudgeType(type)}
                    className={`p-2 border rounded-xl text-xs font-bold capitalize flex items-center justify-center gap-1.5 transition ${
                      nudgeType === type
                        ? type === 'alert' ? 'bg-red-50 border-red-300 text-red-700 ring-2 ring-red-200'
                          : type === 'tip' ? 'bg-amber-50 border-amber-300 text-amber-700 ring-2 ring-amber-200'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-700 ring-2 ring-emerald-200'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${
                      type === 'alert' ? 'bg-red-500' : type === 'tip' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`} />
                    {type === 'alert' ? 'Alert' : type === 'tip' ? 'Tip' : 'Praise'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 flex flex-col">
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">{t.nudgeMessage}</label>
              <textarea
                required
                rows={3}
                value={nudgeMsg}
                onChange={(e) => setNudgeMsg(e.target.value)}
                placeholder="e.g. Water cutoff in East Gate tomorrow for maintenance, please store water carefully today."
                className="w-full flex-1 rounded-xl border border-gray-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800"
              />
            </div>

            {nudgeStatus && (
              <p className="text-xs text-center font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 py-1.5 rounded-lg">
                {nudgeStatus}
              </p>
            )}

            <button
              type="submit"
              disabled={!nudgeMsg.trim()}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
            >
              <MessageSquare className="w-4 h-4" />
              {t.nudgeSend}
            </button>
          </form>
        </div>
      </div>

      {/* AREA-WISE AGGREGATE IMPACT CHART */}
      <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-1 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-teal-500" />
          {t.areaOverview}
        </h3>
        <p className="text-xs text-gray-400 mb-6">Total community savings aggregated by geographical area (family difference accountability).</p>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
              <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '11px' }} />
              <Bar dataKey={t.water} fill="#3B82F6" name={`${t.water} (${t.waterUnit})`} radius={[4, 4, 0, 0]} />
              <Bar dataKey={t.electricity} fill="#F59E0B" name={`${t.electricity} (${t.elecUnit})`} radius={[4, 4, 0, 0]} />
              <Bar dataKey={t.waste} fill="#78716C" name={`${t.waste} (${t.wasteUnit})`} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* FAMILY LIST DIRECTORY */}
      <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-gray-600" />
          {t.familyList}
        </h3>

        <div className="overflow-x-auto rounded-xl border border-gray-100">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-150">
                <th className="p-3">Family Head</th>
                <th className="p-3">Area</th>
                <th className="p-3">Consistency</th>
                <th className="p-3">Trust Score</th>
                <th className="p-3">Audits</th>
                <th className="p-3">Last Activity</th>
              </tr>
            </thead>
            <tbody>
              {families.map((f) => {
                const lastLog = f.history && f.history.length > 0 ? f.history[0] : null;
                const trustColor = f.trustScore >= 90 ? 'text-emerald-600' : f.trustScore >= 70 ? 'text-amber-600' : 'text-red-600';
                
                return (
                  <tr key={f.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition">
                    <td className="p-3">
                      <p className="font-bold text-gray-800">{f.headOfFamily}</p>
                      <p className="text-[10px] text-gray-400 font-medium">{f.name.split(' (')[0]}</p>
                    </td>
                    <td className="p-3 font-medium text-gray-600">{f.area.split(' (')[0]}</td>
                    <td className="p-3">
                      <span className="font-black text-gray-800 text-sm">{f.streak}</span>
                      <span className="text-gray-400 ml-0.5">days</span>
                    </td>
                    <td className="p-3 font-bold text-sm">
                      <span className={trustColor}>{f.trustScore}%</span>
                    </td>
                    <td className="p-3">
                      {f.audits && f.audits.length > 0 ? (
                        <div className="flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1 py-0.2 rounded text-[10px]">
                            {f.audits.length}x Checked
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 font-medium bg-gray-50 border border-gray-200 px-1 py-0.2 rounded text-[10px]">
                          {t.pending}
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      {lastLog ? (
                        <div>
                          <p className="font-mono text-gray-500 font-bold">{lastLog.date}</p>
                          <p className="text-[9px] text-gray-400">Via {lastLog.reportedVia.toUpperCase()}</p>
                        </div>
                      ) : (
                        <span className="text-gray-400">Never</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default AdminDashboard;
