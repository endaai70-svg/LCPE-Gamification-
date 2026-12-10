import React, { createContext, useContext, useEffect, useState } from 'react';
import { TOPIC_MAP } from '../data/lcpeData';
import { setSoundMuted, sfx } from '../utils/sound';

export type UpgradeId = 'shipShield' | 'doubleJump' | 'dungeonBlade' | 'atpTank';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  game: string;
  cost: number;
  effect: string;
}

export const UPGRADE_CATALOG: UpgradeDef[] = [
  {
    id: 'shipShield',
    name: 'Reinforced Hull Shield',
    game: 'Orbital Defenders',
    cost: 45,
    effect: 'Start every match with +1 Shield charge and faster Overdrive recharge.',
  },
  {
    id: 'doubleJump',
    name: 'Carbon Sprint Cleats',
    game: 'Peak Platformer',
    cost: 50,
    effect: 'Start with Double Jump permanently equipped across all platformer stages.',
  },
  {
    id: 'dungeonBlade',
    name: 'Mastery Claymore',
    game: 'Strand Labyrinth',
    cost: 55,
    effect: 'Deal +1 extra strike damage on every correct LCPE boss & guardian answer.',
  },
  {
    id: 'atpTank',
    name: 'Glycogen Reserve Pack',
    game: 'Kinetic Sprint',
    cost: 40,
    effect: 'Start with 120 Max Stamina and gain +10 extra Stamina from hydration pickups.',
  },
];

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_rev', title: 'First Revision', desc: 'Answer your first LCPE revision question correctly.' },
  { id: 'streak_5', title: 'Consistent Execution', desc: 'Reach a 5-question accuracy streak.' },
  { id: 'streak_10', title: 'Autonomous Stage', desc: 'Reach a 10-question accuracy streak.' },
  { id: 'prescribed_pro', title: 'Prescribed Ready', desc: 'Answer 6 questions across Prescribed Topics 9 & 10.' },
  { id: 'arcade_entrant', title: 'Token Earned, Token Spent', desc: 'Enter your first arcade game using earned Revision Coins.' },
  { id: 'invader_ace', title: 'Orbital Commander', desc: 'Score 450+ Arcade Points in Orbital Defenders.' },
  { id: 'peak_climber', title: 'Summit Finisher', desc: 'Clear a stage in Peak Platformer.' },
  { id: 'dungeon_slayer', title: 'Labyrinth Victor', desc: 'Defeat a Floor Boss in Strand Labyrinth.' },
  { id: 'sprint_champ', title: 'ATP-PC Finisher', desc: 'Reach 600m+ in Kinetic Sprint.' },
];

export interface TopicMastery {
  correct: number;
  attempts: number;
  notesRead: number;
  flashcardsMastered: number;
}

export interface HubState {
  playerName: string;
  revisionXp: number;
  arcadeScore: number;
  coins: number;
  streak: number;
  bestStreak: number;
  totalRevisionCorrect: number;
  totalRevisionAttempts: number;
  totalInGameCorrect: number;
  totalInGameAttempts: number;
  topicMastery: Record<string, TopicMastery>;
  masteredFlashcardIds: number[];
  completedQaIds: number[];
  readNoteIds: number[];
  upgrades: Record<UpgradeId, boolean>;
  achievements: string[];
  highScores: {
    invaders: number;
    platformer: number;
    dungeon: number;
    sprint: number;
  };
  gamesPlayed: number;
  soundEnabled: boolean;
}

const STORAGE_KEY = 'lcpe_quest_hub_v1';

const DEFAULT_STATE: HubState = {
  playerName: 'Student Athlete',
  revisionXp: 0,
  arcadeScore: 0,
  coins: 60, // Starter coins so new learners can test an arcade game while seeing revision replenish coins
  streak: 0,
  bestStreak: 0,
  totalRevisionCorrect: 0,
  totalRevisionAttempts: 0,
  totalInGameCorrect: 0,
  totalInGameAttempts: 0,
  topicMastery: {},
  masteredFlashcardIds: [],
  completedQaIds: [],
  readNoteIds: [],
  upgrades: {
    shipShield: false,
    doubleJump: false,
    dungeonBlade: false,
    atpTank: false,
  },
  achievements: [],
  highScores: {
    invaders: 0,
    platformer: 0,
    dungeon: 0,
    sprint: 0,
  },
  gamesPlayed: 0,
  soundEnabled: true,
};

export function calculateRankScore(revisionXp: number, arcadeScore: number): number {
  // Arcade score contribution is capped by your Revision XP so pure gamers cannot dominate without LCPE knowledge.
  return revisionXp + Math.round(Math.min(arcadeScore, revisionXp) * 0.5);
}

export function getPlayerLevel(revisionXp: number): { level: number; title: string; nextXp: number; progressPct: number } {
  const tiers = [
    { min: 0, title: 'Cognitive Learner' },
    { min: 120, title: 'Foundation Performer' },
    { min: 300, title: 'Associative Athlete' },
    { min: 600, title: 'Tactical Specialist' },
    { min: 1000, title: 'Autonomous Performer' },
    { min: 1550, title: 'H1 Exam Contender' },
    { min: 2200, title: 'LCPE Grandmaster' },
  ];
  let idx = 0;
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (revisionXp >= tiers[i].min) {
      idx = i;
      break;
    }
  }
  const curr = tiers[idx];
  const next = tiers[idx + 1];
  const nextXp = next ? next.min : curr.min + 800;
  const span = next ? next.min - curr.min : 800;
  const progressPct = next ? Math.min(100, Math.round(((revisionXp - curr.min) / span) * 100)) : 100;
  return { level: idx + 1, title: curr.title, nextXp, progressPct };
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'emerald' | 'amber' | 'rose';
}

interface HubContextValue {
  state: HubState;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: 'emerald' | 'amber' | 'rose') => void;
  setPlayerName: (name: string) => void;
  toggleSound: () => void;
  recordRevisionAnswer: (topic: string, correct: boolean, difficulty?: 'core' | 'extension') => { xpDelta: number; coinsDelta: number };
  recordNoteRead: (noteId: number, topic: string) => boolean;
  recordFlashcardMastered: (flashId: number, topic: string) => boolean;
  recordQaSelfCheck: (qaId: number, topic: string) => boolean;
  spendCoinsForGame: (cost: number) => boolean;
  recordInGameQuestion: (topic: string, correct: boolean, difficulty?: 'core' | 'extension') => { xpDelta: number; coinsDelta: number };
  recordArcadePoints: (
    gameId: 'invaders' | 'platformer' | 'dungeon' | 'sprint',
    points: number,
    opts?: { stageCleared?: boolean; bossDefeated?: boolean; distance?: number }
  ) => void;
  buyUpgrade: (id: UpgradeId) => boolean;
  resetProgress: () => void;
}

const HubContext = createContext<HubContextValue | null>(null);

function checkAchievements(next: HubState): string[] {
  const earned = new Set(next.achievements);
  if (next.totalRevisionCorrect >= 1 || next.totalInGameCorrect >= 1) earned.add('first_rev');
  if (next.bestStreak >= 5) earned.add('streak_5');
  if (next.bestStreak >= 10) earned.add('streak_10');
  const prescCount =
    (next.topicMastery['9']?.correct ?? 0) + (next.topicMastery['10']?.correct ?? 0);
  if (prescCount >= 6) earned.add('prescribed_pro');
  if (next.gamesPlayed >= 1) earned.add('arcade_entrant');
  if (next.highScores.invaders >= 450) earned.add('invader_ace');
  return Array.from(earned);
}

export const HubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<HubState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_STATE,
          ...parsed,
          upgrades: { ...DEFAULT_STATE.upgrades, ...(parsed.upgrades || {}) },
          highScores: { ...DEFAULT_STATE.highScores, ...(parsed.highScores || {}) },
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STATE;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
    setSoundMuted(!state.soundEnabled);
  }, [state]);

  const pushToast = (text: string, tone: 'emerald' | 'amber' | 'rose' = 'emerald') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const setPlayerName = (name: string) => {
    const clean = name.trim().slice(0, 24) || 'Student Athlete';
    setState((prev) => ({ ...prev, playerName: clean }));
  };

  const toggleSound = () => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const recordRevisionAnswer = (
    topic: string,
    correct: boolean,
    difficulty: 'core' | 'extension' = 'core'
  ) => {
    let xpDelta = 0;
    let coinsDelta = 0;

    setState((prev) => {
      const nextStreak = correct ? prev.streak + 1 : 0;
      const nextBest = Math.max(prev.bestStreak, nextStreak);
      const streakBonus = correct ? Math.min(15, Math.floor(nextStreak / 2) * 3) : 0;
      const diffBonus = difficulty === 'extension' ? 8 : 0;
      xpDelta = correct ? 24 + diffBonus + streakBonus : 4; // small effort credit only on miss
      coinsDelta = correct ? 14 + (difficulty === 'extension' ? 4 : 0) + Math.min(6, Math.floor(nextStreak / 3) * 2) : 0;

      const prevTM = prev.topicMastery[topic] ?? {
        correct: 0,
        attempts: 0,
        notesRead: 0,
        flashcardsMastered: 0,
      };

      const draft: HubState = {
        ...prev,
        revisionXp: prev.revisionXp + xpDelta,
        coins: prev.coins + coinsDelta,
        streak: nextStreak,
        bestStreak: nextBest,
        totalRevisionCorrect: prev.totalRevisionCorrect + (correct ? 1 : 0),
        totalRevisionAttempts: prev.totalRevisionAttempts + 1,
        topicMastery: {
          ...prev.topicMastery,
          [topic]: {
            ...prevTM,
            correct: prevTM.correct + (correct ? 1 : 0),
            attempts: prevTM.attempts + 1,
          },
        },
      };
      draft.achievements = checkAchievements(draft);
      return draft;
    });

    if (correct) {
      sfx.correct();
    } else {
      sfx.wrong();
    }
    return { xpDelta, coinsDelta };
  };

  const recordNoteRead = (noteId: number, topic: string): boolean => {
    if (state.readNoteIds.includes(noteId)) return false;
    setState((prev) => {
      if (prev.readNoteIds.includes(noteId)) return prev;
      const prevTM = prev.topicMastery[topic] ?? {
        correct: 0,
        attempts: 0,
        notesRead: 0,
        flashcardsMastered: 0,
      };
      const draft: HubState = {
        ...prev,
        revisionXp: prev.revisionXp + 10,
        coins: prev.coins + 5,
        readNoteIds: [...prev.readNoteIds, noteId],
        topicMastery: {
          ...prev.topicMastery,
          [topic]: {
            ...prevTM,
            notesRead: prevTM.notesRead + 1,
          },
        },
      };
      draft.achievements = checkAchievements(draft);
      return draft;
    });
    sfx.coin();
    pushToast('+10 Revision XP · +5 Coins for studying notes', 'emerald');
    return true;
  };

  const recordFlashcardMastered = (flashId: number, topic: string): boolean => {
    if (state.masteredFlashcardIds.includes(flashId)) return false;
    setState((prev) => {
      if (prev.masteredFlashcardIds.includes(flashId)) return prev;
      const prevTM = prev.topicMastery[topic] ?? {
        correct: 0,
        attempts: 0,
        notesRead: 0,
        flashcardsMastered: 0,
      };
      const draft: HubState = {
        ...prev,
        revisionXp: prev.revisionXp + 16,
        coins: prev.coins + 9,
        masteredFlashcardIds: [...prev.masteredFlashcardIds, flashId],
        topicMastery: {
          ...prev.topicMastery,
          [topic]: {
            ...prevTM,
            flashcardsMastered: prevTM.flashcardsMastered + 1,
          },
        },
      };
      draft.achievements = checkAchievements(draft);
      return draft;
    });
    sfx.correct();
    pushToast('+16 Revision XP · +9 Coins · Flashcard mastered', 'emerald');
    return true;
  };

  const recordQaSelfCheck = (qaId: number, topic: string): boolean => {
    if (state.completedQaIds.includes(qaId)) return false;
    setState((prev) => {
      if (prev.completedQaIds.includes(qaId)) return prev;
      const prevTM = prev.topicMastery[topic] ?? {
        correct: 0,
        attempts: 0,
        notesRead: 0,
        flashcardsMastered: 0,
      };
      const draft: HubState = {
        ...prev,
        revisionXp: prev.revisionXp + 24,
        coins: prev.coins + 12,
        completedQaIds: [...prev.completedQaIds, qaId],
        topicMastery: {
          ...prev.topicMastery,
          [topic]: {
            ...prevTM,
            correct: prevTM.correct + 1,
            attempts: prevTM.attempts + 1,
          },
        },
      };
      draft.achievements = checkAchievements(draft);
      return draft;
    });
    sfx.correct();
    pushToast('+24 Revision XP · +12 Coins · Exam Q&A checked', 'emerald');
    return true;
  };

  const spendCoinsForGame = (cost: number): boolean => {
    if (state.coins < cost) {
      pushToast(`Need ${cost - state.coins} more Coins from Revision to enter.`, 'rose');
      sfx.wrong();
      return false;
    }
    setState((prev) => {
      const draft: HubState = {
        ...prev,
        coins: prev.coins - cost,
        gamesPlayed: prev.gamesPlayed + 1,
      };
      draft.achievements = checkAchievements(draft);
      return draft;
    });
    sfx.coin();
    return true;
  };

  const recordInGameQuestion = (
    topic: string,
    correct: boolean,
    difficulty: 'core' | 'extension' = 'core'
  ) => {
    const xpDelta = correct ? (difficulty === 'extension' ? 24 : 18) : 0;
    const coinsDelta = correct ? (difficulty === 'extension' ? 8 : 5) : 0;

    setState((prev) => {
      const nextStreak = correct ? prev.streak + 1 : 0;
      const nextBest = Math.max(prev.bestStreak, nextStreak);
      const prevTM = prev.topicMastery[topic] ?? {
        correct: 0,
        attempts: 0,
        notesRead: 0,
        flashcardsMastered: 0,
      };
      const draft: HubState = {
        ...prev,
        revisionXp: prev.revisionXp + xpDelta,
        coins: prev.coins + coinsDelta,
        streak: nextStreak,
        bestStreak: nextBest,
        totalInGameCorrect: prev.totalInGameCorrect + (correct ? 1 : 0),
        totalInGameAttempts: prev.totalInGameAttempts + 1,
        topicMastery: {
          ...prev.topicMastery,
          [topic]: {
            ...prevTM,
            correct: prevTM.correct + (correct ? 1 : 0),
            attempts: prevTM.attempts + 1,
          },
        },
      };
      draft.achievements = checkAchievements(draft);
      return draft;
    });

    if (correct) {
      sfx.correct();
    } else {
      sfx.wrong();
    }
    return { xpDelta, coinsDelta };
  };

  const recordArcadePoints = (
    gameId: 'invaders' | 'platformer' | 'dungeon' | 'sprint',
    points: number,
    opts?: { stageCleared?: boolean; bossDefeated?: boolean; distance?: number }
  ) => {
    if (points <= 0 && !opts?.stageCleared && !opts?.bossDefeated) return;
    setState((prev) => {
      const prevBest = prev.highScores[gameId] || 0;
      const bonusCoins = (opts?.stageCleared ? 10 : 0) + (opts?.bossDefeated ? 15 : 0);
      const earnedSet = new Set(prev.achievements);
      if (opts?.stageCleared && gameId === 'platformer') earnedSet.add('peak_climber');
      if (opts?.bossDefeated && gameId === 'dungeon') earnedSet.add('dungeon_slayer');
      if ((opts?.distance ?? 0) >= 600 && gameId === 'sprint') earnedSet.add('sprint_champ');

      const draft: HubState = {
        ...prev,
        arcadeScore: prev.arcadeScore + points,
        coins: prev.coins + bonusCoins,
        highScores: {
          ...prev.highScores,
          [gameId]: Math.max(prevBest, points),
        },
        achievements: Array.from(earnedSet),
      };
      draft.achievements = checkAchievements(draft);
      return draft;
    });
  };

  const buyUpgrade = (id: UpgradeId): boolean => {
    const def = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!def) return false;
    if (state.upgrades[id]) {
      pushToast('Upgrade already owned.', 'amber');
      return false;
    }
    if (state.coins < def.cost) {
      pushToast(`Need ${def.cost - state.coins} more Coins to unlock ${def.name}.`, 'rose');
      sfx.wrong();
      return false;
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - def.cost,
      upgrades: {
        ...prev.upgrades,
        [id]: true,
      },
    }));
    sfx.unlock();
    pushToast(`Equipped ${def.name} for ${def.game}`, 'emerald');
    return true;
  };

  const resetProgress = () => {
    setState(DEFAULT_STATE);
    pushToast('Progress reset to starter bank.', 'amber');
  };

  return (
    <HubContext.Provider
      value={{
        state,
        toasts,
        pushToast,
        setPlayerName,
        toggleSound,
        recordRevisionAnswer,
        recordNoteRead,
        recordFlashcardMastered,
        recordQaSelfCheck,
        spendCoinsForGame,
        recordInGameQuestion,
        recordArcadePoints,
        buyUpgrade,
        resetProgress,
      }}
    >
      {children}
    </HubContext.Provider>
  );
};

export function useHubStore() {
  const ctx = useContext(HubContext);
  if (!ctx) throw new Error('useHubStore must be used inside HubProvider');
  return ctx;
}

export function getTopicAccuracyPct(mastery?: TopicMastery): number {
  if (!mastery || mastery.attempts === 0) return 0;
  return Math.round((mastery.correct / mastery.attempts) * 100);
}

export function getSuggestedTopicIds(masteryMap: Record<string, TopicMastery>): string[] {
  // Prioritise prescribed topics 9 & 10 or lowest-attempt topics
  const keys = Object.keys(TOPIC_MAP);
  return [...keys]
    .sort((a, b) => {
      const ma = masteryMap[a]?.correct ?? 0;
      const mb = masteryMap[b]?.correct ?? 0;
      if (ma !== mb) return ma - mb;
      const pa = TOPIC_MAP[a]?.prescribed ? -1 : 0;
      const pb = TOPIC_MAP[b]?.prescribed ? -1 : 0;
      return pa - pb;
    })
    .slice(0, 3);
}
