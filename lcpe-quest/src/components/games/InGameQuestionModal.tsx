import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert, Sparkles, XCircle } from 'lucide-react';
import { TOPIC_MAP } from '../../data/lcpeData';
import { LcpeQuestion } from '../../data/lcpeQuestions';
import { useHubStore } from '../../store/useHubStore';

export interface GameChallengePrompt {
  title: string;
  rewardText: string;
  penaltyText: string;
  question: LcpeQuestion;
  progressLabel?: string; // e.g., "Boss Challenge 1/2"
}

interface InGameQuestionModalProps {
  challenge: GameChallengePrompt;
  onResolve: (correct: boolean) => void;
}

export const InGameQuestionModal: React.FC<InGameQuestionModalProps> = ({
  challenge,
  onResolve,
}) => {
  const { recordInGameQuestion } = useHubStore();
  const [selected, setSelected] = useState<number | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ xpDelta: number; coinsDelta: number } | null>(null);

  const { question } = challenge;
  const topicName = TOPIC_MAP[question.topic]?.label || question.topic;

  const choose = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    const correct = idx === question.correctIndex;
    const deltas = recordInGameQuestion(question.topic, correct, question.difficulty);
    setRewardInfo(deltas);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selected === null) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          choose(Number(e.key) - 1);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onResolve(selected === question.correctIndex);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const isCorrect = selected === question.correctIndex;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        <div className="border-b border-slate-800 bg-slate-950/70 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Sparkles className="h-4 w-4" />
            <span>{challenge.title}</span>
            {challenge.progressLabel && (
              <span className="text-slate-400 font-mono">· {challenge.progressLabel}</span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {topicName} · {question.difficulty === 'core' ? 'OL Core' : 'HL Extension'}
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-md border border-emerald-800/60 bg-emerald-950/40 px-3 py-1.5 text-emerald-300">
              <strong>If Correct:</strong> {challenge.rewardText}
            </div>
            <div className="rounded-md border border-rose-800/60 bg-rose-950/40 px-3 py-1.5 text-rose-300">
              <strong>If Wrong:</strong> {challenge.penaltyText}
            </div>
          </div>

          <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
            {question.prompt}
          </h3>

          <div className="space-y-2">
            {question.options.map((opt, idx) => {
              const picked = selected === idx;
              const rightOpt = idx === question.correctIndex;
              let cls =
                'border-slate-700 bg-slate-800/80 text-slate-100 hover:border-amber-400 hover:bg-slate-800';
              if (selected !== null) {
                if (rightOpt) {
                  cls = 'border-emerald-500 bg-emerald-950/70 text-emerald-100';
                } else if (picked) {
                  cls = 'border-rose-500 bg-rose-950/70 text-rose-100';
                } else {
                  cls = 'border-slate-800 bg-slate-900 text-slate-500';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => choose(idx)}
                  className={`w-full flex items-start gap-3 rounded-lg border p-3 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current text-[11px] font-mono font-bold">
                    {idx + 1}
                  </span>
                  <span className="flex-1 leading-relaxed">{opt}</span>
                  {selected !== null && rightOpt && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                  )}
                  {selected !== null && picked && !rightOpt && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="rounded-lg border border-slate-700 bg-slate-950/70 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`font-bold flex items-center gap-1.5 ${
                    isCorrect ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Target Verified · +{rewardInfo?.xpDelta ?? 0} Revision XP · +{rewardInfo?.coinsDelta ?? 0} Coins
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4" />
                      Incorrect Answer · Check Syllabus Note
                    </>
                  )}
                </span>
                <span className="text-[11px] text-slate-400">{question.sourceRef}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{question.explanation}</p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onResolve(isCorrect)}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Resume Action (Enter) →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
