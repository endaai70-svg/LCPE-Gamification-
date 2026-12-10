import React, { useState } from 'react';
import { Award, CheckCircle2, Coins, RotateCcw, ShieldCheck, ShoppingBag, Trophy } from 'lucide-react';
import {
  ACHIEVEMENTS,
  UPGRADE_CATALOG,
  calculateRankScore,
  getPlayerLevel,
  useHubStore,
} from '../store/useHubStore';

interface LeaderboardRow {
  name: string;
  revisionXp: number;
  arcadeScore: number;
  rankScore: number;
  note: string;
  isUser?: boolean;
}

const BENCHMARK_PEERS: Omit<LeaderboardRow, 'rankScore'>[] = [
  {
    name: 'Aoife N. (H1 Scholar)',
    revisionXp: 1420,
    arcadeScore: 1180,
    note: 'Balanced revision & arcade mastery',
  },
  {
    name: 'Cian M. (Strand 1 Specialist)',
    revisionXp: 940,
    arcadeScore: 860,
    note: 'Consistent topic sprints',
  },
  {
    name: 'Niamh O. (Prescribed Pro)',
    revisionXp: 680,
    arcadeScore: 540,
    note: 'Topics 9 & 10 focus',
  },
  {
    name: 'Sean K. (Arcade Grinder)',
    revisionXp: 240,
    arcadeScore: 3400,
    note: 'Arcade points capped by low Revision XP',
  },
  {
    name: 'Tadhg B. (Starter)',
    revisionXp: 110,
    arcadeScore: 180,
    note: 'Early revision phase',
  },
];

export const LeaderboardUpgrades: React.FC = () => {
  const { state, setPlayerName, buyUpgrade, resetProgress } = useHubStore();
  const [nameInput, setNameInput] = useState(state.playerName);
  const [confirmReset, setConfirmReset] = useState(false);

  const userRankScore = calculateRankScore(state.revisionXp, state.arcadeScore);
  const levelInfo = getPlayerLevel(state.revisionXp);

  const rows: LeaderboardRow[] = [
    ...BENCHMARK_PEERS.map((p) => ({
      ...p,
      rankScore: calculateRankScore(p.revisionXp, p.arcadeScore),
    })),
    {
      name: state.playerName,
      revisionXp: state.revisionXp,
      arcadeScore: state.arcadeScore,
      rankScore: userRankScore,
      note: `Level ${levelInfo.level}: ${levelInfo.title}`,
      isUser: true,
    },
  ].sort((a, b) => b.rankScore - a.rankScore || b.revisionXp - a.revisionXp);

  return (
    <div className="space-y-8">
      {/* Equipment & Upgrade Shop */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700">
              <ShoppingBag className="h-4 w-4" />
              <span>Arcade Equipment Shop</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Unlock Gear &amp; Power-Ups
            </h2>
            <p className="text-xs text-slate-500">
              Spend earned Coins on gameplay perks. All LCPE syllabus notes and quizzes always remain 100% open.
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-mono tabular-nums">
            Coins Available: <strong className="text-base text-slate-900">{state.coins}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {UPGRADE_CATALOG.map((item) => {
            const owned = state.upgrades[item.id];
            const canBuy = state.coins >= item.cost;
            return (
              <div
                key={item.id}
                className={`rounded-lg border p-4 flex flex-col justify-between space-y-4 ${
                  owned ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">{item.game}</div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">{item.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.effect}</p>
                </div>

                {owned ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Equipped
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => buyUpgrade(item.id)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      canBuy
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'border border-slate-200 bg-white text-slate-400'
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5 text-amber-400" />
                    Unlock ({item.cost} Coins)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Fairness-Protected Leaderboard */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
              <ShieldCheck className="h-4 w-4" />
              <span>Revision-Anchored Rankings</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              LCPE Hub Leaderboard
            </h2>
            <p className="mt-1 text-xs text-slate-600 max-w-2xl">
              <strong>Revision XP</strong> and <strong>Arcade Score</strong> are tracked separately.{' '}
              Overall Rank Score uses{' '}
              <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                Revision XP + 50% of min(Arcade Score, Revision XP)
              </code>{' '}
              so strong gamers cannot top the board without demonstrating LCPE knowledge.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPlayerName(nameInput);
            }}
            className="flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={24}
              aria-label="Your leaderboard display name"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 w-40"
            />
            <button
              type="submit"
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              Save Name
            </button>
          </form>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-3 px-4 font-semibold">Rank</th>
                <th className="py-3 px-4 font-semibold">Student</th>
                <th className="py-3 px-4 font-semibold text-right">Revision XP</th>
                <th className="py-3 px-4 font-semibold text-right">Arcade Score</th>
                <th className="py-3 px-4 font-semibold text-right">Rank Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, idx) => (
                <tr
                  key={row.name + (row.isUser ? '-me' : '')}
                  className={row.isUser ? 'bg-teal-50/70 font-semibold' : 'bg-white'}
                >
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                    {idx === 0 ? (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Trophy className="h-3.5 w-3.5" /> #1
                      </span>
                    ) : (
                      `#${idx + 1}`
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-900">
                      {row.name} {row.isUser ? '(You)' : ''}
                    </div>
                    <div className="text-[11px] font-normal text-slate-500">{row.note}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-800">
                    {row.revisionXp.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-700">
                    {row.arcadeScore.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-slate-900">
                    {row.rankScore.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Achievements */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Revision &amp; Arcade Achievements
            </h2>
            <p className="text-xs text-slate-500">
              {state.achievements.length} of {ACHIEVEMENTS.length} milestones unlocked
            </p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Progress
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = state.achievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-lg border p-3.5 flex items-start gap-3 ${
                  unlocked
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-slate-50/60 opacity-65'
                }`}
              >
                <Award
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    unlocked ? 'text-amber-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">{ach.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-600 leading-relaxed">{ach.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
