import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Gamepad2,
  HelpCircle,
  RotateCcw,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { ALL_IPL_PLAYERS } from '../data/players';
import {
  CAREER_PATH_QUESTIONS,
  GRID_PUZZLES,
  ODD_ONE_OUT_QUESTIONS,
} from '../data/miniGamesData';
import { loadMiniGameStats, saveMiniGameStats } from '../utils/storage';

type GameId = 'GRID' | 'HIGHER_LOWER' | 'CAREER_PATH' | 'ODD_ONE_OUT';

export const MiniGamesPage: React.FC = () => {
  const [activeGame, setActiveGame] = useState<GameId>('GRID');
  const [stats, setStats] = useState(loadMiniGameStats);

  // 1. Cricket Grid state
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [gridCells, setGridCells] = useState<Array<string | null>>(Array(9).fill(null));
  const [guessesLeft, setGuessesLeft] = useState(9);
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [gridQuery, setGridQuery] = useState('');
  const [gridFeedback, setGridFeedback] = useState<string | null>(null);

  const puzzle = GRID_PUZZLES[puzzleIndex];
  const gridFilledCount = gridCells.filter(Boolean).length;

  const gridSuggestions = useMemo(() => {
    const q = gridQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_IPL_PLAYERS.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6);
  }, [gridQuery]);

  const submitGridGuess = (playerId: string) => {
    if (activeCell === null || guessesLeft <= 0) return;
    const player = ALL_IPL_PLAYERS.find((p) => p.id === playerId);
    if (!player) return;

    const row = Math.floor(activeCell / 3);
    const col = activeCell % 3;
    const alreadyUsed = gridCells.includes(player.name);
    if (alreadyUsed) {
      setGridFeedback(`${player.name} is already placed on the grid.`);
      return;
    }

    setGuessesLeft((g) => g - 1);
    const valid = puzzle.rows[row].check(player) && puzzle.cols[col].check(player);
    if (valid) {
      const next = [...gridCells];
      next[activeCell] = player.name;
      setGridCells(next);
      setGridFeedback(`Correct! ${player.name} fits ${puzzle.rows[row].label} × ${puzzle.cols[col].label}.`);
      setActiveCell(null);
      setGridQuery('');
      const count = next.filter(Boolean).length;
      if (count > stats.gridBest) {
        const updated = { ...stats, gridBest: count };
        setStats(updated);
        saveMiniGameStats(updated);
      }
    } else {
      setGridFeedback(`Incorrect — ${player.name} doesn't match both criteria.`);
    }
  };

  const resetGrid = (nextIdx = puzzleIndex) => {
    setPuzzleIndex(nextIdx);
    setGridCells(Array(9).fill(null));
    setGuessesLeft(9);
    setActiveCell(null);
    setGridQuery('');
    setGridFeedback(null);
  };

  // 2. Higher or Lower state
  const [hlPair, setHlPair] = useState(() => [0, 1]);
  const [hlMetric, setHlMetric] = useState<'runs' | 'sixes' | 'wickets'>('runs');
  const [hlStreak, setHlStreak] = useState(0);
  const [hlTimer, setHlTimer] = useState(10);
  const [hlOver, setHlOver] = useState(false);

  const hlPool = useMemo(() => ALL_IPL_PLAYERS.filter((p) => p.stats.matches >= 15), []);

  const nextHlRound = (nextStreak: number) => {
    const metrics: Array<'runs' | 'sixes' | 'wickets'> = ['runs', 'sixes', 'wickets'];
    const metric = metrics[Math.floor(Math.random() * metrics.length)];
    const a = Math.floor(Math.random() * hlPool.length);
    let b = Math.floor(Math.random() * hlPool.length);
    if (b === a) b = (a + 1) % hlPool.length;
    setHlPair([a, b]);
    setHlMetric(metric);
    setHlStreak(nextStreak);
    setHlTimer(10);
  };

  useEffect(() => {
    if (activeGame !== 'HIGHER_LOWER' || hlOver) return;
    const id = window.setInterval(() => {
      setHlTimer((t) => {
        if (t <= 1) {
          setHlOver(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeGame, hlOver, hlPair]);

  const answerHl = (pickSecondHigher: boolean) => {
    if (hlOver) return;
    const p1 = hlPool[hlPair[0]];
    const p2 = hlPool[hlPair[1]];
    const v1 = hlMetric === 'sixes' ? p1.stats.sixes ?? 0 : p1.stats[hlMetric];
    const v2 = hlMetric === 'sixes' ? p2.stats.sixes ?? 0 : p2.stats[hlMetric];

    const correct = pickSecondHigher ? v2 >= v1 : v2 <= v1;
    if (correct) {
      const nextStreak = hlStreak + 1;
      if (nextStreak > stats.higherLowerBest) {
        const updated = { ...stats, higherLowerBest: nextStreak };
        setStats(updated);
        saveMiniGameStats(updated);
      }
      nextHlRound(nextStreak);
    } else {
      setHlOver(true);
    }
  };

  // 3. Career Path state
  const [cpIdx, setCpIdx] = useState(0);
  const [cpCluesShown, setCpCluesShown] = useState(1);
  const [cpGuess, setCpGuess] = useState('');
  const [cpStatus, setCpStatus] = useState<'PLAYING' | 'WON' | 'LOST'>('PLAYING');

  const cpQ = CAREER_PATH_QUESTIONS[cpIdx];
  const cpSuggestions = useMemo(() => {
    const q = cpGuess.trim().toLowerCase();
    if (!q) return [];
    return ALL_IPL_PLAYERS.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5);
  }, [cpGuess]);

  const submitCareerGuess = (name: string) => {
    if (cpStatus !== 'PLAYING') return;
    if (name.trim().toLowerCase() === cpQ.name.toLowerCase()) {
      setCpStatus('WON');
      const updated = { ...stats, careerPathSolved: stats.careerPathSolved + 1 };
      setStats(updated);
      saveMiniGameStats(updated);
    } else if (cpCluesShown < cpQ.clues.length) {
      setCpCluesShown((c) => c + 1);
      setCpGuess('');
    } else {
      setCpStatus('LOST');
    }
  };

  // 4. Odd One Out state
  const [oooIdx, setOooIdx] = useState(0);
  const [oooScore, setOooScore] = useState(0);
  const [oooResult, setOooResult] = useState<string | null>(null);
  const [oooTimer, setOooTimer] = useState(10);

  const oooQ = ODD_ONE_OUT_QUESTIONS[oooIdx];

  useEffect(() => {
    if (activeGame !== 'ODD_ONE_OUT' || oooResult) return;
    const id = window.setInterval(() => {
      setOooTimer((t) => {
        if (t <= 1) {
          setOooResult('Time up!');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeGame, oooResult, oooIdx]);

  const answerOoo = (opt: (typeof oooQ.options)[number]) => {
    if (oooResult) return;
    if (opt.isOdd) {
      const next = oooScore + 1;
      setOooScore(next);
      setOooResult(`Correct! ${opt.name}: ${opt.note}`);
      if (next > stats.oddOneOutBest) {
        const updated = { ...stats, oddOneOutBest: next };
        setStats(updated);
        saveMiniGameStats(updated);
      }
    } else {
      setOooScore(0);
      setOooResult(`Wrong — ${opt.note}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase">
            <Gamepad2 className="w-4 h-4" /> Solo Cricket Arcade
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-white mt-1">
            Solo Mini Games
          </h1>
          <p className="text-xs text-slate-400">
            Test your IPL knowledge between auctions with 4 fast arcade modes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'GRID', label: 'Cricket Grid' },
              { id: 'HIGHER_LOWER', label: 'Higher or Lower' },
              { id: 'CAREER_PATH', label: 'Career Path' },
              { id: 'ODD_ONE_OUT', label: 'Odd One Out' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              onClick={() => setActiveGame(g.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                activeGame === g.id
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-[#0B0E12] text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. CRICKET GRID */}
      {activeGame === 'GRID' && (
        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black uppercase text-white">
                Cricket Grid — {puzzle.title}
              </h2>
              <p className="text-xs text-slate-400">
                Fill all 9 cells in 9 guesses. Best score: {stats.gridBest}/9
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-800 text-xs font-bold text-emerald-400">
                {gridFilledCount}/9 Filled • {guessesLeft} Guesses Left
              </span>
              <button
                onClick={() => resetGrid((puzzleIndex + 1) % GRID_PUZZLES.length)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> New Board
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[540px] grid grid-cols-4 gap-2">
              <div />
              {puzzle.cols.map((c) => (
                <div
                  key={c.label}
                  className="p-2.5 rounded-xl bg-[#0B0E12] border border-slate-800 text-center text-xs font-bold text-emerald-400 flex items-center justify-center"
                >
                  {c.label}
                </div>
              ))}

              {puzzle.rows.map((r, rIdx) => (
                <React.Fragment key={r.label}>
                  <div className="p-2.5 rounded-xl bg-[#0B0E12] border border-slate-800 text-xs font-bold text-slate-200 flex items-center justify-center text-center">
                    {r.label}
                  </div>
                  {puzzle.cols.map((_, cIdx) => {
                    const cellIdx = rIdx * 3 + cIdx;
                    const val = gridCells[cellIdx];
                    const isSelected = activeCell === cellIdx;
                    return (
                      <button
                        key={cellIdx}
                        disabled={Boolean(val) || guessesLeft <= 0}
                        onClick={() => {
                          setActiveCell(cellIdx);
                          setGridFeedback(null);
                        }}
                        className={`h-20 rounded-xl border text-xs font-bold p-2 flex items-center justify-center text-center transition-all ${
                          val
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                            : isSelected
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E12] border-slate-800 hover:border-slate-600 text-slate-400'
                        }`}
                      >
                        {val ?? 'Tap to Guess'}
                      </button>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>

          {activeCell !== null && guessesLeft > 0 && (
            <div className="p-4 rounded-xl bg-[#0B0E12] border border-slate-700 space-y-2">
              <div className="text-xs font-bold text-white">
                Guessing: {puzzle.rows[Math.floor(activeCell / 3)].label} ×{' '}
                {puzzle.cols[activeCell % 3].label}
              </div>
              <input
                type="text"
                value={gridQuery}
                onChange={(e) => setGridQuery(e.target.value)}
                placeholder="Type IPL player name..."
                className="w-full px-3 py-2 rounded-lg bg-[#101418] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              {gridSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {gridSuggestions.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => submitGridGuess(p.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-400 text-xs font-semibold text-white"
                    >
                      {p.name} ({p.country})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {gridFeedback && (
            <div className="text-xs font-semibold text-amber-300">{gridFeedback}</div>
          )}
        </div>
      )}

      {/* 2. HIGHER OR LOWER */}
      {activeGame === 'HIGHER_LOWER' && (
        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black uppercase text-white">
                Higher or Lower — IPL {hlMetric.toUpperCase()}
              </h2>
              <p className="text-xs text-slate-400">
                Streak: <strong className="text-emerald-400">{hlStreak}</strong> • Best Streak:{' '}
                <strong className="text-amber-400">{stats.higherLowerBest}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-1.5 ${
                  hlTimer <= 3
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                    : 'bg-[#0B0E12] border-slate-800 text-white'
                }`}
              >
                <Timer className="w-3.5 h-3.5" /> {hlTimer}s
              </span>
            </div>
          </div>

          {(() => {
            const p1 = hlPool[hlPair[0]];
            const p2 = hlPool[hlPair[1]];
            const v1 = hlMetric === 'sixes' ? p1.stats.sixes ?? 0 : p1.stats[hlMetric];
            const v2 = hlMetric === 'sixes' ? p2.stats.sixes ?? 0 : p2.stats[hlMetric];

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-6 rounded-2xl bg-[#0B0E12] border border-slate-800 text-center space-y-2">
                  <div className="text-xs text-slate-400 uppercase font-bold">{p1.role}</div>
                  <div className="font-display text-3xl font-black text-white">{p1.name}</div>
                  <div className="text-xs text-slate-400">has</div>
                  <div className="font-display text-5xl font-black text-emerald-400 tabular-nums">
                    {v1.toLocaleString()}
                  </div>
                  <div className="text-xs font-bold uppercase text-slate-300">
                    IPL {hlMetric}
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-[#0B0E12] border border-slate-800 text-center space-y-3 flex flex-col justify-center">
                  <div className="text-xs text-slate-400 uppercase font-bold">{p2.role}</div>
                  <div className="font-display text-3xl font-black text-white">{p2.name}</div>
                  {hlOver ? (
                    <div className="space-y-3">
                      <div className="font-display text-4xl font-black text-rose-400 tabular-nums">
                        {v2.toLocaleString()} IPL {hlMetric}
                      </div>
                      <button
                        onClick={() => {
                          setHlOver(false);
                          nextHlRound(0);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
                      >
                        Play Again (Final Streak: {hlStreak})
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-center gap-3 pt-2">
                      <button
                        onClick={() => answerHl(true)}
                        className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                      >
                        ▲ HIGHER
                      </button>
                      <button
                        onClick={() => answerHl(false)}
                        className="px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs"
                      >
                        ▼ LOWER
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 3. CAREER PATH */}
      {activeGame === 'CAREER_PATH' && (
        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black uppercase text-white">
                Career Path — Who&apos;s This Cricketer?
              </h2>
              <p className="text-xs text-slate-400">
                Solved: <strong className="text-emerald-400">{stats.careerPathSolved}</strong>
              </p>
            </div>
            <button
              onClick={() => {
                setCpIdx((i) => (i + 1) % CAREER_PATH_QUESTIONS.length);
                setCpCluesShown(1);
                setCpGuess('');
                setCpStatus('PLAYING');
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white"
            >
              Next Player
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {cpQ.journey.map((step, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded-xl bg-[#0B0E12] border border-slate-700 text-xs font-bold text-emerald-400"
              >
                {step}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            {cpQ.clues.slice(0, cpCluesShown).map((c, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded-lg bg-[#0B0E12] border border-slate-800 text-xs text-slate-300 flex items-center gap-2"
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Clue {i + 1}: {c}
                </span>
              </div>
            ))}
          </div>

          {cpStatus === 'PLAYING' ? (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cpGuess}
                  onChange={(e) => setCpGuess(e.target.value)}
                  placeholder="Type cricketer name..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-[#0B0E12] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={() => submitCareerGuess(cpGuess)}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
                >
                  Submit
                </button>
              </div>
              {cpSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {cpSuggestions.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => submitCareerGuess(p.name)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:border-emerald-400"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between ${
                cpStatus === 'WON'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold">
                {cpStatus === 'WON' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                <span>
                  {cpStatus === 'WON' ? `Spot on! It's ${cpQ.name}.` : `Answer: ${cpQ.name}.`}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. ODD ONE OUT */}
      {activeGame === 'ODD_ONE_OUT' && (
        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black uppercase text-white">
                Odd One Out — {oooQ.franchiseName} ({oooQ.franchiseCode})
              </h2>
              <p className="text-xs text-slate-400">
                Spot the 1 player who NEVER played for {oooQ.franchiseCode}. Streak:{' '}
                <strong className="text-emerald-400">{oooScore}</strong> • Best:{' '}
                <strong className="text-amber-400">{stats.oddOneOutBest}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-800 text-xs font-mono font-bold text-white flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" /> {oooTimer}s
              </span>
              <button
                onClick={() => {
                  setOooIdx((i) => (i + 1) % ODD_ONE_OUT_QUESTIONS.length);
                  setOooResult(null);
                  setOooTimer(10);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black"
              >
                Next Question
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {oooQ.options.map((opt) => (
              <button
                key={opt.name}
                disabled={Boolean(oooResult)}
                onClick={() => answerOoo(opt)}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  oooResult
                    ? opt.isOdd
                      ? 'bg-emerald-500/15 border-emerald-500 text-white'
                      : 'bg-[#0B0E12] border-slate-800 text-slate-400'
                    : 'bg-[#0B0E12] border-slate-800 hover:border-emerald-500/50 text-white'
                }`}
              >
                <div className="text-sm font-bold">{opt.name}</div>
                {oooResult && (
                  <div className="text-[11px] text-slate-300 mt-1">{opt.note}</div>
                )}
              </button>
            ))}
          </div>

          {oooResult && (
            <div className="p-3 rounded-xl bg-[#0B0E12] border border-slate-700 text-xs font-bold text-amber-300 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-emerald-400" />
              <span>{oooResult}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
