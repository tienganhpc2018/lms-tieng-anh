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
  Key,
  CheckCircle2,
  Eye,
  RotateCcw,
  Sparkles,
  Headphones,
} from 'lucide-react';
import {
  computeKeywordCrosswordLayout,
  extractAdvancedGridClues,
  sanitizeCrosswordAnswer,
} from './crosswordLayoutEngine';
import { playClick, playCorrect, playDeduct, playWinner } from '../../../utils/soundEffects';

export default function CrosswordPlayer({
  game,
  isTeacher = false,
  assessmentMode = false, // Khi true (chế độ đánh giá học sinh): KHÔNG BAO GIỜ lộ đáp án!
  studentName = 'Học sinh',
  onClose,
  onSubmitResult,
}) {
  const containerRef = useRef(null);
  const config = game?.config || {};
  const isGridMode = config.mode === 'grid';

  const keywordLayout = useMemo(() => computeKeywordCrosswordLayout(config), [config]);
  const advancedEntries = useMemo(
    () => extractAdvancedGridClues(config.advancedGrid || []),
    [config.advancedGrid]
  );

  // Danh sách các mục cần giải (hàng ngang hoặc mục lưới)
  const items = useMemo(() => {
    if (isGridMode) {
      return advancedEntries.map((e) => ({
        id: e.id,
        label: `${e.number} ${e.direction === 'across' ? 'Ngang' : 'Dọc'}`,
        answer: e.answer,
        clue: config.advancedClues?.[e.id] || `Từ gồm ${e.answer.length} chữ cái`,
        imageUrl: '',
        audioUrl: '',
        useTts: true,
        gridMeta: e,
      }));
    }
    return keywordLayout.rows.map((r, idx) => ({
      id: r.id,
      label: `Hàng ${idx + 1}`,
      answer: r.cleanAnswer,
      clue: r.clue || `Hàng ngang số ${idx + 1} (${r.cleanAnswer.length} chữ cái)`,
      imageUrl: r.imageUrl,
      audioUrl: r.audioUrl,
      useTts: r.useTts !== false,
    }));
  }, [isGridMode, advancedEntries, keywordLayout, config.advancedClues]);

  const [solvedIds, setSolvedIds] = useState([]);
  const [selectedId, setSelectedId] = useState(() => items[0]?.id || null);
  const [answerInput, setAnswerInput] = useState('');
  const [keywordInput, setKeywordInput] = useState('');
  const [keywordSolved, setKeywordSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [feedback, setFeedback] = useState(null); // { type: 'ok'|'err', text }
  const [timeLeft, setTimeLeft] = useState(config.timeLimitSec || 300);
  const [soundOn, setSoundOn] = useState(config.soundEnabled !== false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const selectedItem = items.find((i) => i.id === selectedId) || items[0];
  const canRevealAnswers = isTeacher && !assessmentMode;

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

  // Phát âm thanh gợi ý (MP3 URL hoặc Web Speech TTS tiếng Anh/Việt)
  const handlePlayClueAudio = (item) => {
    if (!item) return;
    if (item.audioUrl) {
      try {
        const audio = new Audio(item.audioUrl);
        audio.play();
      } catch (e) {}
      return;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(item.clue);
      utter.lang = 'vi-VN';
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    }
  };

  const triggerVictory = (finalScore) => {
    setIsFinished(true);
    if (soundOn) playWinner();
    confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
    onSubmitResult?.({
      gameId: game.id,
      gameTitle: game.title,
      gameType: 'crossword',
      studentName,
      score: finalScore,
      solvedCount: items.length,
      totalItems: items.length,
      wrongCount,
      timeSpentSec: (config.timeLimitSec || 300) - timeLeft,
    });
  };

  const handleSubmitRowAnswer = (e) => {
    e.preventDefault();
    if (!selectedItem || solvedIds.includes(selectedItem.id)) return;
    const guess = sanitizeCrosswordAnswer(answerInput);
    if (!guess) return;

    if (guess === selectedItem.answer) {
      if (soundOn) playCorrect();
      const nextSolved = [...solvedIds, selectedItem.id];
      const added = config.pointsPerRow || 10;
      const nextScore = score + added;
      setSolvedIds(nextSolved);
      setScore(nextScore);
      setAnswerInput('');
      setFeedback({ type: 'ok', text: `Chính xác! +${added} điểm 🎉` });

      const nextUnsolved = items.find((it) => !nextSolved.includes(it.id));
      if (nextUnsolved) {
        setSelectedId(nextUnsolved.id);
      } else if (isGridMode || keywordSolved || !keywordLayout.keyword) {
        triggerVictory(nextScore);
      }
    } else {
      if (soundOn) playDeduct();
      setWrongCount((w) => w + 1);
      setFeedback({ type: 'err', text: 'Chưa chính xác! Hãy thử lại nhé.' });
    }
  };

  // Giáo viên trình chiếu mở nhanh 1 hàng (CHỈ khả dụng khi isTeacher && !assessmentMode)
  const handleTeacherRevealRow = (item) => {
    if (!canRevealAnswers || !item) return;
    if (solvedIds.includes(item.id)) return;
    if (soundOn) playCorrect();
    const nextSolved = [...solvedIds, item.id];
    const nextScore = score + (config.pointsPerRow || 10);
    setSolvedIds(nextSolved);
    setScore(nextScore);
    setFeedback({ type: 'ok', text: `Đã mở ô chữ ${item.label}!` });
  };

  const handleSolveKeyword = (e) => {
    e.preventDefault();
    if (isGridMode || keywordSolved || !keywordLayout.keyword) return;
    const guess = sanitizeCrosswordAnswer(keywordInput);
    if (!guess) return;

    if (guess === keywordLayout.keyword) {
      const bonus = config.keywordBonusPoints || 30;
      const nextScore = score + bonus;
      setKeywordSolved(true);
      setSolvedIds(items.map((i) => i.id));
      setScore(nextScore);
      setFeedback({ type: 'ok', text: `XUẤT SẮC! Giải đúng từ khóa dọc "${keywordLayout.keyword}" (+${bonus} điểm)!` });
      triggerVictory(nextScore);
    } else {
      if (soundOn) playDeduct();
      setWrongCount((w) => w + 1);
      setFeedback({ type: 'err', text: 'Từ khóa dọc chưa đúng, hãy mở thêm gợi ý nhé!' });
    }
  };

  const handleReset = () => {
    if (soundOn) playClick();
    setSolvedIds([]);
    setSelectedId(items[0]?.id || null);
    setAnswerInput('');
    setKeywordInput('');
    setKeywordSolved(false);
    setScore(0);
    setWrongCount(0);
    setFeedback(null);
    setTimeLeft(config.timeLimitSec || 300);
    setIsFinished(false);
  };

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Kiểm tra 1 ô trong chế độ Grid 2D đã được giải chưa
  const isGridCellSolved = (r, c) => {
    return items.some((it) => {
      if (!solvedIds.includes(it.id) || !it.gridMeta) return false;
      const { row, col, direction, answer } = it.gridMeta;
      if (direction === 'across') {
        return r === row && c >= col && c < col + answer.length;
      }
      return c === col && r >= row && r < row + answer.length;
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div
        ref={containerRef}
        className={`w-full h-full bg-slate-50 flex flex-col overflow-hidden shadow-2xl border-2 border-emerald-500/50 ${
          isFullscreen ? 'rounded-none' : 'max-w-6xl max-h-[90vh] rounded-3xl'
        }`}
      >
        {/* TOP BAR */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                🧩 Ô CHỮ KIẾN THỨC
              </span>
              {assessmentMode && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/90 text-white text-[10px] font-black">
                  🔒 Chế độ Đánh giá (Ẩn đáp án)
                </span>
              )}
              <span className="text-[11px] text-emerald-100 font-bold">
                {game.subject} • {game.grade} {game.unit ? `• ${game.unit}` : ''}
              </span>
            </div>
            <h2 className="text-sm sm:text-lg font-black leading-tight mt-0.5">{game.title}</h2>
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
              title="Bật/tắt âm thanh"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
              title="Chơi lại từ đầu"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
              title="Toàn màn hình"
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

        {/* MAIN CONTENT */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* BẢNG Ô CHỮ TRUNG TÂM (7 CỘT) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-black text-emerald-900 uppercase tracking-wider">
                  Bảng ô chữ ({solvedIds.length}/{items.length} đã mở)
                </span>
                {!isGridMode && keywordLayout.keyword && (
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                    Cột màu vàng = Từ khóa bí mật ({keywordLayout.keyword.length} chữ)
                  </span>
                )}
              </div>

              {!isGridMode ? (
                <div className="overflow-x-auto pb-2">
                  <div className="space-y-2 inline-block min-w-full">
                    {keywordLayout.rows.map((row, idx) => {
                      const isSolved = solvedIds.includes(row.id) || keywordSolved;
                      const isActive = selectedId === row.id;
                      return (
                        <div
                          key={row.id}
                          onClick={() => {
                            if (soundOn) playClick();
                            setSelectedId(row.id);
                          }}
                          className={`flex items-center gap-1.5 p-1 rounded-xl transition cursor-pointer ${
                            isActive ? 'bg-emerald-50 ring-2 ring-emerald-400' : 'hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 transition ${
                              isSolved
                                ? 'bg-emerald-600 text-white'
                                : isActive
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {idx + 1}
                          </span>

                          {Array.from({ length: keywordLayout.totalCols }).map((_, cIdx) => {
                            const charIdx = cIdx - row.startCol;
                            const hasLetter = charIdx >= 0 && charIdx < row.cleanAnswer.length;
                            const isKeyCol = cIdx === keywordLayout.alignCol && hasLetter;

                            if (!hasLetter) {
                              return <div key={cIdx} className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />;
                            }

                            return (
                              <div
                                key={cIdx}
                                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl font-mono font-black text-sm sm:text-base flex items-center justify-center shrink-0 border-2 transition-all duration-300 ${
                                  isSolved
                                    ? isKeyCol
                                      ? 'bg-amber-400 text-slate-950 border-amber-500 scale-105 shadow-md'
                                      : 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                                    : isKeyCol
                                    ? 'bg-amber-100 text-amber-400 border-amber-400'
                                    : 'bg-slate-100 text-slate-300 border-slate-300'
                                }`}
                              >
                                {isSolved ? row.cleanAnswer[charIdx] : ''}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto pb-2 flex justify-center">
                  <div
                    className="inline-grid gap-1.5"
                    style={{
                      gridTemplateColumns: `repeat(${config.advancedGrid?.[0]?.length || 9}, 38px)`,
                    }}
                  >
                    {(config.advancedGrid || []).map((rowArr, r) =>
                      rowArr.map((cell, c) => {
                        if (!cell) {
                          return <div key={`${r}-${c}`} className="w-9 h-9 rounded-lg bg-slate-800/90" />;
                        }
                        const solved = isGridCellSolved(r, c);
                        return (
                          <div
                            key={`${r}-${c}`}
                            className={`w-9 h-9 rounded-lg font-mono font-black text-base flex items-center justify-center border-2 ${
                              solved
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : 'bg-emerald-50 text-transparent border-emerald-300'
                            }`}
                          >
                            {solved ? cell : ''}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Ô GIẢI TỪ KHÓA DỌC BÍ MẬT */}
            {!isGridMode && keywordLayout.keyword && !keywordSolved && (
              <form
                onSubmit={handleSolveKeyword}
                className="mt-5 p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="flex items-center space-x-2 text-xs font-black text-amber-950 shrink-0">
                  <Key className="w-4 h-4 text-amber-600" />
                  <span>Giải từ khóa dọc:</span>
                </div>
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value.toUpperCase())}
                  placeholder={config.keywordHint || 'Nhập từ khóa dọc bí mật...'}
                  className="flex-1 px-3 py-2 rounded-xl border border-amber-300 bg-white font-mono font-black uppercase text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition cursor-pointer shrink-0"
                >
                  Mở khóa (+{config.keywordBonusPoints || 30}đ)
                </button>
              </form>
            )}
          </div>

          {/* CỘT PHẢI: CÂU HỎI ĐANG CHỌN & NHẬP ĐÁP ÁN (5 CỘT) */}
          <div className="lg:col-span-5 space-y-4">
            {selectedItem && (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 font-black text-xs">
                    {selectedItem.label} • {selectedItem.answer.length} chữ cái
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePlayClueAudio(selectedItem)}
                    className="px-3 py-1 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold flex items-center space-x-1 cursor-pointer"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>Nghe gợi ý</span>
                  </button>
                </div>

                <p className="text-base font-extrabold text-slate-900 leading-relaxed">
                  {selectedItem.clue}
                </p>

                {selectedItem.imageUrl && (
                  <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img
                      src={selectedItem.imageUrl}
                      alt="Gợi ý hình ảnh"
                      className="w-full max-h-44 object-contain"
                    />
                  </div>
                )}

                {!solvedIds.includes(selectedItem.id) ? (
                  <form onSubmit={handleSubmitRowAnswer} className="space-y-2.5">
                    <input
                      type="text"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value.toUpperCase())}
                      placeholder={`Nhập đáp án (${selectedItem.answer.length} chữ cái)...`}
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-emerald-300 font-mono font-black text-base uppercase tracking-widest focus:border-emerald-600 focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="submit"
                        className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition cursor-pointer"
                      >
                        Kiểm tra đáp án
                      </button>

                      {canRevealAnswers && (
                        <button
                          type="button"
                          onClick={() => handleTeacherRevealRow(selectedItem)}
                          className="px-3.5 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-black text-xs border border-amber-300 flex items-center space-x-1 cursor-pointer"
                          title="Chế độ Giáo viên trình chiếu: mở nhanh ô chữ hàng này"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Mở hàng này</span>
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-black text-xs flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Đã giải xong đáp án: {selectedItem.answer}</span>
                  </div>
                )}

                {feedback && (
                  <div
                    className={`p-3 rounded-xl text-xs font-extrabold ${
                      feedback.type === 'ok'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}
              </div>
            )}

            {/* Danh sách chọn nhanh các câu hỏi */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 space-y-2 max-h-60 overflow-y-auto">
              <div className="text-[11px] font-black text-slate-500 uppercase">
                Danh sách câu hỏi gợi ý:
              </div>
              {items.map((it) => {
                const done = solvedIds.includes(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setSelectedId(it.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs transition flex items-center justify-between cursor-pointer ${
                      selectedId === it.id
                        ? 'bg-emerald-600 text-white font-black'
                        : done
                        ? 'bg-emerald-50 text-emerald-800 font-bold'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold'
                    }`}
                  >
                    <span className="truncate pr-2">
                      {it.label}: {it.clue}
                    </span>
                    <span className="shrink-0">{done ? '✓' : `${it.answer.length} ô`}</span>
                  </button>
                );
              })}
            </div>

            {isFinished && (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-emerald-700 to-teal-800 text-white text-center space-y-2 shadow-lg">
                <Sparkles className="w-7 h-7 text-amber-300 mx-auto" />
                <h3 className="text-lg font-black">HOÀN THÀNH Ô CHỮ! 🎉</h3>
                <p className="text-xs text-emerald-100">
                  Tổng điểm trò chơi: <b className="text-amber-300 text-base">{score} điểm</b> • Đã mở{' '}
                  <b>
                    {solvedIds.length}/{items.length}
                  </b>{' '}
                  câu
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
