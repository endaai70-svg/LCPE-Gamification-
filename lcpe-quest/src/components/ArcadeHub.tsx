import React, { useState } from 'react';
import { BookOpen, Coins, Compass, Flame, Gamepad2, Rocket, ShieldCheck, Trophy } from 'lucide-react';
import { useHubStore } from '../store/useHubStore';
import { DungeonGame } from './games/DungeonGame';
import { PlatformerGame } from './games/PlatformerGame';
import { SpaceInvadersGame } from './games/SpaceInvadersGame';
import { SprintChallengeGame } from './games/SprintChallengeGame';

type GameId = 'invaders' | 'platformer' | 'dungeon' | 'sprint';

interface ArcadeHubProps {
  onGoToRevision: () => void;
}

const GAMES: {
  id: GameId;
  title: string;
  genre: string;
  cost: number;
  topics: string;
  mechanic: string;
  upgradeKey: 'shipShield' | 'doubleJump' | 'dungeonBlade' | 'atpTank';
  upgradeName: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'invaders',
    title: 'Orbital Defenders',
    genre: 'Space Invaders Arcade Shooter',
    cost: 25,
    topics: 'All 17 LCPE Topics · Scaling OL → HL Waves',
    mechanic:
      'Dodge plasma fire and blast formations. Answer LCPE questions to unleash Overdrive Lasers, repair Shields, and shatter Boss barriers.',
    upgradeKey: 'shipShield',
    upgradeName: 'Reinforced Hull Shield',
    icon: Rocket,
  },
  {
    id: 'platformer',
    title: 'Peak Platformer',
    genre: 'Side-Scrolling Adventure (3 Stages)',
    cost: 30,
    topics: 'Stage 1 (I–1B) · Stage 2 (2A–3C) · Stage 3 (4–10)',
    mechanic:
      'Run, jump, stomp drones, and collect medallions. Solve topic questions at Locked Gates to extend drawbridges, unlock Double Jump, and defeat Guardians.',
    upgradeKey: 'doubleJump',
    upgradeName: 'Carbon Sprint Cleats',
    icon: Compass,
  },
  {
    id: 'dungeon',
    title: 'Strand Labyrinth',
    genre: 'Dungeon Quest RPG (2 Floors)',
    cost: 35,
    topics: 'Floor 1 (Strand 1) · Floor 2 (Strand 2 + Prescribed)',
    mechanic:
      'Explore locked vaults, open supply chests for keys, heal at shrines, and defeat patrolling foes and multi-topic Floor Bosses with LCPE strikes.',
    upgradeKey: 'dungeonBlade',
    upgradeName: 'Mastery Claymore',
    icon: ShieldCheck,
  },
  {
    id: 'sprint',
    title: 'Kinetic Sprint',
    genre: 'Stadium Track Survival Runner',
    cost: 25,
    topics: 'Energy Systems, Training, Nutrition & Prescribed',
    mechanic:
      'Switch lanes, hurdle barriers, and collect ATP & H2O pickups. Pass Surge Gates by answering LCPE questions for invincible ATP-PC Turbo Dashes.',
    upgradeKey: 'atpTank',
    upgradeName: 'Glycogen Reserve Pack',
    icon: Flame,
  },
];

export const ArcadeHub: React.FC<ArcadeHubProps> = ({ onGoToRevision }) => {
  const { state, spendCoinsForGame } = useHubStore();
  const [activeGame, setActiveGame] = useState<GameId | null>(null);

  const handleEnterGame = (id: GameId, cost: number) => {
    if (spendCoinsForGame(cost)) {
      setActiveGame(id);
    }
  };

  if (activeGame === 'invaders') return <SpaceInvadersGame onExit={() => setActiveGame(null)} />;
  if (activeGame === 'platformer') return <PlatformerGame onExit={() => setActiveGame(null)} />;
  if (activeGame === 'dungeon') return <DungeonGame onExit={() => setActiveGame(null)} />;
  if (activeGame === 'sprint') return <SprintChallengeGame onExit={() => setActiveGame(null)} />;

  return (
    <div className="space-y-6">
      {/* Header Balance Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Playable Arcade &amp; Adventure Hub
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Spend Coins earned from LCPE revision to enter a game. Correct answers during gameplay earn additional{' '}
            <strong className="text-teal-700">Revision XP</strong> and <strong className="text-amber-700">Coins</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs">
            <span className="text-amber-800 font-medium">Available Coins: </span>
            <strong className="font-mono text-base text-slate-900 tabular-nums">{state.coins}</strong>
          </div>
          <button
            type="button"
            onClick={onGoToRevision}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" />
            Earn More Coins
          </button>
        </div>
      </div>

      {/* Game Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {GAMES.map((game) => {
          const Icon = game.icon;
          const canAfford = state.coins >= game.cost;
          const best = state.highScores[game.id] || 0;
          const hasUpgrade = state.upgrades[game.upgradeKey];

          return (
            <article
              key={game.id}
              className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">{game.title}</h2>
                      <div className="text-xs font-medium text-slate-500">{game.genre}</div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-xs text-slate-500">Entry Cost</div>
                    <div className="text-sm font-bold text-amber-700 inline-flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" />
                      {game.cost}
                    </div>
                  </div>
                </div>

                <div className="text-xs font-semibold text-teal-800">{game.topics}</div>

                <p className="text-sm text-slate-600 leading-relaxed">{game.mechanic}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="h-3.5 w-3.5 text-slate-400" />
                    Best Score: <strong className="font-mono text-slate-800">{best}</strong>
                  </span>
                  <span>
                    Upgrade:{' '}
                    <strong className={hasUpgrade ? 'text-emerald-700' : 'text-slate-600'}>
                      {game.upgradeName} ({hasUpgrade ? 'Equipped' : 'Shop'})
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                {canAfford ? (
                  <button
                    type="button"
                    onClick={() => handleEnterGame(game.id, game.cost)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Gamepad2 className="h-4 w-4 text-amber-400" />
                    Pay {game.cost} Coins &amp; Play
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onGoToRevision}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-teal-700 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4" />
                    Need {game.cost - state.coins} Coins — Revise Now
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
