import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Maximize2,
  Minimize2,
  Music,
  Volume2,
  VolumeX,
  X,
  Play,
  FastForward,
  ListChecks,
  RotateCcw,
} from 'lucide-react';
import { SAMPLE_40_STUDENTS } from './army-march/armyMarchConfig';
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

  const [roster, setRoster] = useState([]);
  const [excludedIds, setExcludedIds] = useState([]);
  const [calledIds, setCalledIds] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [phase, setPhase] = useState('READY'); // READY | INTRO | MARCH | ... | FINISHED
  const [chosenStudent, setChosenStudent] = useState(null);
  const [subtitle, setSubtitle] = useState('');
  const [eventToasts, setEventToasts] = useState([]);

  const [bgmOn, setBgmOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);

  const activeClass = classes.find((c) => c.id === currentClassId);
  const classLabel = activeClass?.name ? `Lớp ${activeClass.name}` : 'Lớp Hành Quân';

  // Đồng bộ danh sách học sinh từ Sổ Nề Nếp (nếu lớp chưa có HS thì tự nạp 40 chiến sĩ mẫu để chơi ngay)
  useEffect(() => {
    if (!isOpen) {
      marchAudio.stopAll();
      return;
    }
    const present = students.filter(
      (s) => s.status !== 'Absent_Perm' && s.status !== 'Absent_NoPerm'
    );
    const list = present.length >= 2 ? present : students.length >= 2 ? students : SAMPLE_40_STUDENTS;
    setRoster(list);
    setCalledIds(list.filter((s) => s.called_at).map((s) => s.id));
  }, [isOpen, students]);

  // Theo dõi trạng thái Fullscreen của trình duyệt
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Khởi tạo 1 lượt hành quân mới
  const startNewRound = useCallback(
    (sourceRoster, nextExcludedIds) => {
      const listToUse = (sourceRoster || roster).filter(
        (s) => !(nextExcludedIds || excludedIds).includes(s.id)
      );
      const effectiveList = listToUse.length >= 2 ? listToUse : sourceRoster || roster;
      if (!effectiveList || effectiveList.length === 0) return;

      marchAudio.stopAll();
      setEventToasts([]);
      setChosenStudent(null);

      const sim = new ArmyMarchSimulation(effectiveList, {
        onPhaseChange: (nextPhase, info) => {
          setPhase(nextPhase);
          if (info?.chosenStudent) setChosenStudent(info.chosenStudent);
        },
        onRankingUpdate: (sorted) => {
          setRanking(sorted);
        },
        onSubtitleChange: (text) => {
          setSubtitle(text);
        },
        onEventToast: (msg) => {
          setEventToasts((prev) => [...prev.slice(-3), { id: Date.now() + Math.random(), text: msg }]);
        },
        onFinished: (winner) => {
          if (winner) {
            setChosenStudent(winner);
            setCalledIds((prev) => (prev.includes(winner.id) ? prev : [...prev, winner.id]));
            // Ghi nhận đã gọi vào Sổ Nề Nếp (tự lưu LocalStorage & sẵn sàng Supabase Sync)
            if (!String(winner.id).startsWith('sample-') && !String(winner.id).startsWith('custom-')) {
              onMarkCalled?.(winner.id);
            }
          }
        },
      });

      simRef.current = sim;
      setRanking(sim.getSortedRanking());
      setPhase('INTRO');
      sim.start();
    },
    [roster, excludedIds, onMarkCalled]
  );

  // Tự động chạy màn mở đầu ngay khi danh sách nạp xong
  useEffect(() => {
    if (isOpen && roster.length > 0 && !simRef.current) {
      startNewRound(roster, excludedIds);
    }
    if (!isOpen) {
      simRef.current = null;
      marchAudio.stopAll();
    }
  }, [isOpen, roster, excludedIds, startNewRound]);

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

  const handleCloseModal = () => {
    marchAudio.stopAll();
    simRef.current = null;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose?.();
  };

  const handlePlayAgain = () => {
    startNewRound(roster, excludedIds);
  };

  const handleRestAndPlayAgain = () => {
    const nextExcluded =
      chosenStudent && !excludedIds.includes(chosenStudent.id)
        ? [...excludedIds, chosenStudent.id]
        : excludedIds;
    setExcludedIds(nextExcluded);
    startNewRound(roster, nextExcluded);
  };

  const handleApplyCustomList = (newList) => {
    setRoster(newList);
    setExcludedIds([]);
    startNewRound(newList, []);
  };

  const handleAwardBonus = (student, pts) => {
    if (!String(student.id).startsWith('sample-') && !String(student.id).startsWith('custom-')) {
      onAwardStudent?.(student.id, pts);
    }
  };

  if (!isOpen) return null;

  const isCutscene =
    phase === 'CUTSCENE_BINOCULARS' ||
    phase === 'CUTSCENE_SEARCH' ||
    phase === 'CUTSCENE_SANDAL' ||
    phase === 'CUTSCENE_CRY';

  const highlightLastInBoard =
    phase === 'SUMMIT_COUNT' ||
    isCutscene ||
    phase === 'FINALE_RUN' ||
    phase === 'FINISHED';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-1 sm:p-3">
      <div
        ref={containerRef}
        className={`relative w-full h-full flex overflow-hidden bg-emerald-950 shadow-2xl border-2 border-emerald-700/60 ${
          isFullscreen ? 'rounded-none max-w-none max-h-none' : 'rounded-2xl max-w-[1440px] max-h-[860px]'
        }`}
      >
        {/* CỘT TRÁI: ★ BẢNG HÀNH QUÂN (Ẩn mượt khi đang chiếu cắt cảnh toàn màn hình ống nhòm) */}
        {!isCutscene && (
          <ArmyMarchLeaderboard
            ranking={ranking}
            highlightLast={highlightLastInBoard}
            classLabel={classLabel}
            calledCount={calledIds.length}
          />
        )}

        {/* KHUNG SÂN KHẤU CHÍNH */}
        <div className="relative flex-1 h-full overflow-hidden bg-sky-200">
          {/* Canvas 2D Parallax + Nhân vật xương 12 pha + Hiệu ứng môi trường */}
          <ArmyMarchCanvas simRef={simRef} />

          {/* Lớp Cắt Cảnh Điện Ảnh (Ống nhòm -> Soi rừng -> PỰC đứt dép -> Chờ em với!) */}
          <ArmyMarchCutsceneOverlay phase={phase} chosenStudent={chosenStudent} />

          {/* THANH ĐIỀU KHIỂN GÓC PHẢI TRÊN (Đồng bộ bố cục chuẩn video tham khảo) */}
          <div className="absolute top-3 right-3 z-30 flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setIsStudentModalOpen(true)}
                className="px-2.5 py-1.5 rounded-full bg-white/90 hover:bg-white text-slate-800 text-[11px] font-black shadow-md border border-slate-200/80 transition flex items-center space-x-1 cursor-pointer"
                title="Đổi lớp, chọn học sinh hoặc nạp thử 40 học sinh"
              >
                <ListChecks className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden sm:inline">Danh sách ({roster.length - excludedIds.length})</span>
              </button>

              {phase === 'MARCH' && (
                <button
                  type="button"
                  onClick={() => simRef.current?.skipToCutscenes()}
                  className="px-2.5 py-1.5 rounded-full bg-amber-400/95 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-md transition flex items-center space-x-1 cursor-pointer"
                  title="Tua nhanh tới cảnh ống nhòm tìm chiến sĩ"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Tua nhanh</span>
                </button>
              )}

              <button
                type="button"
                onClick={handlePlayAgain}
                className="px-2.5 py-1.5 rounded-full bg-white/90 hover:bg-white text-slate-800 text-[11px] font-black shadow-md border border-slate-200/80 transition flex items-center space-x-1 cursor-pointer"
                title="Hành quân lại từ đầu"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden md:inline">Chạy lại</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-2.5 py-1.5 rounded-full bg-white/90 hover:bg-white text-slate-800 text-[11px] font-black shadow-md border border-slate-200/80 transition flex items-center space-x-1 cursor-pointer"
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
                    ? 'bg-white/90 hover:bg-white text-emerald-900 border-slate-200/80'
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
                    ? 'bg-white/90 hover:bg-white text-emerald-900 border-slate-200/80'
                    : 'bg-slate-800/85 text-slate-300 border-slate-600'
                }`}
              >
                {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{sfxOn ? 'Âm thanh bật' : 'Âm thanh tắt'}</span>
              </button>

              <button
                type="button"
                onClick={handleCloseModal}
                className="px-3 py-1.5 rounded-full bg-white/95 hover:bg-rose-600 hover:text-white text-slate-800 text-[11px] font-black shadow-md border border-slate-200/80 transition flex items-center space-x-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Đóng</span>
              </button>
            </div>

            {/* Khay thông báo diễn biến sự kiện nhỏ góc phải (giống video mẫu) */}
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

          {/* THANH PHỤ ĐỀ TRỰC TIẾP BÊN DƯỚI */}
          {!isCutscene && phase !== 'FINISHED' && subtitle && (
            <div className="absolute bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none">
              <div className="px-5 py-2 rounded-2xl bg-slate-950/72 backdrop-blur-xs text-white text-xs sm:text-sm font-extrabold border border-white/15 shadow-xl text-center">
                {subtitle}
              </div>
            </div>
          )}

          {/* MODAL KẾT QUẢ CHIẾN SĨ NHẬN NHIỆM VỤ */}
          {phase === 'FINISHED' && (
            <ArmyMarchWinnerModal
              student={chosenStudent}
              onPlayAgain={handlePlayAgain}
              onRestAndPlayAgain={handleRestAndPlayAgain}
              onEditList={() => setIsStudentModalOpen(true)}
              onAwardBonus={handleAwardBonus}
            />
          )}
        </div>
      </div>

      {/* Hộp thoại Sửa danh sách / Nạp 40 HS */}
      <ArmyMarchStudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        classes={classes}
        currentClassId={currentClassId}
        students={roster}
        excludedIds={excludedIds}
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
