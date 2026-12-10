import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, KeyRound, RotateCcw, Shield, Sword } from 'lucide-react';
import { pickSingleQuestion } from '../../data/lcpeQuestions';
import { useHubStore } from '../../store/useHubStore';
import { sfx } from '../../utils/sound';
import { GameChallengePrompt, InGameQuestionModal } from './InGameQuestionModal';

interface DungeonGameProps {
  onExit: () => void;
}

type TileType = 'floor' | 'wall' | 'door' | 'chest' | 'shrine' | 'guardian' | 'boss' | 'stairs';

interface DungeonFloor {
  name: string;
  topics: string[];
  grid: TileType[][];
  playerStart: { x: number; y: number };
  bossHp: number;
  bossMaxHp: number;
}

const COLS = 13;
const ROWS = 9;
const TILE = 48;

function buildFloors(): DungeonFloor[] {
  const parse = (rows: string[]): TileType[][] =>
    rows.map((r) =>
      r.split('').map((ch): TileType => {
        if (ch === '#') return 'wall';
        if (ch === 'D') return 'door';
        if (ch === 'C') return 'chest';
        if (ch === 'S') return 'shrine';
        if (ch === 'G') return 'guardian';
        if (ch === 'B') return 'boss';
        if (ch === 'E') return 'stairs';
        return 'floor';
      })
    );

  return [
    {
      name: 'Floor 1: Strand 1 Vault (Anatomy, Biomechanics & Training)',
      topics: ['I', '1A', '1B', '2A', '2B', '2C', '2D'],
      playerStart: { x: 1, y: 4 },
      bossHp: 3,
      bossMaxHp: 3,
      grid: parse([
        '#############',
        '#C..#...G..C#',
        '#...#.......#',
        '#..##D###D###',
        '#...........#',
        '#..##.###.###',
        '#S..#..G..B.#',
        '#...D.....E.#',
        '#############',
      ]),
    },
    {
      name: 'Floor 2: Strand 2 & Prescribed Citadel (Topics 3A–10)',
      topics: ['3A', '3B', '3C', '4', '5', '6', '7', '8', '9', '10'],
      playerStart: { x: 1, y: 4 },
      bossHp: 4,
      bossMaxHp: 4,
      grid: parse([
        '#############',
        '#C..G..#...C#',
        '#......D....#',
        '###D####....#',
        '#......S....#',
        '###.####D####',
        '#C..#..G....#',
        '#...#....B.E#',
        '#############',
      ]),
    },
  ];
}

export const DungeonGame: React.FC<DungeonGameProps> = ({ onExit }) => {
  const { state, recordArcadePoints } = useHubStore();
  const hasBlade = state.upgrades.dungeonBlade;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'PLAYING' | 'VICTORY' | 'GAME_OVER'>('PLAYING');
  const [hud, setHud] = useState({
    floor: 1,
    hp: 5,
    maxHp: 5,
    keys: 0,
    atk: hasBlade ? 2 : 1,
    score: 0,
    bossHp: 3,
  });

  const [activeChallenge, setActiveChallenge] = useState<{
    tx: number;
    ty: number;
    tile: TileType;
    prompt: GameChallengePrompt;
  } | null>(null);

  const simRef = useRef({
    floors: buildFloors(),
    floorIdx: 0,
    px: 1,
    py: 4,
    hp: 5,
    maxHp: 5,
    keys: 0,
    atk: hasBlade ? 2 : 1,
    score: 0,
    usedIds: [] as string[],
    stairsOpen: false,
  });

  const syncHud = () => {
    const s = simRef.current;
    const fl = s.floors[s.floorIdx];
    setHud({
      floor: s.floorIdx + 1,
      hp: s.hp,
      maxHp: s.maxHp,
      keys: s.keys,
      atk: s.atk,
      score: s.score,
      bossHp: fl.bossHp,
    });
  };

  const resetDungeon = () => {
    const s = simRef.current;
    s.floors = buildFloors();
    s.floorIdx = 0;
    s.px = 1;
    s.py = 4;
    s.hp = 5;
    s.maxHp = 5;
    s.keys = 0;
    s.atk = hasBlade ? 2 : 1;
    s.score = 0;
    s.usedIds = [];
    s.stairsOpen = false;
    setActiveChallenge(null);
    setPhase('PLAYING');
    syncHud();
  };

  const tryMove = (dx: number, dy: number) => {
    if (phase !== 'PLAYING' || activeChallenge) return;
    const s = simRef.current;
    const fl = s.floors[s.floorIdx];
    const nx = s.px + dx;
    const ny = s.py + dy;
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;
    const tile = fl.grid[ny][nx];

    if (tile === 'wall') return;

    if (tile === 'floor') {
      s.px = nx;
      s.py = ny;
      return;
    }

    if (tile === 'stairs') {
      if (!s.stairsOpen) {
        // Must defeat floor boss first!
        return;
      }
      if (s.floorIdx + 1 < s.floors.length) {
        s.floorIdx += 1;
        s.px = s.floors[s.floorIdx].playerStart.x;
        s.py = s.floors[s.floorIdx].playerStart.y;
        s.stairsOpen = false;
        s.score += 120;
        recordArcadePoints('dungeon', 120);
        sfx.unlock();
        syncHud();
      } else {
        s.score += 200;
        recordArcadePoints('dungeon', 200, { bossDefeated: true });
        sfx.unlock();
        setPhase('VICTORY');
      }
      return;
    }

    if (tile === 'shrine') {
      fl.grid[ny][nx] = 'floor';
      s.hp = Math.min(s.maxHp, s.hp + 2);
      s.px = nx;
      s.py = ny;
      sfx.coin();
      syncHud();
      return;
    }

    if (tile === 'door' && s.keys > 0) {
      s.keys -= 1;
      fl.grid[ny][nx] = 'floor';
      s.px = nx;
      s.py = ny;
      s.score += 40;
      recordArcadePoints('dungeon', 40);
      sfx.unlock();
      syncHud();
      return;
    }

    // Trigger LCPE Question Challenge for Chest, Locked Door (without key), Guardian, or Boss!
    const diff = tile === 'boss' || s.floorIdx === 1 ? 'extension' : 'core';
    const q = pickSingleQuestion({
      topics: tile === 'boss' ? undefined : fl.topics,
      difficulty: diff,
      excludeIds: s.usedIds,
    });
    s.usedIds.push(q.id);

    const meta: Record<string, { title: string; rewardText: string; penaltyText: string }> = {
      door: {
        title: 'Sealed Iron Door',
        rewardText: 'Unlocks Door immediately & awards +45 Arcade Pts',
        penaltyText: 'Security ward zaps you (-1 HP)',
      },
      chest: {
        title: 'Locked Supply Chest',
        rewardText: 'Collects Dungeon Key + Weapon/HP Boost (+65 Pts)',
        penaltyText: 'Chest stays locked & trap springs (-1 HP)',
      },
      guardian: {
        title: 'Labyrinth Sentinel',
        rewardText: 'Defeats Sentinel & drops +80 Arcade Pts + 1 Key',
        penaltyText: 'Sentinel counter-attacks (-1 HP)',
      },
      boss: {
        title: `Floor ${s.floorIdx + 1} Boss Battle`,
        rewardText: `Deals ${s.atk} Strike Damage (Boss HP: ${fl.bossHp}/${fl.bossMaxHp})`,
        penaltyText: 'Boss strikes back (-1 HP)',
      },
    };

    const info = meta[tile];
    setActiveChallenge({
      tx: nx,
      ty: ny,
      tile,
      prompt: {
        ...info,
        progressLabel:
          tile === 'boss' ? `Boss HP ${fl.bossHp}/${fl.bossMaxHp}` : undefined,
        question: q,
      },
    });
  };

  const handleResolve = (correct: boolean) => {
    if (!activeChallenge) return;
    const s = simRef.current;
    const fl = s.floors[s.floorIdx];
    const { tx, ty, tile } = activeChallenge;
    setActiveChallenge(null);

    if (correct) {
      if (tile === 'door') {
        fl.grid[ty][tx] = 'floor';
        s.px = tx;
        s.py = ty;
        s.score += 45;
        recordArcadePoints('dungeon', 45);
      } else if (tile === 'chest') {
        fl.grid[ty][tx] = 'floor';
        s.px = tx;
        s.py = ty;
        s.keys += 1;
        s.hp = Math.min(s.maxHp, s.hp + 1);
        s.score += 65;
        recordArcadePoints('dungeon', 65);
      } else if (tile === 'guardian') {
        fl.grid[ty][tx] = 'floor';
        s.px = tx;
        s.py = ty;
        s.keys += 1;
        s.score += 80;
        recordArcadePoints('dungeon', 80);
      } else if (tile === 'boss') {
        fl.bossHp = Math.max(0, fl.bossHp - s.atk);
        s.score += 95;
        recordArcadePoints('dungeon', 95);
        if (fl.bossHp <= 0) {
          fl.grid[ty][tx] = 'floor';
          s.stairsOpen = true;
          recordArcadePoints('dungeon', 100, { bossDefeated: true });
        }
      }
      sfx.unlock();
    } else {
      s.hp -= 1;
      if (s.hp <= 0) {
        setPhase('GAME_OVER');
      }
    }
    syncHud();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeChallenge || phase !== 'PLAYING') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        tryMove(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        tryMove(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        tryMove(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        tryMove(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    let rafId = 0;
    const render = () => {
      const ctx = canvasRef.current?.getContext('2d');
      const s = simRef.current;
      const fl = s.floors[s.floorIdx];

      if (ctx) {
        ctx.fillStyle = '#090D16';
        ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);

        for (let y = 0; y < ROWS; y++) {
          for (let x = 0; x < COLS; x++) {
            const tile = fl.grid[y][x];
            const rx = x * TILE;
            const ry = y * TILE;

            // Base floor
            ctx.fillStyle = (x + y) % 2 === 0 ? '#111827' : '#161F30';
            ctx.fillRect(rx, ry, TILE, TILE);

            if (tile === 'wall') {
              ctx.fillStyle = '#334155';
              ctx.fillRect(rx + 2, ry + 2, TILE - 4, TILE - 4);
              ctx.fillStyle = '#475569';
              ctx.fillRect(rx + 2, ry + 2, TILE - 4, 6);
            } else if (tile === 'door') {
              ctx.fillStyle = '#92400E';
              ctx.fillRect(rx + 6, ry + 6, TILE - 12, TILE - 12);
              ctx.strokeStyle = '#F59E0B';
              ctx.lineWidth = 2;
              ctx.strokeRect(rx + 8, ry + 8, TILE - 16, TILE - 16);
              ctx.fillStyle = '#FDE68A';
              ctx.font = 'bold 10px JetBrains Mono, monospace';
              ctx.textAlign = 'center';
              ctx.fillText('DOOR', rx + TILE / 2, ry + TILE / 2 + 4);
            } else if (tile === 'chest') {
              ctx.fillStyle = '#D97706';
              ctx.fillRect(rx + 10, ry + 14, TILE - 20, TILE - 22);
              ctx.fillStyle = '#FDE047';
              ctx.fillRect(rx + 20, ry + 22, 8, 6);
            } else if (tile === 'shrine') {
              ctx.fillStyle = '#059669';
              ctx.beginPath();
              ctx.arc(rx + TILE / 2, ry + TILE / 2, 13, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ECFDF5';
              ctx.font = 'bold 13px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('+', rx + TILE / 2, ry + TILE / 2 + 5);
            } else if (tile === 'guardian') {
              ctx.fillStyle = '#E11D48';
              ctx.fillRect(rx + 11, ry + 11, TILE - 22, TILE - 22);
              ctx.fillStyle = '#FFF1F2';
              ctx.font = 'bold 10px JetBrains Mono, monospace';
              ctx.textAlign = 'center';
              ctx.fillText('FOE', rx + TILE / 2, ry + TILE / 2 + 4);
            } else if (tile === 'boss') {
              ctx.fillStyle = '#7C3AED';
              ctx.fillRect(rx + 6, ry + 6, TILE - 12, TILE - 12);
              ctx.strokeStyle = '#C4B5FD';
              ctx.lineWidth = 2;
              ctx.strokeRect(rx + 6, ry + 6, TILE - 12, TILE - 12);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 10px JetBrains Mono, monospace';
              ctx.textAlign = 'center';
              ctx.fillText(`BOSS ${fl.bossHp}`, rx + TILE / 2, ry + TILE / 2 + 4);
            } else if (tile === 'stairs') {
              ctx.fillStyle = s.stairsOpen ? '#10B981' : '#334155';
              ctx.fillRect(rx + 8, ry + 8, TILE - 16, TILE - 16);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 10px JetBrains Mono, monospace';
              ctx.textAlign = 'center';
              ctx.fillText(s.stairsOpen ? 'EXIT' : 'LOCK', rx + TILE / 2, ry + TILE / 2 + 4);
            }
          }
        }

        // Player Explorer
        const px = s.px * TILE;
        const py = s.py * TILE;
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE / 2, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [phase, activeChallenge]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = (COLS * TILE) / rect.width;
    const scaleY = (ROWS * TILE) / rect.height;
    const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE);
    const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE);
    const s = simRef.current;
    const dx = gx - s.px;
    const dy = gy - s.py;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      tryMove(dx, dy);
    }
  };

  const flName = simRef.current.floors[hud.floor - 1]?.name;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 text-slate-100 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Strand Labyrinth</h2>
          <p className="text-xs text-violet-300">{flName}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span>HP <strong className="text-rose-400">{hud.hp}/{hud.maxHp}</strong></span>
          <span className="inline-flex items-center gap-1">
            <KeyRound className="h-3.5 w-3.5 text-amber-400" />
            <strong className="text-amber-400">{hud.keys}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Sword className="h-3.5 w-3.5 text-sky-400" />
            ATK <strong className="text-sky-300">{hud.atk}</strong>
          </span>
          <span>Boss HP <strong className="text-violet-400">{hud.bossHp}</strong></span>
          <span>Arcade Pts <strong className="text-emerald-400">{hud.score}</strong></span>
          <button
            type="button"
            onClick={onExit}
            className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 font-sans text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Exit to Arcade
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <div className="lg:col-span-9 relative overflow-hidden rounded-lg border border-slate-800">
          <canvas
            ref={canvasRef}
            width={COLS * TILE}
            height={ROWS * TILE}
            onClick={handleCanvasClick}
            className="w-full h-auto block cursor-pointer select-none"
          />

          {(phase === 'GAME_OVER' || phase === 'VICTORY') && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-6">
              <div className="max-w-sm text-center space-y-4">
                <div
                  className={`text-xs font-bold uppercase tracking-wider ${
                    phase === 'VICTORY' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {phase === 'VICTORY' ? 'Labyrinth Conquered' : 'Explorer Defeated'}
                </div>
                <h3 className="font-display text-2xl font-bold text-white">
                  Arcade Score: {hud.score}
                </h3>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetDungeon}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    New Quest
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    Arcade Menu
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Controls + Legend */}
        <div className="lg:col-span-3 space-y-4 rounded-lg border border-slate-800 bg-slate-900/70 p-4">
          <div className="text-xs font-bold text-slate-200">Move Explorer (WASD / Arrows / Tap)</div>
          <div className="grid grid-cols-3 gap-1.5 max-w-[150px] mx-auto">
            <div />
            <button
              type="button"
              onClick={() => tryMove(0, -1)}
              className="flex h-11 items-center justify-center rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 cursor-pointer"
              aria-label="Move Up"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <div />
            <button
              type="button"
              onClick={() => tryMove(-1, 0)}
              className="flex h-11 items-center justify-center rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 cursor-pointer"
              aria-label="Move Left"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => tryMove(0, 1)}
              className="flex h-11 items-center justify-center rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 cursor-pointer"
              aria-label="Move Down"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => tryMove(1, 0)}
              className="flex h-11 items-center justify-center rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 cursor-pointer"
              aria-label="Move Right"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-3 text-[11px] text-slate-300">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-amber-600 inline-block" />
              <span>Chest: Answer Q for Key &amp; Heal</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-rose-600 inline-block" />
              <span>Foe: Defeat for Key + 80 Pts</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-emerald-600 inline-block" />
              <span>Shrine (+): Restores +2 HP</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-violet-600 inline-block" />
              <span>Boss: Defeat to unlock EXIT</span>
            </div>
            {hasBlade && (
              <div className="flex items-center gap-1.5 text-sky-300 pt-1">
                <Shield className="h-3.5 w-3.5" />
                <span>Mastery Claymore equipped (2 DMG)</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {activeChallenge && (
        <InGameQuestionModal challenge={activeChallenge.prompt} onResolve={handleResolve} />
      )}
    </div>
  );
};
