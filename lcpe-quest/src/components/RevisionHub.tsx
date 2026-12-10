import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  ExternalLink,
  FlipHorizontal,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  LCPE_ITEMS,
  LcpeItem,
  LcpeSourceType,
  PRESCRIBED_TOPICS,
  TOPIC_MAP,
  TOPICS,
  expandSearchTerms,
  getExamPaperUrl,
  stripHtml,
} from '../data/lcpeData';
import { LcpeQuestion, pickQuestions } from '../data/lcpeQuestions';
import { useHubStore } from '../store/useHubStore';

interface RevisionHubProps {
  initialTopicId?: string;
  initialMode?: 'quiz' | 'library';
  onGoToArcade: () => void;
}

type QuizScope = 'all' | 'strand1' | 'strand2' | 'prescribed' | 'topic';

export const RevisionHub: React.FC<RevisionHubProps> = ({
  initialTopicId,
  initialMode = 'quiz',
  onGoToArcade,
}) => {
  const {
    state,
    recordRevisionAnswer,
    recordNoteRead,
    recordFlashcardMastered,
    recordQaSelfCheck,
    pushToast,
  } = useHubStore();

  const [mode, setMode] = useState<'quiz' | 'library'>(initialMode);

  // --- QUIZ SPRINT STATE ---
  const [quizScope, setQuizScope] = useState<QuizScope>(initialTopicId ? 'topic' : 'all');
  const [quizTopic, setQuizTopic] = useState<string>(initialTopicId || '1B');
  const [quizDiff, setQuizDiff] = useState<'all' | 'core' | 'extension'>('all');
  const [quizLength, setQuizLength] = useState<5 | 8 | 10>(5);
  const [sprintQuestions, setSprintQuestions] = useState<LcpeQuestion[]>(() =>
    pickQuestions({
      topics: initialTopicId ? [initialTopicId] : undefined,
      difficulty: 'all',
      count: 5,
    })
  );
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [sprintResults, setSprintResults] = useState<{ correct: number; xp: number; coins: number }>({
    correct: 0,
    xp: 0,
    coins: 0,
  });
  const [sprintDone, setSprintDone] = useState(false);

  // --- LIBRARY STATE ---
  const [libTopic, setLibTopic] = useState<string>(initialTopicId || 'ALL');
  const [libSrc, setLibSrc] = useState<'ALL' | LcpeSourceType>('ALL');
  const [libLevel, setLibLevel] = useState<'ALL' | 'OL' | 'HL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [revealedQas, setRevealedQas] = useState<Record<number, boolean>>({});
  const [draftAnswers, setDraftAnswers] = useState<Record<number, string>>({});

  const startNewSprint = (
    overrideTopic?: string,
    overrideScope?: QuizScope,
    overrideDiff?: 'all' | 'core' | 'extension',
    overrideLen?: 5 | 8 | 10
  ) => {
    const scope = overrideScope ?? quizScope;
    const topicVal = overrideTopic ?? quizTopic;
    const diffVal = overrideDiff ?? quizDiff;
    const lenVal = overrideLen ?? quizLength;

    let topics: string[] | undefined;
    if (scope === 'topic') topics = [topicVal];
    else if (scope === 'strand1') topics = TOPICS.filter((t) => t.strand === 1).map((t) => t.id);
    else if (scope === 'strand2') topics = TOPICS.filter((t) => t.strand === 2).map((t) => t.id);
    else if (scope === 'prescribed') topics = PRESCRIBED_TOPICS;

    const picked = pickQuestions({ topics, difficulty: diffVal, count: lenVal });
    setSprintQuestions(picked);
    setQIdx(0);
    setSelectedOpt(null);
    setSprintResults({ correct: 0, xp: 0, coins: 0 });
    setSprintDone(false);
  };

  const currentQuestion = sprintQuestions[qIdx];

  const handleSelectOption = (optIndex: number) => {
    if (selectedOpt !== null || !currentQuestion) return;
    setSelectedOpt(optIndex);
    const isCorrect = optIndex === currentQuestion.correctIndex;
    const { xpDelta, coinsDelta } = recordRevisionAnswer(
      currentQuestion.topic,
      isCorrect,
      currentQuestion.difficulty
    );
    setSprintResults((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      xp: prev.xp + xpDelta,
      coins: prev.coins + coinsDelta,
    }));
  };

  const handleNextQuestion = () => {
    if (qIdx + 1 >= sprintQuestions.length) {
      setSprintDone(true);
      if (sprintResults.correct >= Math.ceil(sprintQuestions.length * 0.6)) {
        pushToast(`Sprint complete! Earned ${sprintResults.coins} Coins for the Arcade.`, 'emerald');
      }
    } else {
      setQIdx((i) => i + 1);
      setSelectedOpt(null);
    }
  };

  // Filtered curriculum items for unrestricted Library
  const filteredItems = useMemo(() => {
    const terms = expandSearchTerms(searchQuery);
    return LCPE_ITEMS.filter((item) => {
      if (libTopic !== 'ALL' && item.topic !== libTopic) return false;
      if (libSrc !== 'ALL' && item.src !== libSrc) return false;
      if (libLevel === 'OL' && !item.ol) return false;
      if (libLevel === 'HL' && item.ol) return false;
      if (terms.length > 0) {
        const hay = `${item.title || ''} ${item.q || ''} ${item.sub || ''} ${stripHtml(item.html)}`.toLowerCase();
        const matches = terms.some((t) => hay.includes(t));
        if (!matches) return false;
      }
      return true;
    });
  }, [libTopic, libSrc, libLevel, searchQuery]);

  const displayedItems = filteredItems.slice(0, visibleCount);

  return (
    <div className="space-y-6">
      {/* Top Mode & Balance Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'quiz' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Earn Coins Quiz Sprint
          </button>
          <button
            type="button"
            onClick={() => setMode('library')}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'library' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Full Curriculum Library ({LCPE_ITEMS.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-slate-700">
            <Coins className="h-4 w-4 text-amber-600" />
            <span>Balance:</span>
            <strong className="font-mono text-sm text-slate-900 tabular-nums">{state.coins}</strong>
          </div>
          <div className="flex items-center gap-1.5 text-slate-700">
            <Award className="h-4 w-4 text-teal-700" />
            <span>Revision XP:</span>
            <strong className="font-mono text-sm text-slate-900 tabular-nums">{state.revisionXp}</strong>
          </div>
          <button
            type="button"
            onClick={onGoToArcade}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Spend Coins in Arcade →
          </button>
        </div>
      </div>

      {mode === 'quiz' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Config Panel */}
          <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-5 self-start">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Configure Revision Sprint</h2>
              <p className="mt-1 text-xs text-slate-500">
                Earn <strong className="text-slate-800">+14 to +24 Coins</strong> and{' '}
                <strong className="text-slate-800">+24 to +47 Revision XP</strong> per correct answer depending on
                level and streak.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Focus Scope</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['all', 'All 17 Topics'],
                    ['prescribed', 'Prescribed (9 & 10)'],
                    ['strand1', 'Strand 1'],
                    ['strand2', 'Strand 2'],
                    ['topic', 'Single Topic'],
                  ] as [QuizScope, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setQuizScope(val);
                      startNewSprint(undefined, val);
                    }}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold text-left transition-colors cursor-pointer ${
                      quizScope === val
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {quizScope === 'topic' && (
              <div className="space-y-1.5">
                <label htmlFor="quiz-topic-select" className="block text-xs font-semibold text-slate-700">
                  Choose Topic
                </label>
                <select
                  id="quiz-topic-select"
                  value={quizTopic}
                  onChange={(e) => {
                    setQuizTopic(e.target.value);
                    startNewSprint(e.target.value, 'topic');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                >
                  {TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} {t.prescribed ? '(Prescribed)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Syllabus Level</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['all', 'Mixed'],
                    ['core', 'OL Core'],
                    ['extension', 'HL Extension'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setQuizDiff(val);
                      startNewSprint(undefined, undefined, val);
                    }}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      quizDiff === val
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Questions per Sprint</label>
              <div className="grid grid-cols-3 gap-2">
                {([5, 8, 10] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => {
                      setQuizLength(len);
                      startNewSprint(undefined, undefined, undefined, len);
                    }}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      quizLength === len
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {len} Qs
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => startNewSprint()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Deal Fresh Question Set
            </button>
          </aside>

          {/* Right Active Quiz Card */}
          <div className="lg:col-span-8">
            {sprintDone ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                    Revision Sprint Complete
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold text-slate-900">
                    {sprintResults.correct} / {sprintQuestions.length} Correct
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Added <strong className="font-mono text-teal-700">+{sprintResults.xp} Revision XP</strong> and{' '}
                    <strong className="font-mono text-amber-700">+{sprintResults.coins} Coins</strong> to your balance.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => startNewSprint()}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    Play Another Sprint
                  </button>
                  <button
                    type="button"
                    onClick={onGoToArcade}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <Coins className="h-4 w-4" />
                    Enter Arcade ({state.coins} Coins)
                  </button>
                </div>
              </div>
            ) : currentQuestion ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="text-xs font-semibold text-slate-500">
                    <span>Question {qIdx + 1} of {sprintQuestions.length}</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="text-teal-700">{TOPIC_MAP[currentQuestion.topic]?.label}</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>{currentQuestion.difficulty === 'core' ? 'OL Core' : 'HL Extension'}</span>
                  </div>
                  <div className="text-xs font-mono text-slate-600 tabular-nums">
                    Streak: <strong className="text-amber-600">{state.streak}</strong> · Sprint +{sprintResults.coins} Coins
                  </div>
                </div>

                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  {currentQuestion.prompt}
                </h3>

                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const chosen = selectedOpt === idx;
                    const isCorrectOpt = idx === currentQuestion.correctIndex;
                    let cls =
                      'border-slate-200 bg-white text-slate-800 hover:border-teal-500 hover:bg-teal-50/40';

                    if (selectedOpt !== null) {
                      if (isCorrectOpt) {
                        cls = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                      } else if (chosen) {
                        cls = 'border-rose-500 bg-rose-50 text-rose-950';
                      } else {
                        cls = 'border-slate-200 bg-slate-50 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={selectedOpt !== null}
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full flex items-start gap-3 rounded-lg border p-3.5 text-left text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current text-[11px] font-mono font-bold">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1 leading-relaxed">{opt}</span>
                        {selectedOpt !== null && isCorrectOpt && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        )}
                        {selectedOpt !== null && chosen && !isCorrectOpt && (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOpt !== null && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          selectedOpt === currentQuestion.correctIndex
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {selectedOpt === currentQuestion.correctIndex
                          ? 'Correct · Revision XP & Coins Earned'
                          : 'Review Curriculum Explanation'}
                      </span>
                      <span className="text-[11px] text-slate-500">{currentQuestion.sourceRef}</span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{currentQuestion.explanation}</p>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        {qIdx + 1 >= sprintQuestions.length ? 'Finish Sprint' : 'Next Question →'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        /* FULL UNRESTRICTED CURRICULUM LIBRARY */
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-5 relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(24);
                  }}
                  placeholder="Search definitions, mnemonics, ATP-PC, VAR, WADA, SMART..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="md:col-span-4">
                <select
                  value={libTopic}
                  onChange={(e) => {
                    setLibTopic(e.target.value);
                    setVisibleCount(24);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  <option value="ALL">All 17 LCPE Topics</option>
                  {TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} {t.prescribed ? '(Prescribed)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={libLevel}
                  onChange={(e) => {
                    setLibLevel(e.target.value as 'ALL' | 'OL' | 'HL');
                    setVisibleCount(24);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  <option value="ALL">OL Core + HL Extension</option>
                  <option value="OL">OL Core Only</option>
                  <option value="HL">HL Extension Only</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['ALL', 'All Materials'],
                    ['flash', 'Flashcards & Mnemonics'],
                    ['qa', 'Exam Q&As'],
                    ['book', 'Revision Book'],
                    ['slides', 'Class Slides'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setLibSrc(val);
                      setVisibleCount(24);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      libSrc === val
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                Showing {displayedItems.length} of {filteredItems.length} curriculum items
              </div>
            </div>
          </div>

          {/* Items Feed */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {displayedItems.map((item: LcpeItem) => {
              const topicLabel = TOPIC_MAP[item.topic]?.label || item.topic;
              const isNoteRead = state.readNoteIds.includes(item.id);
              const isFlashMastered = state.masteredFlashcardIds.includes(item.id);
              const isQaChecked = state.completedQaIds.includes(item.id);

              if (item.src === 'flash') {
                const flipped = !!flippedCards[item.id];
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        <span>{topicLabel}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{item.ft === 'mn' ? 'Mnemonic' : item.sub || 'Flashcard'}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{item.ol ? 'OL Core' : 'HL Extension'}</span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-slate-900">{item.title}</h3>
                      {item.sub && item.ft === 'mn' && (
                        <p className="text-xs text-slate-600 mt-0.5">{item.sub}</p>
                      )}

                      {flipped ? (
                        <div
                          className="mt-3 rounded-lg border border-teal-200 bg-teal-50/50 p-3.5 text-sm text-slate-800 lcpe-prose"
                          dangerouslySetInnerHTML={{ __html: item.html }}
                        />
                      ) : (
                        <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
                          Recall the answer mentally, then flip to check and earn Revision XP &amp; Coins.
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() =>
                          setFlippedCards((p) => ({ ...p, [item.id]: !p[item.id] }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <FlipHorizontal className="h-3.5 w-3.5" />
                        {flipped ? 'Hide Answer' : 'Flip Card'}
                      </button>

                      <button
                        type="button"
                        disabled={isFlashMastered}
                        onClick={() => recordFlashcardMastered(item.id, item.topic)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                          isFlashMastered
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isFlashMastered ? 'Mastered' : 'Got It (+9 Coins)'}
                      </button>
                    </div>
                  </article>
                );
              }

              if (item.src === 'qa') {
                const revealed = !!revealedQas[item.id];
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold text-slate-500">
                        <span>{topicLabel}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>Exam Q&amp;A{item.verb ? ` (${item.verb})` : ''}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{item.ol ? 'OL Core' : 'HL Extension'}</span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.q}</h3>

                      <textarea
                        rows={2}
                        value={draftAnswers[item.id] || ''}
                        onChange={(e) =>
                          setDraftAnswers((p) => ({ ...p, [item.id]: e.target.value }))
                        }
                        placeholder="Draft key bullet points before revealing marking scheme..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400"
                      />

                      {revealed && (
                        <div className="space-y-2">
                          <div
                            className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 lcpe-prose"
                            dangerouslySetInnerHTML={{ __html: item.html }}
                          />
                          {item.mist && (
                            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                              <div
                                className="lcpe-prose"
                                dangerouslySetInnerHTML={{ __html: item.mist }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedQas((p) => ({ ...p, [item.id]: !p[item.id] }))
                          }
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {revealed ? 'Hide Answer' : 'Reveal Answer'}
                        </button>
                        {item.refs && item.refs[0] && (
                          <a
                            href={getExamPaperUrl(item.refs[0], item.ol ? 'ol' : 'hl', 'ep')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                          >
                            {item.refs[0].y} Q{item.refs[0].q}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isQaChecked}
                        onClick={() => {
                          setRevealedQas((p) => ({ ...p, [item.id]: true }));
                          recordQaSelfCheck(item.id, item.topic);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-default ${
                          isQaChecked
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isQaChecked ? 'Checked' : 'Self-Check (+12 Coins)'}
                      </button>
                    </div>
                  </article>
                );
              }

              // Book note or Slide summary
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-slate-500">
                      <span>{topicLabel}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span>
                        {item.src === 'book'
                          ? `Revision Book p.${item.page ?? '?'}`
                          : `Slide ${item.slide ?? '?'}`}
                      </span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span>{item.ol ? 'OL Core' : 'HL Extension'}</span>
                    </div>
                    {item.title && (
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
                    )}
                    <div
                      className="text-xs text-slate-700 lcpe-prose max-h-52 overflow-y-auto pr-1"
                      dangerouslySetInnerHTML={{ __html: item.html }}
                    />
                    {item.mist && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                        <div className="lcpe-prose" dangerouslySetInnerHTML={{ __html: item.mist }} />
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={isNoteRead}
                      onClick={() => recordNoteRead(item.id, item.topic)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-default ${
                        isNoteRead
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isNoteRead ? 'Studied' : 'Mark Studied (+5 Coins)'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {visibleCount < filteredItems.length && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 24)}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Load 24 more items ({filteredItems.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
