import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Flame, RotateCcw, Zap } from 'lucide-react';
import { pickSingleQuestion } from '../../data/lcpeQuestions';
import { useHubStore } from '../../store/useHubStore';
import { sfx } from '../../utils/sound';
import { GameChallengePrompt, InGameQuestionModal } from './InGameQuestionModal';

interface SprintChallengeGameProps {
  onExit: () => void;
}

interface TrackObject {
  x: number;
  lane: 0 | 1 | 2;
  kind: 'hurdle' | 'fatigue' | 'atp' | 'hydration' | 'gate';
  hit?: boolean;
}

const W = 760;
const H = 360;
const LANE_Y = [110, 195, 280];

export const SprintChallengeGame: React.FC<SprintChallengeGameProps> = ({ onExit }) => {
  const { state, recordArcadePoints } = useHubStore();
  const hasTank = state.upgrades.atpTank;
  const maxStam = hasTank ? 120 : 100;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'PLAYING' | 'GAME_OVER'>('PLAYING');
  const [hud, setHud] = useState({
    distance: 0,
    stamina: maxStam,
    turboFrames: 0,
    score: 0,
    zone: 'ATP-PC / Anaerobic',
  });
  const [activeChallenge, setActiveChallenge] = useState<GameChallengePrompt | null>(null);

  const simRef = useRef({
    lane: 1 as 0 | 1 | 2,
    jumpTimer: 0,
    distance: 0,
    stamina: maxStam,
    speed: 4.8,
    turboFrames: 0,
    score: 0,
    objects: [] as TrackObject[],
    spawnTick: 0,
    gateCooldown: 240,
    paused: false,
    usedIds: [] as string[],
  });

  const resetSprint = () => {
    const s = simRef.current;
    s.lane = 1;
    s.jumpTimer = 0;
    s.distance = 0;
    s.stamina = maxStam;
    s.speed = 4.8;
    s.turboFrames = 0;
    s.score = 0;
    s.objects = [];
    s.spawnTick = 0;
    s.gateCooldown = 240;
    s.paused = false;
    s.usedIds = [];
    setActiveChallenge(null);
    setPhase('PLAYING');
    setHud({
      distance: 0,
      stamina: maxStam,
      turboFrames: 0,
      score: 0,
      zone: 'ATP-PC Sprint Start',
    });
  };

  const triggerSurgeChallenge = () => {
    const s = simRef.current;
    if (s.paused) return;
    s.paused = true;
    const diff = s.distance > 350 ? 'extension' : 'core';
    const q = pickSingleQuestion({
      topics: ['I', '2A', '2B', '2C', '2D', '3B', '4', '9', '10'],
      difficulty: diff,
      excludeIds: s.usedIds,
    });
    s.usedIds.push(q.id);
    setActiveChallenge({
      title: 'Energy System Surge Gate',
      rewardText: '+35 Stamina + 4.5s Invincible ATP-PC Turbo Dash (+100 Pts)',
      penaltyText: 'Lactic stumble: -22 Stamina & pace drops briefly',
      question: q,
    });
  };

  const handleResolve = (correct: boolean) => {
    const s = simRef.current;
    setActiveChallenge(null);
    if (correct) {
      s.stamina = Math.min(maxStam, s.stamina + 35);
      s.turboFrames = 260;
      s.score += 100;
      recordArcadePoints('sprint', 100, { distance: Math.floor(s.distance) });
      sfx.unlock();
    } else {
      s.stamina = Math.max(0, s.stamina - 22);
      s.speed = Math.max(4.4, s.speed - 0.8);
      if (s.stamina <= 0) {
        setPhase('GAME_OVER');
        return;
      }
    }
    s.paused = false;
  };

  const shiftLane = (delta: -1 | 1) => {
    if (simRef.current.paused || phase !== 'PLAYING') return;
    const next = Math.max(0, Math.min(2, simRef.current.lane + delta)) as 0 | 1 | 2;
    simRef.current.lane = next;
  };

  const doHurdle = () => {
    if (simRef.current.paused || phase !== 'PLAYING') return;
    if (simRef.current.jumpTimer <= 0) {
      simRef.current.jumpTimer = 28;
      sfx.jump();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (simRef.current.paused || phase !== 'PLAYING') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        shiftLane(1);
      } else if (e.key === ' ') {
        e.preventDefault();
        doHurdle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  useEffect(() => {
    let rafId = 0;
    let frame = 0;

    const tick = () => {
      const s = simRef.current;
      const ctx = canvasRef.current?.getContext('2d');

      if (!s.paused && phase === 'PLAYING') {
        frame++;
        const effectiveSpeed = s.turboFrames > 0 ? s.speed * 1.45 : s.speed;
        if (s.turboFrames > 0) s.turboFrames--;
        if (s.jumpTimer > 0) s.jumpTimer--;

        s.distance += effectiveSpeed * 0.12;
        s.speed = Math.min(8.6, 4.8 + s.distance / 260);
        s.stamina = Math.max(0, s.stamina - 0.045);

        if (frame % 15 === 0) {
          s.score += s.turboFrames > 0 ? 10 : 4;
          recordArcadePoints('sprint', s.turboFrames > 0 ? 10 : 4, {
            distance: Math.floor(s.distance),
          });
        }

        // Spawn track objects
        s.spawnTick++;
        if (s.spawnTick >= Math.max(24, 44 - Math.floor(s.distance / 80))) {
          s.spawnTick = 0;
          const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
          const roll = Math.random();
          const kind: TrackObject['kind'] =
            roll < 0.34
              ? 'hurdle'
              : roll < 0.56
                ? 'fatigue'
                : roll < 0.8
                  ? 'atp'
                  : 'hydration';
          s.objects.push({ x: W + 30, lane, kind });
        }

        // Periodic Sprint Surge Gate spanning all lanes
        s.gateCooldown--;
        if (s.gateCooldown <= 0) {
          s.gateCooldown = 420;
          s.objects.push({ x: W + 30, lane: 1, kind: 'gate' });
        }

        // Move & collide
        const playerX = 115;
        for (const obj of s.objects) {
          obj.x -= effectiveSpeed;
          if (obj.hit) continue;

          if (obj.kind === 'gate' && Math.abs(obj.x - playerX) < 18) {
            obj.hit = true;
            triggerSurgeChallenge();
            break;
          }

          if (obj.lane === s.lane && Math.abs(obj.x - playerX) < 26) {
            obj.hit = true;
            if (obj.kind === 'atp') {
              s.score += 30;
              recordArcadePoints('sprint', 30, { distance: Math.floor(s.distance) });
              sfx.coin();
            } else if (obj.kind === 'hydration') {
              s.stamina = Math.min(maxStam, s.stamina + (hasTank ? 28 : 18));
              sfx.coin();
            } else if (obj.kind === 'hurdle') {
              if (s.jumpTimer > 4 || s.turboFrames > 0) {
                s.score += 20;
                recordArcadePoints('sprint', 20);
              } else {
                s.stamina = Math.max(0, s.stamina - 20);
                sfx.wrong();
              }
            } else if (obj.kind === 'fatigue') {
              if (s.turboFrames <= 0) {
                s.stamina = Math.max(0, s.stamina - 18);
                sfx.wrong();
              } else {
                s.score += 25;
                recordArcadePoints('sprint', 25);
              }
            }
          }
        }
        s.objects = s.objects.filter((o) => o.x > -60 && !o.hit);

        if (s.stamina <= 0) {
          setPhase('GAME_OVER');
        }

        if (frame % 6 === 0) {
          const zone =
            s.turboFrames > 0
              ? 'ATP-PC Turbo Burst'
              : s.distance < 180
                ? 'Anaerobic Glycolysis'
                : 'Aerobic Endurance';
          setHud({
            distance: Math.floor(s.distance),
            stamina: Math.round(s.stamina),
            turboFrames: s.turboFrames,
            score: s.score,
            zone,
          });
        }
      }

      // Draw Stadium Track
      if (ctx) {
        ctx.fillStyle = '#0B1324';
        ctx.fillRect(0, 0, W, H);

        // Track surface
        ctx.fillStyle = '#7C2D12';
        ctx.fillRect(0, 65, W, 260);

        // Lane lines
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        [65, 152, 238, 325].forEach((y) => {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        });

        // Moving distance markers
        const offset = (s.distance * 18) % 120;
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let mx = W - offset; mx > -40; mx -= 120) {
          ctx.fillRect(mx, 65, 3, 260);
        }

        // Objects
        for (const obj of s.objects) {
          const cy = LANE_Y[obj.lane];
          if (obj.kind === 'gate') {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
            ctx.fillRect(obj.x - 10, 65, 20, 260);
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 2;
            ctx.strokeRect(obj.x - 10, 65, 20, 260);
            ctx.fillStyle = '#FEF3C7';
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('SURGE GATE', obj.x, 54);
          } else if (obj.kind === 'hurdle') {
            ctx.fillStyle = '#F43F5E';
            ctx.fillRect(obj.x - 8, cy - 22, 16, 40);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(obj.x - 10, cy - 22, 20, 6);
          } else if (obj.kind === 'fatigue') {
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(obj.x, cy, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#CBD5E1';
            ctx.font = 'bold 9px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('LAC', obj.x, cy + 3);
          } else if (obj.kind === 'atp') {
            ctx.fillStyle = '#FBBF24';
            ctx.beginPath();
            ctx.arc(obj.x, cy, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.font = 'bold 9px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('ATP', obj.x, cy + 3);
          } else if (obj.kind === 'hydration') {
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(obj.x - 8, cy - 12, 16, 24);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 9px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('H2O', obj.x, cy + 3);
          }
        }

        // Runner
        const py = LANE_Y[s.lane] - (s.jumpTimer > 0 ? Math.sin((s.jumpTimer / 28) * Math.PI) * 36 : 0);
        ctx.fillStyle = s.turboFrames > 0 ? '#FBBF24' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(115, py, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, hasTank, maxStam]);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 text-slate-100 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Kinetic Sprint</h2>
          <p className="text-xs text-amber-300">
            Lanes: ↑ ↓ or W/S · Hurdle Jump: Space · Energy System: {hud.zone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span>Dist <strong className="text-white">{hud.distance}m</strong></span>
          <span>
            Stamina{' '}
            <strong className={hud.stamina < 30 ? 'text-rose-400' : 'text-sky-400'}>
              {hud.stamina}/{maxStam}
            </strong>
          </span>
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

      <div className="relative overflow-hidden rounded-lg border border-slate-800">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-auto block select-none" />

        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-6">
            <div className="max-w-sm text-center space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                Stamina Depleted
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                {hud.distance}m · {hud.score} Arcade Pts
              </h3>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetSprint}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Run Again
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftLane(-1)}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <ArrowUp className="h-4 w-4" />
            Lane Up
          </button>
          <button
            type="button"
            onClick={() => shiftLane(1)}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <ArrowDown className="h-4 w-4" />
            Lane Down
          </button>
          <button
            type="button"
            onClick={doHurdle}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
          >
            <Flame className="h-4 w-4" />
            Jump Hurdle
          </button>
        </div>

        <button
          type="button"
          disabled={phase !== 'PLAYING'}
          onClick={triggerSurgeChallenge}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          <Zap className="h-4 w-4" />
          ATP-PC Surge Quiz (+Stamina)
        </button>
      </div>

      {activeChallenge && (
        <InGameQuestionModal challenge={activeChallenge} onResolve={handleResolve} />
      )}
    </div>
  );
};
