import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Crosshair, RotateCcw, Shield, Zap } from 'lucide-react';
import { pickSingleQuestion } from '../../data/lcpeQuestions';
import { useHubStore } from '../../store/useHubStore';
import { sfx } from '../../utils/sound';
import { GameChallengePrompt, InGameQuestionModal } from './InGameQuestionModal';

interface SpaceInvadersGameProps {
  onExit: () => void;
}

interface Bullet {
  x: number;
  y: number;
  vy: number;
  fromPlayer: boolean;
}

interface Invader {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  kind: 'scout' | 'striker' | 'boss';
  alive: boolean;
  shieldLocked?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const W = 760;
const H = 440;

export const SpaceInvadersGame: React.FC<SpaceInvadersGameProps> = ({ onExit }) => {
  const { state, recordArcadePoints } = useHubStore();
  const hasShieldUpgrade = state.upgrades.shipShield;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'PLAYING' | 'GAME_OVER'>('PLAYING');
  const [hud, setHud] = useState({
    wave: 1,
    lives: 3,
    shields: hasShieldUpgrade ? 3 : 2,
    overdrive: 0,
    score: 0,
    questionsSolved: 0,
  });
  const [activeChallenge, setActiveChallenge] = useState<{
    prompt: GameChallengePrompt;
    kind: 'overdrive' | 'breach' | 'boss';
  } | null>(null);

  const keysRef = useRef<{ left: boolean; right: boolean; fire: boolean }>({
    left: false,
    right: false,
    fire: false,
  });

  const gameRef = useRef({
    playerX: W / 2,
    fireCooldown: 0,
    wave: 1,
    lives: 3,
    shields: hasShieldUpgrade ? 3 : 2,
    overdrive: 0,
    score: 0,
    questionsSolved: 0,
    invaders: [] as Invader[],
    invaderDir: 1,
    invaderSpeed: 1.05,
    bullets: [] as Bullet[],
    particles: [] as Particle[],
    paused: false,
    usedQuestionIds: [] as string[],
    enemyShootTimer: 0,
  });

  const spawnWave = (waveNum: number) => {
    const g = gameRef.current;
    const invaders: Invader[] = [];
    const isBossWave = waveNum % 2 === 0;

    if (isBossWave) {
      invaders.push({
        x: W / 2 - 58,
        y: 52,
        w: 116,
        h: 44,
        hp: 10 + waveNum * 2,
        maxHp: 10 + waveNum * 2,
        kind: 'boss',
        alive: true,
        shieldLocked: true,
      });
    }

    const rows = isBossWave ? 2 : Math.min(4, 2 + Math.floor(waveNum / 2));
    const cols = 8;
    const startY = isBossWave ? 116 : 52;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        invaders.push({
          x: 78 + c * 76,
          y: startY + r * 40,
          w: 38,
          h: 24,
          hp: r === 0 ? 2 : 1,
          maxHp: r === 0 ? 2 : 1,
          kind: r === 0 ? 'striker' : 'scout',
          alive: true,
        });
      }
    }
    g.invaders = invaders;
    g.bullets = [];
    g.invaderDir = 1;
    g.invaderSpeed = 1.05 + (waveNum - 1) * 0.22;
  };

  const resetGame = () => {
    const g = gameRef.current;
    g.playerX = W / 2;
    g.fireCooldown = 0;
    g.wave = 1;
    g.lives = 3;
    g.shields = hasShieldUpgrade ? 3 : 2;
    g.overdrive = 0;
    g.score = 0;
    g.questionsSolved = 0;
    g.particles = [];
    g.paused = false;
    g.usedQuestionIds = [];
    g.enemyShootTimer = 0;
    spawnWave(1);
    setActiveChallenge(null);
    setPhase('PLAYING');
    setHud({
      wave: 1,
      lives: 3,
      shields: g.shields,
      overdrive: 0,
      score: 0,
      questionsSolved: 0,
    });
  };

  const triggerChallenge = (kind: 'overdrive' | 'breach' | 'boss') => {
    const g = gameRef.current;
    if (g.paused) return;
    g.paused = true;
    const diff = g.wave >= 3 || kind === 'boss' ? 'extension' : 'core';
    const q = pickSingleQuestion({ difficulty: diff, excludeIds: g.usedQuestionIds });
    g.usedQuestionIds.push(q.id);

    const meta =
      kind === 'overdrive'
        ? {
            title: 'Overdrive Plasma Cannon',
            rewardText: 'Fires hyper-beam destroying up to 8 enemies + 120 Arcade Pts',
            penaltyText: 'Weapon misfires and resets Overdrive charge to 25%',
          }
        : kind === 'boss'
          ? {
              title: `Wave ${g.wave} Boss Barrier`,
              rewardText: 'Shatters Boss Armor & deals massive core damage (+150 Pts)',
              penaltyText: 'Boss counter-fires and forces shield recharge (-1 Shield)',
            }
          : {
              title: 'Emergency Hull Breach',
              rewardText: 'Restores +2 Shields & repels enemy formation upward',
              penaltyText: 'Lose 1 Life and shields remain depleted',
            };

    setActiveChallenge({
      kind,
      prompt: {
        ...meta,
        question: q,
      },
    });
  };

  const handleResolveChallenge = (correct: boolean) => {
    const g = gameRef.current;
    const kind = activeChallenge?.kind;
    setActiveChallenge(null);

    if (correct) {
      g.questionsSolved += 1;
      if (kind === 'overdrive') {
        g.overdrive = 0;
        let cleared = 0;
        for (const inv of g.invaders) {
          if (inv.alive && inv.kind !== 'boss' && cleared < 8) {
            inv.alive = false;
            cleared++;
            for (let p = 0; p < 8; p++) {
              g.particles.push({
                x: inv.x + inv.w / 2,
                y: inv.y + inv.h / 2,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                life: 24,
                color: '#38bdf8',
              });
            }
          }
        }
        const pts = 120 + cleared * 15;
        g.score += pts;
        recordArcadePoints('invaders', pts);
        sfx.explosion();
      } else if (kind === 'boss') {
        const boss = g.invaders.find((i) => i.alive && i.kind === 'boss');
        if (boss) {
          boss.shieldLocked = false;
          boss.hp = Math.max(0, boss.hp - 6);
          if (boss.hp <= 0) boss.alive = false;
        }
        g.score += 150;
        recordArcadePoints('invaders', 150);
        sfx.unlock();
      } else if (kind === 'breach') {
        g.shields = Math.min(hasShieldUpgrade ? 4 : 3, g.shields + 2);
        g.invaders.forEach((inv) => {
          inv.y = Math.max(44, inv.y - 55);
        });
        g.bullets = [];
        sfx.unlock();
      }
    } else {
      if (kind === 'overdrive') {
        g.overdrive = 25;
      } else if (kind === 'boss') {
        g.shields = Math.max(0, g.shields - 1);
      } else if (kind === 'breach') {
        g.lives -= 1;
        g.invaders.forEach((inv) => {
          inv.y = Math.max(44, inv.y - 45);
        });
        g.bullets = [];
        if (g.lives <= 0) {
          setPhase('GAME_OVER');
          return;
        }
      }
    }

    g.paused = false;
    setHud({
      wave: g.wave,
      lives: g.lives,
      shields: g.shields,
      overdrive: g.overdrive,
      score: g.score,
      questionsSolved: g.questionsSolved,
    });
  };

  useEffect(() => {
    spawnWave(1);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === ' ') {
        if (!gameRef.current.paused) e.preventDefault();
        keysRef.current.fire = true;
      }
      if ((e.key === 'q' || e.key === 'Q') && !gameRef.current.paused && gameRef.current.overdrive >= 100) {
        triggerChallenge('overdrive');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === ' ') keysRef.current.fire = false;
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
      const g = gameRef.current;
      const ctx = canvasRef.current?.getContext('2d');

      if (!g.paused && phase === 'PLAYING') {
        frame++;
        // Move player
        if (keysRef.current.left) g.playerX = Math.max(28, g.playerX - 5.2);
        if (keysRef.current.right) g.playerX = Math.min(W - 28, g.playerX + 5.2);

        if (g.fireCooldown > 0) g.fireCooldown--;
        if (keysRef.current.fire && g.fireCooldown <= 0) {
          g.bullets.push({ x: g.playerX, y: H - 46, vy: -8, fromPlayer: true });
          g.fireCooldown = 14;
          sfx.laser();
        }

        // Move invaders
        const alive = g.invaders.filter((i) => i.alive);
        let hitEdge = false;
        for (const inv of alive) {
          inv.x += g.invaderDir * g.invaderSpeed;
          if (inv.x <= 16 || inv.x + inv.w >= W - 16) hitEdge = true;
        }
        if (hitEdge) {
          g.invaderDir *= -1;
          for (const inv of alive) {
            inv.y += 14;
          }
        }

        // Enemy fire
        g.enemyShootTimer++;
        const shootInterval = Math.max(26, 62 - g.wave * 5);
        if (g.enemyShootTimer >= shootInterval && alive.length > 0) {
          g.enemyShootTimer = 0;
          const shooter = alive[Math.floor(Math.random() * alive.length)];
          g.bullets.push({
            x: shooter.x + shooter.w / 2,
            y: shooter.y + shooter.h,
            vy: 4.1 + g.wave * 0.25,
            fromPlayer: false,
          });
        }

        // Update bullets
        for (const b of g.bullets) {
          b.y += b.vy;
          if (b.fromPlayer) {
            for (const inv of alive) {
              if (
                b.x >= inv.x &&
                b.x <= inv.x + inv.w &&
                b.y >= inv.y &&
                b.y <= inv.y + inv.h
              ) {
                b.y = -999;
                if (inv.kind === 'boss' && inv.shieldLocked) {
                  // Boss shield triggers LCPE Boss Barrier question!
                  triggerChallenge('boss');
                } else {
                  inv.hp--;
                  if (inv.hp <= 0) {
                    inv.alive = false;
                    const pts = inv.kind === 'boss' ? 180 : inv.kind === 'striker' ? 30 : 20;
                    g.score += pts;
                    recordArcadePoints('invaders', pts);
                    g.overdrive = Math.min(
                      100,
                      g.overdrive + (hasShieldUpgrade ? 18 : 14)
                    );
                    sfx.explosion();
                    for (let p = 0; p < 7; p++) {
                      g.particles.push({
                        x: inv.x + inv.w / 2,
                        y: inv.y + inv.h / 2,
                        vx: (Math.random() - 0.5) * 4.5,
                        vy: (Math.random() - 0.5) * 4.5,
                        life: 20,
                        color: inv.kind === 'boss' ? '#f59e0b' : '#34d399',
                      });
                    }
                  }
                }
                break;
              }
            }
          } else {
            // Enemy projectile hitting player
            if (Math.abs(b.x - g.playerX) < 20 && b.y >= H - 46 && b.y <= H - 18) {
              b.y = 9999;
              if (g.shields > 0) {
                g.shields--;
                sfx.explosion();
              } else {
                triggerChallenge('breach');
              }
            }
          }
        }
        g.bullets = g.bullets.filter((b) => b.y > -20 && b.y < H + 20);

        // Breach check if invader reaches defense line
        if (alive.some((inv) => inv.y + inv.h >= H - 56)) {
          triggerChallenge('breach');
        }

        // Wave cleared!
        if (g.invaders.every((i) => !i.alive)) {
          g.wave += 1;
          g.score += 100;
          recordArcadePoints('invaders', 100);
          spawnWave(g.wave);
          sfx.unlock();
        }

        // Particles
        g.particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.life--;
        });
        g.particles = g.particles.filter((p) => p.life > 0);

        if (frame % 6 === 0) {
          setHud({
            wave: g.wave,
            lives: g.lives,
            shields: g.shields,
            overdrive: g.overdrive,
            score: g.score,
            questionsSolved: g.questionsSolved,
          });
        }
      }

      // Draw frame
      if (ctx) {
        ctx.fillStyle = '#0B1120';
        ctx.fillRect(0, 0, W, H);

        // Subtle starfield grid
        ctx.fillStyle = '#1E293B';
        for (let sx = 24; sx < W; sx += 64) {
          for (let sy = 20; sy < H; sy += 58) {
            ctx.fillRect((sx + (sy % 17)) % W, sy, 2, 2);
          }
        }

        // Defense perimeter line
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, H - 56);
        ctx.lineTo(W, H - 56);
        ctx.stroke();
        ctx.setLineDash([]);

        // Invaders
        for (const inv of g.invaders) {
          if (!inv.alive) continue;
          if (inv.kind === 'boss') {
            ctx.fillStyle = inv.shieldLocked ? '#F59E0B' : '#EF4444';
            ctx.fillRect(inv.x, inv.y, inv.w, inv.h);
            ctx.strokeStyle = inv.shieldLocked ? '#38BDF8' : '#FCA5A5';
            ctx.lineWidth = 2;
            ctx.strokeRect(inv.x - 3, inv.y - 3, inv.w + 6, inv.h + 6);
            ctx.fillStyle = '#0F172A';
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(
              inv.shieldLocked ? 'SHIELDED BOSS — HIT TO BREACH' : `BOSS HP ${inv.hp}/${inv.maxHp}`,
              inv.x + inv.w / 2,
              inv.y + 26
            );
          } else {
            ctx.fillStyle = inv.kind === 'striker' ? '#38BDF8' : '#10B981';
            ctx.fillRect(inv.x, inv.y, inv.w, inv.h);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(inv.x + 7, inv.y + 7, 6, 6);
            ctx.fillRect(inv.x + inv.w - 13, inv.y + 7, 6, 6);
          }
        }

        // Bullets
        for (const b of g.bullets) {
          ctx.fillStyle = b.fromPlayer ? '#FBBF24' : '#F43F5E';
          ctx.fillRect(b.x - 2.5, b.y - 6, 5, 12);
        }

        // Player Starfighter
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.moveTo(g.playerX, H - 44);
        ctx.lineTo(g.playerX - 20, H - 18);
        ctx.lineTo(g.playerX + 20, H - 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0EA5E9';
        ctx.fillRect(g.playerX - 4, H - 32, 8, 10);

        if (g.shields > 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(g.playerX, H - 28, 26, Math.PI, 0);
          ctx.stroke();
        }

        // Particles
        for (const p of g.particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life / 24);
          ctx.fillRect(p.x, p.y, 4, 4);
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, hasShieldUpgrade]);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 text-slate-100 p-4 sm:p-5 space-y-4">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Orbital Defenders</h2>
          <p className="text-xs text-slate-400">
            Move: ← → or A/D · Fire: Space · Overdrive (at 100%): Q
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span>Wave <strong className="text-white">{hud.wave}</strong></span>
          <span>Lives <strong className="text-rose-400">{hud.lives}</strong></span>
          <span>Shields <strong className="text-sky-400">{hud.shields}</strong></span>
          <span>Overdrive <strong className="text-amber-400">{hud.overdrive}%</strong></span>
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

      {/* Canvas Stage */}
      <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-auto block select-none"
        />

        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-6">
            <div className="max-w-sm text-center space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                Defense Line Breached
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                Final Arcade Score: {hud.score}
              </h3>
              <p className="text-xs text-slate-300">
                Reached Wave {hud.wave} and solved {hud.questionsSolved} in-combat LCPE challenges.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetGame}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Play Again (Free Replay)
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

      {/* On-Screen Arcade Controls + LCPE Overdrive Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => (keysRef.current.left = true)}
            onPointerUp={() => (keysRef.current.left = false)}
            onPointerLeave={() => (keysRef.current.left = false)}
            className="flex h-11 w-14 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 active:bg-slate-700 cursor-pointer"
            aria-label="Move Left"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.right = true)}
            onPointerUp={() => (keysRef.current.right = false)}
            onPointerLeave={() => (keysRef.current.right = false)}
            className="flex h-11 w-14 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 active:bg-slate-700 cursor-pointer"
            aria-label="Move Right"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.fire = true)}
            onPointerUp={() => (keysRef.current.fire = false)}
            onPointerLeave={() => (keysRef.current.fire = false)}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-500 active:bg-sky-700 cursor-pointer"
          >
            <Crosshair className="h-4 w-4" />
            Fire
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={hud.overdrive < 100 || phase !== 'PLAYING'}
            onClick={() => triggerChallenge('overdrive')}
            className={`inline-flex h-11 items-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
              hud.overdrive >= 100
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'border border-slate-800 bg-slate-900 text-slate-500'
            }`}
          >
            <Zap className="h-4 w-4" />
            Overdrive Strike ({hud.overdrive}%)
          </button>
          <button
            type="button"
            disabled={phase !== 'PLAYING'}
            onClick={() => triggerChallenge('breach')}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-sky-300 hover:bg-slate-800 cursor-pointer"
          >
            <Shield className="h-4 w-4" />
            Recharge Shield
          </button>
        </div>
      </div>

      {activeChallenge && (
        <InGameQuestionModal
          challenge={activeChallenge.prompt}
          onResolve={handleResolveChallenge}
        />
      )}
    </div>
  );
};
