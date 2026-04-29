import React, { createContext, useContext, useState, useEffect } from 'react';
import { Family, FamilyLog, Audit, Nudge, mockFamilies, initialLogs, initialNudges, BENCHMARKS, ResourceUsage } from '../data/mockData';
import { LanguageCode } from '../data/translations';
import confetti from 'canvas-confetti';

interface AppStateContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  currentView: 'resident' | 'admin' | 'kiosk';
  setCurrentView: (view: 'resident' | 'admin' | 'kiosk') => void;
  selectedFamilyId: string;
  setSelectedFamilyId: (id: string) => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  families: Family[];
  logs: FamilyLog[];
  audits: Audit[];
  nudges: Nudge[];
  addLog: (familyId: string, usage: ResourceUsage, via: 'voice' | 'sms') => void;
  addAudit: (familyId: string, reported: ResourceUsage, actual: ResourceUsage, auditor: string) => boolean;
  addNudge: (area: string, message: string, type: 'alert' | 'tip' | 'praise') => void;
  getCurrentFamily: () => Family | undefined;
  getFamilySavings: (familyId: string) => { water: number; electricity: number; waste: number };
  getAreaSavings: () => Record<string, { water: number; electricity: number; waste: number; familiesCount: number }>;
  getTopFamilies: (n?: number) => Family[];
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [currentView, setCurrentView] = useState<'resident' | 'admin' | 'kiosk'>('resident');
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('fam1');
  const [adminToken, setAdminTokenState] = useState<string | null>(localStorage.getItem('sahasanchay_admin_token'));
  const [families, setFamilies] = useState<Family[]>(mockFamilies);

  const setAdminToken = (token: string | null) => {
    if (token) {
      localStorage.setItem('sahasanchay_admin_token', token);
    } else {
      localStorage.removeItem('sahasanchay_admin_token');
    }
    setAdminTokenState(token);
  };
  const [logs, setLogs] = useState<FamilyLog[]>(initialLogs);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [nudges, setNudges] = useState<Nudge[]>(initialNudges);

  // Initialize audits from mockFamilies
  useEffect(() => {
    const loadedAudits: Audit[] = [];
    mockFamilies.forEach(f => {
      if (f.audits) loadedAudits.push(...f.audits);
    });
    setAudits(loadedAudits);
  }, []);

  const getCurrentFamily = () => {
    return families.find(f => f.id === selectedFamilyId);
  };

  const addLog = (familyId: string, usage: ResourceUsage, via: 'voice' | 'sms') => {
    const today = new Date().toISOString().split('T')[0];
    
    // Check if family already logged today
    const alreadyLogged = logs.some(l => l.familyId === familyId && l.date === today);
    
    const newLog: FamilyLog = {
      id: `log_${familyId}_${Date.now()}`,
      familyId,
      date: today,
      usage,
      reportedVia: via
    };

    setLogs(prev => [newLog, ...prev]);

    // Update family streak and history
    setFamilies(prevFamilies => prevFamilies.map(fam => {
      if (fam.id === familyId) {
        let newStreak = fam.streak;
        if (!alreadyLogged) {
          newStreak = fam.streak + 1;
        }
        
        // Trigger confetti for milestones
        if (newStreak > 0 && newStreak % 5 === 0 && via === 'voice') {
          setTimeout(() => {
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 }
            });
          }, 500);
        }

        // Check for new rewards
        const rewards = [...fam.rewards];
        if (newStreak >= 7 && !rewards.includes('reward1') && fam.trustScore >= 90) {
          rewards.push('reward1');
        }
        if (newStreak >= 14 && !rewards.includes('reward2') && fam.trustScore >= 90) {
          rewards.push('reward2');
        }
        if (newStreak >= 21 && !rewards.includes('reward3') && fam.trustScore >= 95) {
          rewards.push('reward3');
        }
        if (newStreak >= 30 && !rewards.includes('reward4') && fam.trustScore >= 95) {
          rewards.push('reward4');
        }

        return {
          ...fam,
          streak: newStreak,
          rewards,
          history: [newLog, ...fam.history]
        };
      }
      return fam;
    }));
  };

  const addAudit = (familyId: string, reported: ResourceUsage, actual: ResourceUsage, auditor: string) => {
    const today = new Date().toISOString().split('T')[0];
    
    // Calculate difference
    const waterDiff = Math.abs(reported.water - actual.water);
    const elecDiff = Math.abs(reported.electricity - actual.electricity);
    const wasteDiff = Math.abs(reported.waste - actual.waste);
    
    // An audit matches if the discrepancies are minimal (within 1 unit)
    const isMatch = waterDiff <= 1 && elecDiff <= 1 && wasteDiff <= 1;
    
    const newAudit: Audit = {
      id: `audit_${familyId}_${Date.now()}`,
      familyId,
      date: today,
      reportedUsage: reported,
      actualUsage: actual,
      isMatch,
      auditorName: auditor
    };

    setAudits(prev => [newAudit, ...prev]);

    // Update family trust score
    setFamilies(prevFamilies => prevFamilies.map(fam => {
      if (fam.id === familyId) {
        let newTrustScore = fam.trustScore;
        if (isMatch) {
          newTrustScore = Math.min(100, fam.trustScore + 10);
          
          // Trigger reward if this random audit proves honesty
          confetti({
            particleCount: 50,
            angle: 60,
            spread: 55,
            origin: { x: 0 }
          });
        } else {
          // Penalize trust score based on lie size
          const penalty = (waterDiff * 5) + (elecDiff * 5) + (wasteDiff * 10);
          newTrustScore = Math.max(0, fam.trustScore - penalty);
        }

        return {
          ...fam,
          trustScore: newTrustScore,
          audits: [newAudit, ...(fam.audits || [])]
        };
      }
      return fam;
    }));

    return isMatch;
  };

  const addNudge = (area: string, message: string, type: 'alert' | 'tip' | 'praise') => {
    const newNudge: Nudge = {
      id: `nudge_${Date.now()}`,
      area,
      message,
      date: new Date().toISOString().split('T')[0],
      type
    };
    setNudges(prev => [newNudge, ...prev]);
  };

  const getFamilySavings = (familyId: string) => {
    const famLogs = logs.filter(l => l.familyId === familyId);
    let totalWaterSaved = 0;
    let totalElecSaved = 0;
    let totalWasteSaved = 0;

    famLogs.forEach(l => {
      totalWaterSaved += Math.max(0, BENCHMARKS.water - l.usage.water);
      totalElecSaved += Math.max(0, BENCHMARKS.electricity - l.usage.electricity);
      totalWasteSaved += Math.max(0, BENCHMARKS.waste - l.usage.waste);
    });

    return {
      water: totalWaterSaved,
      electricity: totalElecSaved,
      waste: totalWasteSaved
    };
  };

  const getTopFamilies = (n = 3) => {
    return [...families]
      .sort((a, b) => (b.streak * 2 + b.trustScore) - (a.streak * 2 + a.trustScore))
      .slice(0, n);
  };

  const getAreaSavings = () => {
    const areaStats: Record<string, { water: number; electricity: number; waste: number; familiesCount: number }> = {};
    
    families.forEach(f => {
      if (!areaStats[f.area]) {
        areaStats[f.area] = { water: 0, electricity: 0, waste: 0, familiesCount: 0 };
      }
      areaStats[f.area].familiesCount += 1;
      
      const savings = getFamilySavings(f.id);
      areaStats[f.area].water += savings.water;
      areaStats[f.area].electricity += savings.electricity;
      areaStats[f.area].waste += savings.waste;
    });

    return areaStats;
  };

  return (
    <AppStateContext.Provider value={{
      language,
      setLanguage,
      currentView,
      setCurrentView,
      selectedFamilyId,
      setSelectedFamilyId,
      adminToken,
      setAdminToken,
      families,
      logs,
      audits,
      nudges,
      addLog,
      addAudit,
      addNudge,
      getCurrentFamily,
      getFamilySavings,
      getAreaSavings,
      getTopFamilies
    }}>
      {children}
    </AppStateContext.Provider>
  );
};

export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
};
