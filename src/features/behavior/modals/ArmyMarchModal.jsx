import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Maximize2,
  Minimize2,
  Music,
  Volume2,
  VolumeX,
  X,
  FastForward,
  ListChecks,
  RotateCcw,
} from 'lucide-react';
import { SAMPLE_40_STUDENTS, SELECTION_MODES } from './army-march/armyMarchConfig';
import { ArmyMarchSimulation } from './army-march/marchSimulation';
import { marchAudio } from './army-march/marchAudioEngine';
import ArmyMarchCanvas from './army-march/ArmyMarchCanvas';
import ArmyMarchCutsceneOverlay from './army-march/ArmyMarchCutsceneOverlay';
import ArmyMarchLeaderboard from './army-march/ArmyMarchLeaderboard';
import ArmyMarchWinnerModal from './army-march/ArmyMarchWinnerModal';
import ArmyMarchStudentModal from './army-march/ArmyMarchStudentModal';

export default function ArmyMarchModal({
  isOpen,
  onClose,
  classes = [],
  currentClassId = null,
  students = [],
  onSelectClass,
  onAwardStudent,
  onMarkCalled,
}) {
  const containerRef = useRef(null);
  const simRef = useRef(null);

  const [selectionMode, setSelectionMode] = useState('last_1'); // 'last_1' | 'last_3' | 'first_1'
  const [roster, setRoster] = useState([]);
  const [excludedIds, setExcludedIds] = useState([]);
  const [calledIds, setCalledIds] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [phase, setPhase] = useState('READY');
  const [chosenStudents, setChosenStudents] = useState([]);
  const [isWinnerCardVisible, setIsWinnerCardVisible] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [eventToasts, setEventToasts] = useState([]);

  const [bgmOn, setBgmOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);

  const activeClass = classes.find((c) => c.id === currentClassId);
  const classLabel = activeClass?.name ? `Lớp ${activeClass.name}` : 'Lớp Hành Quân';

  // Đồng bộ danh sách học sinh từ Sổ Nề Nếp
  useEffect(() => {
    if (!isOpen) {
      marchAudio.stopAll();
      return;
    }
    const present = students.filter(
      (s) => s.status !== 'Absent_Perm' && s.status !== 'Absent_NoPerm'
    );
    const list =
      present.length >= 2
        ? present
        : students.length >= 2
        ? students
        : SAMPLE_40_STUDENTS;
    setRoster(list);
    setCalledIds(list.filter((s) => s.called_at).map((s) => s.id));
  }, [isOpen, students]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleCloseModal = useCallback(() => {
    marchAudio.stopAll();
    simRef.current = null;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose?.();
  }, [onClose]);

  // Hỗ trợ nhấn phím Esc để đóng thẻ kết quả hoặc thoát game nhanh
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        if (isStudentModalOpen) {
          setIsStudentModalOpen(false);
        } else if (isWinnerCardVisible) {
          setIsWinnerCardVisible(false);
        } else {
          handleCloseModal();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isStudentModalOpen, isWinnerCardVisible, handleCloseModal]);

  const startNewRound = useCallback(
    (sourceRoster, nextExcludedIds, modeOverride) => {
      const targetMode = modeOverride || selectionMode;
      const listToUse = (sourceRoster || roster).filter(
        (s) => !(nextExcludedIds || excludedIds).includes(s.id)
      );
      const effectiveList = listToUse.length >= 2 ? listToUse : sourceRoster || roster;
      if (!effectiveList || effectiveList.length === 0) return;

      marchAudio.stopAll();
      setEventToasts([]);
      setChosenStudents([]);
      setIsWinnerCardVisible(false);

      const sim = new ArmyMarchSimulation(
        effectiveList,
        {
          onPhaseChange: (nextPhase, info) => {
            setPhase(nextPhase);
            if (info?.chosenStudents) setChosenStudents(info.chosenStudents);
          },
          onRankingUpdate: (sorted) => {
            setRanking(sorted);
          },
          onSubtitleChange: (text) => {
            setSubtitle(text);
          },
          onEventToast: (msg) => {
            setEventToasts((prev) => [
              ...prev.slice(-3),
              { id: Date.now() + Math.random(), text: msg },
            ]);
          },
          onFinished: (winners) => {
            const list = Array.isArray(winners) ? winners : winners ? [winners] : [];
            setChosenStudents(list);
            setIsWinnerCardVisible(true);

            list.forEach((winner) => {
              setCalledIds((prev) =>
                prev.includes(winner.id) ? prev : [...prev, winner.id]
              );
              if (
                !String(winner.id).startsWith('sample-') &&
                !String(winner.id).startsWith('custom-')
              ) {
                onMarkCalled?.(winner.id);
              }
            });
          },
        },
        { selectionMode: targetMode }
      );

      simRef.current = sim;
      setRanking(sim.getSortedRanking());
      setPhase('INTRO');
      sim.start();
    },
    [roster, excludedIds, selectionMode, onMarkCalled]
  );

  useEffect(() => {
    if (isOpen && roster.length > 0 && !simRef.current) {
      startNewRound(roster, excludedIds, selectionMode);
    }
    if (!isOpen) {
      simRef.current = null;
      marchAudio.stopAll();
    }
  }, [isOpen, roster, excludedIds, selectionMode, startNewRound]);

  const handleSwitchMode = (nextMode) => {
    if (nextMode === selectionMode) return;
    setSelectionMode(nextMode);
    startNewRound(roster, excludedIds, nextMode);
  };

  const toggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    marchAudio.setBgmEnabled(next);
  };

  const toggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    marchAudio.setSfxEnabled(next);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch (e) {}
  };

  const handlePlayAgain = () => {
    startNewRound(roster, excludedIds, selectionMode);
  };

  const handleRestAndPlayAgain = () => {
    const chosenIds = chosenStudents.map((s) => s.id);
    const nextExcluded = Array.from(new Set([...excludedIds, ...chosenIds]));
    setExcludedIds(nextExcluded);
    startNewRound(roster, nextExcluded, selectionMode);
  };

  const handleApplyCustomList = (newList) => {
    setRoster(newList);
    setExcludedIds([]);
    startNewRound(newList, [], selectionMode);
  };

  const handleAwardBonus = (student, pts) => {
    if (
      !String(student.id).startsWith('sample-') &&
      !String(student.id).startsWith('custom-')
    ) {
      onAwardStudent?.(student.id, pts);
    }
  };

  if (!isOpen) return null;

  const isCutscene =
    phase === 'CUTSCENE_BINOCULARS' ||
    phase === 'CUTSCENE_SEARCH' ||
    phase === 'CUTSCENE_SANDAL' ||
    phase === 'CUTSCENE_CRY';

  const highlightChosenInBoard =
    phase === 'SUMMIT_COUNT' ||
    isCutscene ||
    phase === 'FINALE_RUN' ||
    phase === 'FINISHED';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-1 sm:p-3">
      <div
        ref={containerRef}
        className={`relative w-full h-full flex overflow-hidden bg-emerald-950 shadow-2xl border-2 border-emerald-700/60 ${
          isFullscreen
            ? 'rounded-none max-w-none max-h-none'
            : 'rounded-2xl max-w-[1440px] max-h-[860px]'
        }`}
      >
        {/* CỘT TRÁI: ★ BẢNG HÀNH QUÂN */}
        {!isCutscene && (
          <ArmyMarchLeaderboard
            ranking={ranking}
            highlightLast={highlightChosenInBoard}
            classLabel={classLabel}
            calledCount={calledIds.length}
          />
        )}

        {/* KHUNG SÂN KHẤU CHÍNH */}
        <div className="relative flex-1 h-full overflow-hidden bg-sky-200">
          <ArmyMarchCanvas simRef={simRef} />

          <ArmyMarchCutsceneOverlay phase={phase} chosenStudents={chosenStudents} />

          {/* THANH CHỌN NHANH 3 CHẾ ĐỘ (GÓC TRÁI TRÊN SÂN KHẤU) */}
          {!isCutscene && (
            <div className="absolute top-3 left-3 z-50 flex flex-wrap items-center gap-1 bg-slate-950/65 backdrop-blur-md p-1 rounded-full border border-white/20 shadow-lg">
              {SELECTION_MODES.map((m) => {
                const active = selectionMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSwitchMode(m.id)}
                    title={m.desc}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-black transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-400 text-slate-950 shadow-xs'
                        : 'text-white/90 hover:bg-white/15'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                );
              })}
            </div>
          )}

          {/* THANH ĐIỀU KHIỂN GÓC PHẢI TRÊN (Luôn nằm trên z-50 để bấm Đóng bất cứ lúc nào!) */}
          <div className="absolute top-3 right-3 z-50 flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setIsStudentModalOpen(true)}
                className="px-2.5 py-1.5 rounded-full bg-white/92 hover:bg-white text-slate-800 text-[11px] font-black shadow-md border border-slate-200/80 transition flex items-center space-x-1 cursor-pointer"
                title="Đổi lớp, chế độ hoặc nạp thử 40 học sinh"
              >
                <ListChecks className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden sm:inline">
                  Danh sách ({roster.length - excludedIds.length})
                </span>
              </button>

              {phase === 'MARCH' && (
                <button
                  type="button"
                  onClick={() => simRef.current?.skipToCutscenes()}
                  className="px-2.5 py-1.5 rounded-full bg-amber-400/95 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-md transition flex items-center space-x-1 cursor-pointer"
                  title="Tua nhanh tới kết quả"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Tua nhanh</span>
                </button>
              )}

              {phase === 'FINISHED' && !isWinnerCardVisible && (
                <button
                  type="button"
                  onClick={() => setIsWinnerCardVisible(true)}
                  className="px-2.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-md transition cursor-pointer"
                >
                  Xem kết quả
                </button>
              )}

              <button
                type="button"
                onClick={handlePlayAgain}
                className="px-2.5 py-1.5 rounded-full bg-white/92 hover:bg-white text-slate-800 text-[11px] font-black shadow-md border border-slate-200/80 transition flex items-center space-x-1 cursor-pointer"
                title="Hành quân lại từ đầu"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden md:inline">Chạy lại</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-2.5 py-1.5 rounded-full bg-white/92 hover:bg-white text-slate-800 text-[11px] font-black shadow-md border border-slate-200/80 transition flex items-center space-x-1 cursor-pointer"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Thoát toàn màn hình</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Toàn màn hình</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={toggleBgm}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-black shadow-md border transition flex items-center space-x-1 cursor-pointer ${
                  bgmOn
                    ? 'bg-white/92 hover:bg-white text-emerald-900 border-slate-200/80'
                    : 'bg-slate-800/85 text-slate-300 border-slate-600'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>{bgmOn ? 'Nhạc bật' : 'Nhạc tắt'}</span>
              </button>

              <button
                type="button"
                onClick={toggleSfx}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-black shadow-md border transition flex items-center space-x-1 cursor-pointer ${
                  sfxOn
                    ? 'bg-white/92 hover:bg-white text-emerald-900 border-slate-200/80'
                    : 'bg-slate-800/85 text-slate-300 border-slate-600'
                }`}
              >
                {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{sfxOn ? 'Âm thanh bật' : 'Âm thanh tắt'}</span>
              </button>

              <button
                type="button"
                onClick={handleCloseModal}
                className="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black shadow-md border border-rose-400/70 transition flex items-center space-x-1 cursor-pointer"
                title="Đóng trò chơi quay về Sổ Nề Nếp"
              >
                <X className="w-3.5 h-3.5" />
                <span>Đóng</span>
              </button>
            </div>

            {!isCutscene && eventToasts.length > 0 && (
              <div className="flex flex-col items-end gap-1 pointer-events-none">
                {eventToasts.map((toast) => (
                  <div
                    key={toast.id}
                    className="px-3 py-1 rounded-full bg-white/90 text-slate-800 text-[11px] font-bold shadow-sm border border-amber-300/70"
                  >
                    {toast.text}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* THANH PHỤ ĐỀ BÊN DƯỚI */}
          {!isCutscene && !isWinnerCardVisible && subtitle && (
            <div className="absolute bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none">
              <div className="px-5 py-2 rounded-2xl bg-slate-950/72 backdrop-blur-xs text-white text-xs sm:text-sm font-extrabold border border-white/15 shadow-xl text-center">
                {subtitle}
              </div>
            </div>
          )}

          {/* MODAL KẾT QUẢ CHIẾN SĨ NHẬN NHIỆM VỤ / QUÁN QUÂN VỀ NHẤT */}
          {phase === 'FINISHED' && isWinnerCardVisible && (
            <ArmyMarchWinnerModal
              students={chosenStudents}
              selectionMode={selectionMode}
              onPlayAgain={handlePlayAgain}
              onRestAndPlayAgain={handleRestAndPlayAgain}
              onEditList={() => setIsStudentModalOpen(true)}
              onAwardBonus={handleAwardBonus}
              onDismiss={() => setIsWinnerCardVisible(false)}
              onExitGame={handleCloseModal}
            />
          )}
        </div>
      </div>

      {/* Hộp thoại Cài đặt chế độ & Sửa danh sách */}
      <ArmyMarchStudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        classes={classes}
        currentClassId={currentClassId}
        students={roster}
        excludedIds={excludedIds}
        selectionMode={selectionMode}
        onChangeSelectionMode={handleSwitchMode}
        onSelectClass={(cid) => {
          onSelectClass?.(cid);
          setExcludedIds([]);
          simRef.current = null;
        }}
        onApplyCustomList={handleApplyCustomList}
        onToggleExcluded={(id) => {
          setExcludedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
          );
        }}
        onResetExcluded={() => setExcludedIds([])}
      />
    </div>
  );
}
