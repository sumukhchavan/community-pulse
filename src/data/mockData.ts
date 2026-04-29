export interface ResourceUsage {
  water: number; // in buckets
  electricity: number; // in hours
  waste: number; // in bags
}

export interface FamilyLog {
  id: string;
  familyId: string;
  date: string; // YYYY-MM-DD
  usage: ResourceUsage;
  reportedVia: 'voice' | 'sms';
}

export interface Audit {
  id: string;
  familyId: string;
  date: string;
  reportedUsage: ResourceUsage;
  actualUsage: ResourceUsage;
  isMatch: boolean;
  auditorName: string;
}

export interface Nudge {
  id: string;
  area: string;
  message: string;
  date: string;
  type: 'alert' | 'tip' | 'praise';
}

export interface Family {
  id: string;
  name: string;
  area: string;
  streak: number;
  trustScore: number;
  history: FamilyLog[];
  audits: Audit[];
  rewards: string[]; // reward keys like 'reward1', 'reward2'
  headOfFamily: string;
  joinedDate: string;
}

export const areas = [
  "North Chawl (उत्तर चाळ)",
  "Market Lane (बाजार गल्ली)",
  "Railway Line Basti (रेल्वे लाईन)",
  "Well Compound (विहीर परिसर)",
  "East Gate (पूर्व द्वार)"
];

// Base usage benchmarks (daily average for families in informal settlements)
export const BENCHMARKS: ResourceUsage = {
  water: 10, // 10 buckets per family per day is standard
  electricity: 8, // 8 hours of appliance use
  waste: 2, // 2 bags of unsegregated waste
};

// Generate some initial mock families
export const mockFamilies: Family[] = [
  {
    id: "fam1",
    name: "Sharma Family (शर्मा परिवार)",
    headOfFamily: "Ramesh Sharma",
    area: areas[0],
    streak: 12,
    trustScore: 95,
    history: [],
    audits: [
      {
        id: "a1",
        familyId: "fam1",
        date: "2026-02-15",
        reportedUsage: { water: 7, electricity: 5, waste: 1 },
        actualUsage: { water: 7, electricity: 5, waste: 1 },
        isMatch: true,
        auditorName: "Sunita (Community Volunteer)"
      }
    ],
    rewards: ["reward1", "reward2"],
    joinedDate: "2025-10-10"
  },
  {
    id: "fam2",
    name: "Kamble Family (कांबळे कुटुंब)",
    headOfFamily: "Suresh Kamble",
    area: areas[0],
    streak: 4,
    trustScore: 100,
    history: [],
    audits: [],
    rewards: ["reward1"],
    joinedDate: "2025-11-05"
  },
  {
    id: "fam3",
    name: "Patil Family (पाटील कुटुंब)",
    headOfFamily: "Anil Patil",
    area: areas[1],
    streak: 0,
    trustScore: 75,
    history: [],
    audits: [
      {
        id: "a2",
        familyId: "fam3",
        date: "2026-02-14",
        reportedUsage: { water: 5, electricity: 4, waste: 0 },
        actualUsage: { water: 10, electricity: 8, waste: 2 },
        isMatch: false,
        auditorName: "Rajesh (Water Supervisor)"
      }
    ],
    rewards: [],
    joinedDate: "2025-09-20"
  },
  {
    id: "fam4",
    name: "Reddy Family (ರೆಡ್ಡಿ ಕುಟುಂಬ)",
    headOfFamily: "Venkatesh Reddy",
    area: areas[2],
    streak: 28,
    trustScore: 98,
    history: [],
    audits: [
      {
        id: "a3",
        familyId: "fam4",
        date: "2026-02-10",
        reportedUsage: { water: 6, electricity: 3, waste: 1 },
        actualUsage: { water: 6, electricity: 3, waste: 1 },
        isMatch: true,
        auditorName: "Sunita (Community Volunteer)"
      }
    ],
    rewards: ["reward1", "reward2", "reward3"],
    joinedDate: "2025-08-15"
  },
  {
    id: "fam5",
    name: "Jadhav Family (जाधव कुटुंब)",
    headOfFamily: "Meena Jadhav",
    area: areas[1],
    streak: 7,
    trustScore: 90,
    history: [],
    audits: [],
    rewards: ["reward1"],
    joinedDate: "2025-12-01"
  },
  {
    id: "fam6",
    name: "Sheikh Family (शेख परिवार)",
    headOfFamily: "Abdul Sheikh",
    area: areas[3],
    streak: 15,
    trustScore: 100,
    history: [],
    audits: [],
    rewards: ["reward1", "reward2"],
    joinedDate: "2025-10-15"
  },
  {
    id: "fam7",
    name: "Gowda Family (ಗೌಡ ಕುಟುಂಬ)",
    headOfFamily: "Shantanu Gowda",
    area: areas[2],
    streak: 2,
    trustScore: 80,
    history: [],
    audits: [],
    rewards: [],
    joinedDate: "2025-12-15"
  },
  {
    id: "fam8",
    name: "Kadam Family (कदम कुटुंब)",
    headOfFamily: "Geeta Kadam",
    area: areas[4],
    streak: 9,
    trustScore: 92,
    history: [],
    audits: [],
    rewards: ["reward1"],
    joinedDate: "2026-01-01"
  }
];

// Populate some history for all families
const generateHistory = (days: number): FamilyLog[] => {
  const logs: FamilyLog[] = [];
  const today = new Date();
  
  mockFamilies.forEach(family => {
    // Each family reports for some previous days, depending on their streak or randomly
    let reportingChance = 0.8;
    if (family.streak > 15) reportingChance = 0.95;
    if (family.streak === 0) reportingChance = 0.4;
    
    for (let i = 1; i <= days; i++) {
      if (Math.random() < reportingChance) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        
        // Base savings
        let waterSave = Math.floor(Math.random() * 5); // 0 to 4 buckets saved
        let elecSave = Math.floor(Math.random() * 4); // 0 to 3 hours saved
        let wasteSave = Math.random() > 0.4 ? 1 : 0; // 0 or 1 bag saved
        
        logs.push({
          id: `log_${family.id}_${i}`,
          familyId: family.id,
          date: dateStr,
          usage: {
            water: BENCHMARKS.water - waterSave,
            electricity: BENCHMARKS.electricity - elecSave,
            waste: BENCHMARKS.waste - wasteSave
          },
          reportedVia: Math.random() > 0.5 ? 'voice' : 'sms'
        });
      }
    }
  });
  
  return logs;
};

export const initialLogs = generateHistory(15);

// Add history to mockFamilies
mockFamilies.forEach(f => {
  f.history = initialLogs.filter(l => l.familyId === f.id).sort((a,b) => b.date.localeCompare(a.date));
});

export const initialNudges: Nudge[] = [
  {
    id: "n1",
    area: areas[0],
    message: "North Chawl: Water tanker arriving at 4:00 PM. Please use only designated taps to avoid waste.",
    date: "2026-02-18",
    type: "alert"
  },
  {
    id: "n2",
    area: "All Areas",
    message: "Community Praise: We saved a total of 150 buckets of water yesterday! Excellent job everyone.",
    date: "2026-02-17",
    type: "praise"
  },
  {
    id: "n3",
    area: areas[1],
    message: "Market Lane: Reminder to turn off community corridor lights after 11:00 PM. Every hour saved counts!",
    date: "2026-02-16",
    type: "tip"
  }
];
