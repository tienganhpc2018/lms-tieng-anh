import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Clock,
  Award,
  RotateCcw,
  Sparkles,
  Lightbulb,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { generateSecretCodeMatrix, getStraightLineCells } from './secretCodeEngine';
import { playClick, playCorrect, playDeduct, playWinner } from '../../../utils/soundEffects';

const FOUND_PALETTE = [
  'bg-emerald-500 text-white border-emerald-600',
  'bg-amber-400 text-slate-950 border-amber-500',
  'bg-sky-500 text-white border-sky-600',
  'bg-teal-500 text-white border-teal-600',
  'bg-rose-500 text-white border-rose-600',
  'bg-lime-500 text-slate-950 border-lime-600',
];

export default function SecretCodePlayer({
  game,
  isTeacher = false,
  assessmentMode = false, // Khi true: KHÔNG lộ đáp án hay hiện từ khóa gốc
  studentName = 'Học sinh',
  onClose,
  onSubmitResult,
}) {
  const containerRef = useRef(null);
  const config = game?.config || {};
  const boards = config.boards || [];

  const [boardIndex, setBoardIndex] = useState(0);
  const [foundIds, setFoundIds] = useState([]);
  const [dragStart, setDragStart] = useState(null);
  const [dragEnd, setDragEnd] = useState(null);
  const [revealedHintIds, setRevealedHintIds] = useState([]);
  const [score, setScore] = useState(0);
  const [totalFoundAllBoards, setTotalFoundAllBoards] = useState(0);
  const [timeLeft, setTimeLeft] = useState(config.timeLimitSec || 240);
  const [soundOn, setSoundOn] = useState(config.soundEnabled !== false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const activeBoard = boards[boardIndex] || boards[0];

  const matrix = useMemo(() => {
    if (!activeBoard) return null;
    return generateSecretCodeMatrix(activeBoard.words || [], {
      gridSize: config.gridSize || 10,
      directions: config.directions || {},
      seed: (config.matrixSeed || 42) + boardIndex * 17,
    });
  }, [activeBoard, config.gridSize, config.directions, config.matrixSeed, boardIndex]);

  const totalWordsAcrossBoards = useMemo(
    () => boards.reduce((sum, b) => sum + (b.words?.length || 0), 0),
    [boards]
  );

  // Đồng hồ đếm ngược
  useEffect(() => {
    if (isFinished || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setIsFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [isFinished, timeLeft]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch (e) {}
  };

  // Các ô đang được kéo chuột / vuốt
  const activeSelectionCells = useMemo(() => {
    if (!dragStart || !dragEnd) return [];
    return getStraightLineCells(dragStart, dragEnd);
  }, [dragStart, dragEnd]);

  const activeSelectionSet = useMemo(
    () => new Set(activeSelectionCells.map((c) => `${c.r}-${c.c}`)),
    [activeSelectionCells]
  );

  // Bản đồ màu của các ô đã tìm thấy trên bảng hiện tại
  const foundCellColorMap = useMemo(() => {
    const map = {};
    if (!matrix) return map;
    matrix.placements.forEach((p, idx) => {
      if (!foundIds.includes(p.id)) return;
      const cls = FOUND_PALETTE[idx % FOUND_PALETTE.length];
      p.cells.forEach(({ r, c }) => {
        map[`${r}-${c}`] = cls;
      });
    });
    return map;
  }, [matrix, foundIds]);

  const finishEntireGame = (finalScore, finalFoundCount) => {
    setIsFinished(true);
    if (soundOn) playWinner();
    confetti({ particleCount: 95, spread: 80, origin: { y: 0.6 } });
    onSubmitResult?.({
      gameId: game.id,
      gameTitle: game.title,
      gameType: 'secret-code',
      studentName,
      score: finalScore,
      solvedCount: finalFoundCount,
      totalItems: totalWordsAcrossBoards,
      timeSpentSec: (config.timeLimitSec || 240) - timeLeft,
    });
  };

  // Kiểm tra đường kéo vừa thả tay có khớp từ ẩn nào không
  const finalizeSelection = () => {
    if (!dragStart || !dragEnd || !matrix) {
      setDragStart(null);
      setDragEnd(null);
      return;
    }

    const cells = getStraightLineCells(dragStart, dragEnd);
    const forwardWord = cells.map(({ r, c }) => matrix.grid[r]?.[c] || '').join('');
    const backwardWord = forwardWord.split('').reverse().join('');

    const matched = matrix.placements.find(
      (p) => !foundIds.includes(p.id) && (p.word === forwardWord || p.word === backwardWord)
    );

    if (matched) {
      if (soundOn) playCorrect();
      const nextFound = [...foundIds, matched.id];
      const added = config.pointsPerWord || 15;
      const nextScore = score + added;
      const nextTotalFound = totalFoundAllBoards + 1;

      setFoundIds(nextFound);
      setScore(nextScore);
      setTotalFoundAllBoards(nextTotalFound);
      setToastMsg(`✨ Tìm thấy "${matched.word}"! +${added} điểm`);
      setTimeout(() => setToastMsg(''), 2200);

      // Kiểm tra hoàn thành bảng hiện tại
      if (nextFound.length >= matrix.placements.length) {
        if (boardIndex + 1 < boards.length) {
          setTimeout(() => {
            setBoardIndex((i) => i + 1);
            setFoundIds([]);
            setRevealedHintIds([]);
          }, 900);
        } else {
          finishEntireGame(nextScore, nextTotalFound);
        }
      }
    } else if (cells.length >= 2) {
      if (soundOn) playDeduct();
    }

    setDragStart(null);
    setDragEnd(null);
  };

  // Hỗ trợ vuốt cảm ứng (Touch Swipe) mượt mà trên điện thoại / máy tính bảng
  const handleTouchMove = (e) => {
    if (!dragStart) return;
    const touch = e.touches[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    if (el && el.dataset?.cellRow !== undefined && el.dataset?.cellCol !== undefined) {
      setDragEnd({
        r: Number(el.dataset.cellRow),
        c: Number(el.dataset.cellCol),
      });
    }
  };

  const handleReset = () => {
    if (soundOn) playClick();
    setBoardIndex(0);
    setFoundIds([]);
    setRevealedHintIds([]);
    setDragStart(null);
    setDragEnd(null);
    setScore(0);
    setTotalFoundAllBoards(0);
    setTimeLeft(config.timeLimitSec || 240);
    setIsFinished(false);
    setToastMsg('');
  };

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none"
      onMouseUp={finalizeSelection}
      onTouchEnd={finalizeSelection}
    >
      <div
        ref={containerRef}
        className={`w-full h-full bg-slate-50 flex flex-col overflow-hidden shadow-2xl border-2 border-teal-500/50 ${
          isFullscreen ? 'rounded-none' : 'max-w-6xl max-h-[92vh] rounded-3xl'
        }`}
      >
        {/* TOP BAR */}
        <div className="bg-gradient-to-r from-teal-800 via-emerald-800 to-emerald-900 text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                🔐 KHÓA BÍ MẬT • BẢNG {boardIndex + 1}/{boards.length}
              </span>
              {assessmentMode && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/90 text-white text-[10px] font-black">
                  🔒 Chế độ Đánh giá
                </span>
              )}
            </div>
            <h2 className="text-sm sm:text-lg font-black leading-tight mt-0.5">
              {game.title} — {activeBoard?.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-white/15 font-mono font-black text-xs flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              <span>{formatClock(timeLeft)}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center space-x-1.5">
              <Award className="w-3.5 h-3.5" />
              <span>{score} đ</span>
            </div>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center space-x-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Đóng</span>
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* MA TRẬN KÉO CHUỘT / VUỐT (7 CỘT) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 flex flex-col items-center justify-center relative">
            <div className="w-full flex items-center justify-between mb-3 text-xs">
              <span className="font-black text-emerald-900">
                🖱️ Giữ chuột kéo thẳng (hoặc vuốt tay) qua chữ cái để mở khóa!
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-black">
                {foundIds.length}/{matrix?.placements?.length || 0} từ
              </span>
            </div>

            {toastMsg && (
              <div className="mb-3 px-4 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-black shadow-md animate-bounce">
                {toastMsg}
              </div>
            )}

            {matrix && (
              <div
                className="inline-grid gap-1 sm:gap-1.5 touch-none p-2.5 rounded-2xl bg-emerald-950/5 border border-emerald-200"
                style={{
                  gridTemplateColumns: `repeat(${matrix.size}, minmax(28px, 42px))`,
                }}
                onTouchMove={handleTouchMove}
              >
                {matrix.grid.map((rowArr, r) =>
                  rowArr.map((ch, c) => {
                    const key = `${r}-${c}`;
                    const isSelecting = activeSelectionSet.has(key);
                    const foundClass = foundCellColorMap[key];

                    return (
                      <div
                        key={key}
                        data-cell-row={r}
                        data-cell-col={c}
                        onMouseDown={() => {
                          setDragStart({ r, c });
                          setDragEnd({ r, c });
                        }}
                        onMouseEnter={() => {
                          if (dragStart) setDragEnd({ r, c });
                        }}
                        onTouchStart={() => {
                          setDragStart({ r, c });
                          setDragEnd({ r, c });
                        }}
                        className={`aspect-square rounded-xl font-mono font-black text-sm sm:text-base flex items-center justify-center border-2 transition-transform cursor-pointer ${
                          isSelecting
                            ? 'bg-amber-400 text-slate-950 border-amber-500 scale-105 shadow-md'
                            : foundClass
                            ? `${foundClass} shadow-xs`
                            : 'bg-white hover:bg-emerald-50 text-slate-800 border-slate-200'
                        }`}
                      >
                        {ch}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* CỘT PHẢI: CÂU HỎI & GỢI Ý TỪ CẦN TÌM (5 CỘT) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Các từ khóa cần giải mã ({foundIds.length}/{matrix?.placements?.length || 0})
                </h3>
                {boards.length > 1 && boardIndex + 1 < boards.length && isTeacher && !assessmentMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setBoardIndex((i) => i + 1);
                      setFoundIds([]);
                      setRevealedHintIds([]);
                    }}
                    className="text-xs font-black text-emerald-700 hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    <span>Bảng kế tiếp</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {(matrix?.placements || []).map((p, idx) => {
                  const isFound = foundIds.includes(p.id);
                  const isHintShown = revealedHintIds.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-2xl border transition space-y-1.5 ${
                        isFound
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-slate-800">
                          <span className="inline-block w-5 h-5 rounded-md bg-emerald-700 text-white text-[10px] font-black text-center leading-5 mr-1.5">
                            {idx + 1}
                          </span>
                          {p.clue || `Từ bí mật gồm ${p.word.length} chữ cái`}
                        </div>

                        {isFound ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-mono font-black text-[11px] flex items-center space-x-1 shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{p.word}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 font-bold text-[10px] shrink-0">
                            {p.word.length} chữ
                          </span>
                        )}
                      </div>

                      {!isFound && !assessmentMode && p.hint && (
                        <div>
                          {isHintShown ? (
                            <span className="text-[11px] font-mono font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                              Gợi ý: {p.hint}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRevealedHintIds((prev) => [...prev, p.id])}
                              className="text-[11px] font-bold text-amber-700 hover:underline flex items-center space-x-1 cursor-pointer"
                            >
                              <Lightbulb className="w-3 h-3" />
                              <span>Xem gợi ý ký tự</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {isFinished && (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-teal-700 to-emerald-800 text-white text-center space-y-2 shadow-lg">
                <Sparkles className="w-7 h-7 text-amber-300 mx-auto" />
                <h3 className="text-lg font-black">GIẢI MÃ KHÓA BÍ MẬT THÀNH CÔNG! 🎉</h3>
                <p className="text-xs text-emerald-100">
                  Tổng điểm: <b className="text-amber-300 text-base">{score} điểm</b> • Đã giải mã{' '}
                  <b>
                    {totalFoundAllBoards}/{totalWordsAcrossBoards}
                  </b>{' '}
                  từ khóa
                </p>
                <div className="pt-2 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    Chơi lại
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-white/20 text-white font-bold text-xs cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
