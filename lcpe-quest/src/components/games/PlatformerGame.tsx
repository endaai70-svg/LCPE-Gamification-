import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { pickSingleQuestion } from '../../data/lcpeQuestions';
import { useHubStore } from '../../store/useHubStore';
import { sfx } from '../../utils/sound';
import { GameChallengePrompt, InGameQuestionModal } from './InGameQuestionModal';

interface PlatformerGameProps {
  onExit: () => void;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  bridgeId?: string;
}

interface Gate {
  id: string;
  x: number;
  y: number;
  h: number;
  opened: boolean;
  label: string;
}

interface Token {
  x: number;
  y: number;
  collected: boolean;
}

interface Hazard {
  x: number;
  minX: number;
  maxX: number;
  y: number;
  vx: number;
}

interface StageConfig {
  name: string;
  topics: string[];
  worldWidth: number;
  platforms: Platform[];
  gates: Gate[];
  tokens: Token[];
  hazards: Hazard[];
  goalX: number;
  goalY: number;
}

const W = 760;
const H = 400;

function createStages(): StageConfig[] {
  return [
    {
      name: 'Stage 1: Biomech Valley (Topics I, 1A, 1B)',
      topics: ['I', '1A', '1B'],
      worldWidth: 1650,
      platforms: [
        { x: 0, y: 340, w: 460, h: 60 },
        { x: 250, y: 265, w: 120, h: 18 },
        { x: 520, y: 315, w: 320, h: 85 },
        { x: 640, y: 230, w: 130, h: 18 },
        { x: 850, y: 315, w: 160, h: 18, bridgeId: 'gate-1' }, // Unlocks via Gate 1!
        { x: 1020, y: 325, w: 630, h: 75 },
        { x: 1180, y: 245, w: 140, h: 18 },
      ],
      gates: [
        { id: 'gate-1', x: 810, y: 225, h: 90, opened: false, label: 'Lever Gate (Drawbridge)' },
        { id: 'gate-2', x: 1410, y: 235, h: 90, opened: false, label: 'Stage Guardian' },
      ],
      tokens: [
        { x: 295, y: 235, collected: false },
        { x: 690, y: 195, collected: false },
        { x: 920, y: 280, collected: false },
        { x: 1240, y: 210, collected: false },
      ],
      hazards: [{ x: 600, minX: 540, maxX: 770, y: 293, vx: 1.7 }],
      goalX: 1555,
      goalY: 265,
    },
    {
      name: 'Stage 2: Physiology Peaks (Topics 2A–2D, 3A–3C)',
      topics: ['2A', '2B', '2C', '2D', '3A', '3B', '3C'],
      worldWidth: 1750,
      platforms: [
        { x: 0, y: 340, w: 360, h: 60 },
        { x: 420, y: 285, w: 220, h: 115 },
        { x: 690, y: 240, w: 220, h: 160 },
        { x: 920, y: 240, w: 150, h: 18, bridgeId: 'gate-1' },
        { x: 1080, y: 295, w: 670, h: 105 },
        { x: 1230, y: 215, w: 130, h: 18 },
      ],
      gates: [
        { id: 'gate-1', x: 880, y: 150, h: 90, opened: false, label: 'Training Barrier' },
        { id: 'gate-2', x: 1490, y: 205, h: 90, opened: false, label: 'Summit Guardian' },
      ],
      tokens: [
        { x: 510, y: 245, collected: false },
        { x: 765, y: 200, collected: false },
        { x: 985, y: 200, collected: false },
        { x: 1290, y: 175, collected: false },
      ],
      hazards: [
        { x: 460, minX: 430, maxX: 610, y: 263, vx: 1.9 },
        { x: 1160, minX: 1110, maxX: 1420, y: 273, vx: 2.2 },
      ],
      goalX: 1645,
      goalY: 235,
    },
    {
      name: 'Stage 3: Prescribed Citadel (Topics 4–10)',
      topics: ['4', '5', '6', '7', '8', '9', '10'],
      worldWidth: 1820,
      platforms: [
        { x: 0, y: 340, w: 330, h: 60 },
        { x: 380, y: 280, w: 160, h: 120 },
        { x: 590, y: 230, w: 240, h: 170 },
        { x: 840, y: 230, w: 160, h: 18, bridgeId: 'gate-1' },
        { x: 1020, y: 280, w: 260, h: 120 },
        { x: 1330, y: 315, w: 490, h: 85 },
      ],
      gates: [
        { id: 'gate-1', x: 800, y: 140, h: 90, opened: false, label: 'Ethics Gate' },
        { id: 'gate-2', x: 1520, y: 225, h: 90, opened: false, label: 'Citadel Boss Gate' },
      ],
      tokens: [
        { x: 455, y: 240, collected: false },
        { x: 690, y: 190, collected: false },
        { x: 910, y: 190, collected: false },
        { x: 1145, y: 240, collected: false },
      ],
      hazards: [
        { x: 640, minX: 605, maxX: 775, y: 208, vx: 2.1 },
        { x: 1060, minX: 1030, maxX: 1250, y: 258, vx: 2.4 },
      ],
      goalX: 1705,
      goalY: 255,
    },
  ];
}

export const PlatformerGame: React.FC<PlatformerGameProps> = ({ onExit }) => {
  const { state, recordArcadePoints } = useHubStore();
  const hasDoubleJump = state.upgrades.doubleJump;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [phase, setPhase] = useState<'PLAYING' | 'VICTORY' | 'GAME_OVER'>('PLAYING');
  const [hud, setHud] = useState({ hearts: 3, score: 0, tokens: 0, doubleJumpUnlocked: hasDoubleJump });
  const [activeChallenge, setActiveChallenge] = useState<{
    gateId: string;
    prompt: GameChallengePrompt;
  } | null>(null);

  const keysRef = useRef({ left: false, right: false, jumpQueued: false });
  const simRef = useRef({
    stages: createStages(),
    stageIdx: 0,
    px: 60,
    py: 260,
    vx: 0,
    vy: 0,
    onGround: false,
    jumpsLeft: hasDoubleJump ? 2 : 1,
    doubleJumpGranted: hasDoubleJump,
    hearts: 3,
    score: 0,
    tokens: 0,
    paused: false,
    invulnTimer: 0,
    usedQuestionIds: [] as string[],
  });

  const loadStage = (idx: number) => {
    const s = simRef.current;
    s.stageIdx = idx;
    s.px = 60;
    s.py = 260;
    s.vx = 0;
    s.vy = 0;
    s.onGround = false;
    s.invulnTimer = 0;
    setStageIdx(idx);
  };

  const resetAll = () => {
    const s = simRef.current;
    s.stages = createStages();
    s.hearts = 3;
    s.score = 0;
    s.tokens = 0;
    s.doubleJumpGranted = hasDoubleJump;
    s.paused = false;
    s.usedQuestionIds = [];
    loadStage(0);
    setActiveChallenge(null);
    setPhase('PLAYING');
    setHud({ hearts: 3, score: 0, tokens: 0, doubleJumpUnlocked: hasDoubleJump });
  };

  const triggerGateChallenge = (gate: Gate) => {
    const s = simRef.current;
    if (s.paused || gate.opened) return;
    s.paused = true;
    const stage = s.stages[s.stageIdx];
    const diff = gate.id === 'gate-2' || s.stageIdx >= 1 ? 'extension' : 'core';
    const q = pickSingleQuestion({
      topics: stage.topics,
      difficulty: diff,
      excludeIds: s.usedQuestionIds,
    });
    s.usedQuestionIds.push(q.id);

    setActiveChallenge({
      gateId: gate.id,
      prompt: {
        title: gate.label,
        rewardText:
          gate.id === 'gate-1'
            ? 'Unlocks Gate & extends Bridge + equips Double Jump boost!'
            : 'Defeats Stage Guardian & opens Finish Portal (+120 Pts)',
        penaltyText: 'Knocked back from barrier (-1 Heart)',
        question: q,
      },
    });
  };

  const handleResolve = (correct: boolean) => {
    const s = simRef.current;
    const stage = s.stages[s.stageIdx];
    const gateId = activeChallenge?.gateId;
    setActiveChallenge(null);

    if (correct) {
      const gate = stage.gates.find((g) => g.id === gateId);
      if (gate) gate.opened = true;
      if (gateId === 'gate-1') {
        s.doubleJumpGranted = true;
      }
      const pts = gateId === 'gate-2' ? 120 : 80;
      s.score += pts;
      recordArcadePoints('platformer', pts);
      sfx.unlock();
    } else {
      s.px = Math.max(40, s.px - 65);
      s.hearts -= 1;
      s.invulnTimer = 45;
      if (s.hearts <= 0) {
        setPhase('GAME_OVER');
        return;
      }
    }

    s.paused = false;
    setHud({
      hearts: s.hearts,
      score: s.score,
      tokens: s.tokens,
      doubleJumpUnlocked: s.doubleJumpGranted,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (!simRef.current.paused) e.preventDefault();
        keysRef.current.jumpQueued = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let frame = 0;

    const tick = () => {
      const s = simRef.current;
      const stage = s.stages[s.stageIdx];
      const ctx = canvasRef.current?.getContext('2d');

      if (!s.paused && phase === 'PLAYING') {
        frame++;
        if (s.invulnTimer > 0) s.invulnTimer--;

        // Horizontal movement
        if (keysRef.current.left) s.vx = -4.2;
        else if (keysRef.current.right) s.vx = 4.2;
        else s.vx *= 0.72;

        // Jump
        if (keysRef.current.jumpQueued) {
          keysRef.current.jumpQueued = false;
          if (s.onGround || s.jumpsLeft > 0) {
            s.vy = -10.8;
            s.onGround = false;
            s.jumpsLeft = Math.max(0, s.jumpsLeft - 1);
            sfx.jump();
          }
        }

        s.vy = Math.min(12, s.vy + 0.52);
        s.px = Math.max(10, Math.min(stage.worldWidth - 36, s.px + s.vx));

        // Gate blocking horizontally
        for (const gate of stage.gates) {
          if (!gate.opened) {
            if (s.px + 26 > gate.x && s.px < gate.x + 18) {
              s.px = gate.x - 28;
              triggerGateChallenge(gate);
            }
          }
        }

        // Vertical movement & platform collision
        const prevBottom = s.py + 34;
        s.py += s.vy;
        s.onGround = false;

        for (const plat of stage.platforms) {
          if (plat.bridgeId) {
            const linkedGate = stage.gates.find((g) => g.id === plat.bridgeId);
            if (!linkedGate?.opened) continue;
          }
          const overlapsX = s.px + 24 > plat.x && s.px < plat.x + plat.w;
          const nowBottom = s.py + 34;
          if (overlapsX && s.vy >= 0 && prevBottom <= plat.y + 8 && nowBottom >= plat.y) {
            s.py = plat.y - 34;
            s.vy = 0;
            s.onGround = true;
            s.jumpsLeft = s.doubleJumpGranted ? 2 : 1;
          }
        }

        // Fall into chasm
        if (s.py > H + 40) {
          s.hearts -= 1;
          if (s.hearts <= 0) {
            setPhase('GAME_OVER');
          } else {
            s.px = 60;
            s.py = 240;
            s.vy = 0;
          }
        }

        // Collect medallions
        for (const tok of stage.tokens) {
          if (!tok.collected && Math.hypot(s.px + 13 - tok.x, s.py + 17 - tok.y) < 26) {
            tok.collected = true;
            s.tokens += 1;
            s.score += 35;
            recordArcadePoints('platformer', 35);
            sfx.coin();
          }
        }

        // Moving hazards
        for (const hz of stage.hazards) {
          hz.x += hz.vx;
          if (hz.x <= hz.minX || hz.x >= hz.maxX) hz.vx *= -1;
          if (
            s.invulnTimer <= 0 &&
            Math.abs(s.px + 13 - (hz.x + 12)) < 22 &&
            Math.abs(s.py + 17 - (hz.y + 11)) < 22
          ) {
            // Stomp if falling from above!
            if (s.vy > 1 && s.py + 28 <= hz.y + 12) {
              s.vy = -8;
              s.score += 40;
              recordArcadePoints('platformer', 40);
              hz.y = 9999; // defeated
              sfx.explosion();
            } else {
              s.hearts -= 1;
              s.invulnTimer = 55;
              s.vy = -6;
              sfx.wrong();
              if (s.hearts <= 0) {
                setPhase('GAME_OVER');
              }
            }
          }
        }

        // Reach Goal Portal
        if (Math.hypot(s.px + 13 - stage.goalX, s.py + 17 - stage.goalY) < 34) {
          s.score += 150;
          recordArcadePoints('platformer', 150, { stageCleared: true });
          sfx.unlock();
          if (s.stageIdx + 1 < s.stages.length) {
            loadStage(s.stageIdx + 1);
          } else {
            setPhase('VICTORY');
          }
        }

        if (frame % 6 === 0) {
          setHud({
            hearts: s.hearts,
            score: s.score,
            tokens: s.tokens,
            doubleJumpUnlocked: s.doubleJumpGranted,
          });
        }
      }

      // Draw world
      if (ctx) {
        const camX = Math.max(0, Math.min(stage.worldWidth - W, s.px - W * 0.35));
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, W, H);

        // Background mountains
        ctx.fillStyle = '#1E293B';
        for (let mx = -((camX * 0.3) % 240); mx < W + 240; mx += 240) {
          ctx.beginPath();
          ctx.moveTo(mx, H);
          ctx.lineTo(mx + 120, 150);
          ctx.lineTo(mx + 240, H);
          ctx.closePath();
          ctx.fill();
        }

        ctx.save();
        ctx.translate(-camX, 0);

        // Platforms & unlocked drawbridges
        for (const plat of stage.platforms) {
          if (plat.bridgeId) {
            const linked = stage.gates.find((g) => g.id === plat.bridgeId);
            if (!linked?.opened) {
              ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
              ctx.setLineDash([5, 5]);
              ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
              ctx.setLineDash([]);
              continue;
            }
            ctx.fillStyle = '#F59E0B';
          } else {
            ctx.fillStyle = '#334155';
          }
          ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
          ctx.fillStyle = plat.bridgeId ? '#FDE68A' : '#0EA5E9';
          ctx.fillRect(plat.x, plat.y, plat.w, 4);
        }

        // Gates
        for (const gate of stage.gates) {
          if (gate.opened) continue;
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(gate.x, gate.y, 16, gate.h);
          ctx.fillStyle = '#FCA5A5';
          ctx.font = 'bold 10px Plus Jakarta Sans, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('LCPE GATE', gate.x + 8, gate.y - 8);
        }

        // Tokens
        for (const tok of stage.tokens) {
          if (tok.collected) continue;
          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.arc(tok.x, tok.y, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF3C7';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Hazards
        for (const hz of stage.hazards) {
          if (hz.y > H) continue;
          ctx.fillStyle = '#F43F5E';
          ctx.fillRect(hz.x, hz.y, 24, 22);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(hz.x + 5, hz.y + 6, 4, 4);
          ctx.fillRect(hz.x + 15, hz.y + 6, 4, 4);
        }

        // Goal Portal
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(stage.goalX, stage.goalY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ECFDF5';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('EXIT', stage.goalX, stage.goalY + 4);

        // Athlete-Explorer sprite
        if (s.invulnTimer % 6 < 4) {
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(s.px, s.py + 10, 26, 24);
          ctx.fillStyle = '#FDE68A';
          ctx.fillRect(s.px + 5, s.py, 16, 12);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(s.px + 14, s.py + 4, 4, 4);
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, stageIdx]);

  const currentStage = simRef.current.stages[stageIdx];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 text-slate-100 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Peak Platformer</h2>
          <p className="text-xs text-sky-300">{currentStage?.name}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span>Hearts <strong className="text-rose-400">{hud.hearts}</strong></span>
          <span>Medallions <strong className="text-amber-400">{hud.tokens}</strong></span>
          <span>
            Mobility{' '}
            <strong className="text-sky-300">
              {hud.doubleJumpUnlocked ? 'Double Jump' : 'Single Jump'}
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

      <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-auto block select-none" />

        {(phase === 'GAME_OVER' || phase === 'VICTORY') && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-6">
            <div className="max-w-sm text-center space-y-4">
              <div
                className={`text-xs font-bold uppercase tracking-wider ${
                  phase === 'VICTORY' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {phase === 'VICTORY' ? 'All 3 Syllabus Stages Conquered' : 'Out of Hearts'}
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                Arcade Score: {hud.score}
              </h3>
              <p className="text-xs text-slate-300">
                Collected {hud.tokens} medallions across LCPE adventure terrain.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Play Again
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
            onPointerDown={() => (keysRef.current.left = true)}
            onPointerUp={() => (keysRef.current.left = false)}
            onPointerLeave={() => (keysRef.current.left = false)}
            className="flex h-11 w-14 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 cursor-pointer"
            aria-label="Run Left"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.right = true)}
            onPointerUp={() => (keysRef.current.right = false)}
            onPointerLeave={() => (keysRef.current.right = false)}
            className="flex h-11 w-14 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 cursor-pointer"
            aria-label="Run Right"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.jumpQueued = true)}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
          >
            <ArrowUp className="h-4 w-4" />
            Jump
          </button>
        </div>

        <p className="text-xs text-slate-400">
          Run into red <strong className="text-rose-300">LCPE Gates</strong> to answer questions, lower drawbridges &amp; earn Double Jump!
        </p>
      </div>

      {activeChallenge && (
        <InGameQuestionModal challenge={activeChallenge.prompt} onResolve={handleResolve} />
      )}
    </div>
  );
};
