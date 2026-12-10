import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Coins,
  Flame,
  Gamepad2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { TOPIC_MAP, TOPICS } from '../data/lcpeData';
import {
  calculateRankScore,
  getPlayerLevel,
  getSuggestedTopicIds,
  getTopicAccuracyPct,
  useHubStore,
} from '../store/useHubStore';

export type ActiveTab = 'overview' | 'revise' | 'arcade' | 'leaderboard';

interface OverviewDashboardProps {
  onNavigate: (tab: ActiveTab, opts?: { topicId?: string; reviseMode?: 'quiz' | 'library' }) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ onNavigate }) => {
  const { state } = useHubStore();
  const levelInfo = getPlayerLevel(state.revisionXp);
  const rankScore = calculateRankScore(state.revisionXp, state.arcadeScore);
  const suggestedTopics = getSuggestedTopicIds(state.topicMastery);

  const accuracy =
    state.totalRevisionAttempts + state.totalInGameAttempts > 0
      ? Math.round(
          ((state.totalRevisionCorrect + state.totalInGameCorrect) /
            (state.totalRevisionAttempts + state.totalInGameAttempts)) *
            100
        )
      : 0;

  return (
    <div className="space-y-8">
      {/* Hero Summary Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
              <span>Leaving Certificate Physical Education</span>
              <span className="text-slate-300">·</span>
              <span>Level {levelInfo.level}: {levelInfo.title}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Revise LCPE concepts, earn coins, and unlock playable arcade worlds
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every arcade entry is powered by your revision. Answer questions in the Revision Hub to build your{' '}
              <span className="font-semibold text-slate-900">Revision XP</span> and{' '}
              <span className="font-semibold text-amber-700">Arcade Coins</span>, then solve LCPE barriers during
              gameplay to fire overdrive weapons, unlock gates, and defeat multi-topic bosses.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('revise', { reviseMode: 'quiz' })}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
                Earn Coins in Revision
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('arcade')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gamepad2 className="h-4 w-4 text-blue-600" />
                Enter Arcade ({state.coins} Coins)
              </button>
            </div>
          </div>

          {/* Separated Score Breakdown Panel */}
          <div className="grid grid-cols-2 gap-3 sm:min-w-[330px]">
            <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-teal-800">
                <span>Revision XP</span>
                <ShieldCheck className="h-4 w-4 text-teal-700" />
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {state.revisionXp.toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-teal-800/80">Governs leaderboard rank</div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-amber-800">
                <span>Spendable Coins</span>
                <Coins className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {state.coins.toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-amber-800/80">Entry fees &amp; gear</div>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-blue-800">
                <span>Arcade Score</span>
                <Gamepad2 className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {state.arcadeScore.toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-blue-800/80">Gameplay points</div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span>Rank Score</span>
                <Trophy className="h-4 w-4 text-slate-700" />
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {rankScore.toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Accuracy: {accuracy}% · Streak {state.streak}
              </div>
            </div>
          </div>
        </div>

        {/* Level Progress Strip */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
            <span>
              Progression toward <strong className="text-slate-900">Level {levelInfo.level + 1}</strong>
            </span>
            <span className="font-mono tabular-nums">
              {state.revisionXp} / {levelInfo.nextXp} Revision XP
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* The Learning-to-Gaming Cycle */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {[
          {
            step: '1. Revise Curriculum',
            desc: 'Browse all 17 LCPE topics, flashcards, mnemonics, and past exam Q&As freely.',
            icon: BookOpen,
            accent: 'text-teal-700',
          },
          {
            step: '2. Earn Coins & XP',
            desc: 'Complete 5-question topic sprints and definition drills (+50–90 Coins per sprint).',
            icon: Coins,
            accent: 'text-amber-600',
          },
          {
            step: '3. Answer Inside Games',
            desc: 'Spend Coins to play 4 arcade & adventure worlds where LCPE questions unlock doors, fire lasers, and defeat bosses.',
            icon: Zap,
            accent: 'text-blue-600',
          },
          {
            step: '4. Fair Leaderboard',
            desc: 'Revision XP and Arcade Score stay separate—arcade points cannot outrank revision mastery.',
            icon: Trophy,
            accent: 'text-slate-800',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Icon className={`h-4 w-4 ${item.accent}`} />
                <span>{item.step}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Recommended Next Topics & Prescribed Priority */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Recommended Revision Targets
              </h2>
              <p className="text-xs text-slate-500">
                Prioritising prescribed topics (9 &amp; 10) and topics with the lowest quiz coverage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('revise', { reviseMode: 'library' })}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse full syllabus →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {suggestedTopics.map((tid) => {
              const info = TOPIC_MAP[tid];
              const m = state.topicMastery[tid];
              const acc = getTopicAccuracyPct(m);
              return (
                <div
                  key={tid}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Strand {info.strand}
                      {info.prescribed ? ' · Prescribed Exam Focus' : ''}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                      {info.label}
                    </h3>
                    <div className="mt-2 text-xs text-slate-600 tabular-nums">
                      {m?.correct ?? 0} correct · {acc}% accuracy
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('revise', { topicId: tid, reviseMode: 'quiz' })}
                      className="flex-1 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer"
                    >
                      Quick Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('revise', { topicId: tid, reviseMode: 'library' })}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Notes
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Arcade Preview Card */}
        <div className="rounded-xl border border-slate-200 bg-slate-900 p-6 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>4 Playable Worlds Ready</span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold">
              Arcade &amp; Adventure Hub
            </h2>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              Entry fees start at <span className="font-mono font-bold text-amber-300">25 Coins</span>.
              Answer LCPE questions mid-combat to activate shields, open locked gates, and break boss barriers.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-200">
              <li className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span>Orbital Defenders (Space Shooter)</span>
                <span className="font-mono text-amber-300">25 Coins</span>
              </li>
              <li className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span>Peak Platformer (3 Stages)</span>
                <span className="font-mono text-amber-300">30 Coins</span>
              </li>
              <li className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span>Strand Labyrinth (Dungeon RPG)</span>
                <span className="font-mono text-amber-300">35 Coins</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Kinetic Sprint (Energy Track)</span>
                <span className="font-mono text-amber-300">25 Coins</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('arcade')}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Gamepad2 className="h-4 w-4" />
            Launch Arcade Hub
          </button>
        </div>
      </section>

      {/* Full Syllabus Coverage Snapshot */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              17 LCPE Topic Mastery Overview
            </h2>
            <p className="text-xs text-slate-500">
              Click any topic to jump directly to revision drills or full syllabus notes.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Flame className="h-4 w-4 text-amber-500" />
            <span>Best Streak: <strong className="font-mono text-slate-900">{state.bestStreak}</strong></span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((topic) => {
            const m = state.topicMastery[topic.id];
            const solved = m?.correct ?? 0;
            const attempts = m?.attempts ?? 0;
            const pct = Math.min(100, solved * 15);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onNavigate('revise', { topicId: topic.id, reviseMode: 'quiz' })}
                className="text-left rounded-lg border border-slate-200 p-3 hover:border-teal-500 hover:bg-teal-50/30 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 truncate">{topic.label}</span>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0 tabular-nums">
                    {solved}/{attempts}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Strand {topic.strand}
                  {topic.prescribed ? ' · Prescribed' : ''}
                  {m?.notesRead ? ` · ${m.notesRead} notes` : ''}
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
