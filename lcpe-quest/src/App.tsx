import React, { useState } from 'react';
import { BookOpen, Coins, Gamepad2, LayoutDashboard, Trophy, Volume2, VolumeX } from 'lucide-react';
import { ArcadeHub } from './components/ArcadeHub';
import { LeaderboardUpgrades } from './components/LeaderboardUpgrades';
import { ActiveTab, OverviewDashboard } from './components/OverviewDashboard';
import { RevisionHub } from './components/RevisionHub';
import { HubProvider, useHubStore } from './store/useHubStore';

const AppShell: React.FC = () => {
  const { state, toasts, toggleSound } = useHubStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [reviseTopic, setReviseTopic] = useState<string | undefined>(undefined);
  const [reviseMode, setReviseMode] = useState<'quiz' | 'library'>('quiz');
  const [reviseKey, setReviseKey] = useState(0);

  const handleNavigate = (
    tab: ActiveTab,
    opts?: { topicId?: string; reviseMode?: 'quiz' | 'library' }
  ) => {
    if (tab === 'revise') {
      setReviseTopic(opts?.topicId);
      setReviseMode(opts?.reviseMode || 'quiz');
      setReviseKey((k) => k + 1);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      {/* Top Bar Contract: Brand wordmark — 4 nav tabs — balance + primary action */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white font-display font-extrabold text-sm">
              LQ
            </span>
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              LCPE Quest
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
            {(
              [
                ['overview', 'Overview', LayoutDashboard],
                ['revise', 'Revise', BookOpen],
                ['arcade', 'Arcade', Gamepad2],
                ['leaderboard', 'Ranks & Gear', Trophy],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-700 font-bold" title="Spendable Arcade Coins">
                <Coins className="h-3.5 w-3.5 text-amber-600" />
                {state.coins}
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-teal-800 font-bold" title="Revision XP">
                {state.revisionXp} XP
              </span>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={state.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              {state.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate(activeTab === 'arcade' ? 'revise' : 'arcade')}
              className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeTab === 'arcade' ? 'Earn Coins' : 'Play Arcade'}
            </button>
          </div>
        </div>

        {/* Mobile Bottom-of-Header Nav Strip */}
        <div className="flex md:hidden border-t border-slate-100 bg-white px-2 py-1.5 justify-around">
          {(
            [
              ['overview', 'Overview', LayoutDashboard],
              ['revise', 'Revise', BookOpen],
              ['arcade', 'Arcade', Gamepad2],
              ['leaderboard', 'Ranks', Trophy],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'overview' && <OverviewDashboard onNavigate={handleNavigate} />}
        {activeTab === 'revise' && (
          <RevisionHub
            key={reviseKey}
            initialTopicId={reviseTopic}
            initialMode={reviseMode}
            onGoToArcade={() => handleNavigate('arcade')}
          />
        )}
        {activeTab === 'arcade' && <ArcadeHub onGoToRevision={() => handleNavigate('revise', { reviseMode: 'quiz' })} />}
        {activeTab === 'leaderboard' && <LeaderboardUpgrades />}
      </main>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${
                t.tone === 'emerald'
                  ? 'border-emerald-300 bg-emerald-950 text-emerald-100'
                  : t.tone === 'rose'
                    ? 'border-rose-400 bg-rose-950 text-rose-100'
                    : 'border-amber-300 bg-slate-900 text-amber-200'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <HubProvider>
      <AppShell />
    </HubProvider>
  );
}
