import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Play,
  Copy,
  RefreshCw,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import { generateSecretCodeMatrix, sanitizeSecretWord } from './secretCodeEngine';
import {
  SUBJECT_OPTIONS,
  GRADE_OPTIONS,
  UNIT_OPTIONS,
  LESSON_OPTIONS,
  slugifyVietnamese,
} from '../gameRegistry';

const DEFAULT_NEW_SECRET_CODE = () => ({
  id: '',
  title: '',
  description: '',
  type: 'secret-code',
  category: 'review',
  subject: 'Tiếng Anh',
  grade: 'Lớp 9',
  unit: 'Unit 5',
  lesson: 'Looking Back',
  thumbnail: '/images/game-studio/thumb-secret-code.jpg',
  visibility: 'private',
  status: 'active',
  config: {
    gridSize: 10,
    timeLimitSec: 240,
    pointsPerWord: 15,
    soundEnabled: true,
    matrixSeed: 42,
    directions: {
      horizontal: true,
      vertical: true,
      diagonal: true,
      reverse: false,
    },
    boards: [
      {
        id: 'board-1',
        title: 'Bảng 1: Từ vựng trọng tâm',
        words: [
          { id: 'w1', word: 'ENGLISH', clue: 'Môn Tiếng Anh', hint: 'E _ G _ I _ H' },
          { id: 'w2', word: 'TEACHER', clue: 'Thầy cô giáo', hint: 'T _ A _ H _ R' },
          { id: 'w3', word: 'STUDENT', clue: 'Học sinh', hint: 'S _ U _ E _ T' },
          { id: 'w4', word: 'LIBRARY', clue: 'Thư viện trường học', hint: 'L _ B _ A _ Y' },
        ],
      },
    ],
  },
});

export default function SecretCodeBuilder({
  initialGame = null,
  teacherName = 'Giáo viên',
  ownerId = '',
  onSaveGame,
  onPreviewGame,
  onDuplicateGame,
}) {
  const [game, setGame] = useState(() =>
    initialGame ? JSON.parse(JSON.stringify(initialGame)) : DEFAULT_NEW_SECRET_CODE()
  );
  const [activeBoardIdx, setActiveBoardIdx] = useState(0);
  const [showSolutionOverlay, setShowSolutionOverlay] = useState(true);
  const [notice, setNotice] = useState('');

  const config = game.config;
  const boards = config.boards || [];
  const activeBoard = boards[activeBoardIdx] || boards[0];

  const previewMatrix = useMemo(() => {
    if (!activeBoard) return null;
    return generateSecretCodeMatrix(activeBoard.words || [], {
      gridSize: config.gridSize || 10,
      directions: config.directions || {},
      seed: (config.matrixSeed || 42) + activeBoardIdx * 17,
    });
  }, [activeBoard, config.gridSize, config.directions, config.matrixSeed, activeBoardIdx]);

  const highlightedCellSet = useMemo(() => {
    const set = new Set();
    if (!previewMatrix) return set;
    previewMatrix.placements.forEach((p) => {
      p.cells.forEach(({ r, c }) => set.add(`${r}-${c}`));
    });
    return set;
  }, [previewMatrix]);

  const updateConfig = (patch) => {
    setGame((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
  };

  const updateActiveBoard = (patch) => {
    const nextBoards = boards.map((b, idx) =>
      idx === activeBoardIdx ? { ...b, ...patch } : b
    );
    updateConfig({ boards: nextBoards });
  };

  const handleAddBoard = () => {
    const nextBoard = {
      id: `board-${Date.now()}`,
      title: `Bảng ${boards.length + 1}: Thử thách tiếp theo`,
      words: [
        { id: `w-${Date.now()}-1`, word: 'VICTORY', clue: 'Chiến thắng', hint: 'V _ C _ O _ Y' },
        { id: `w-${Date.now()}-2`, word: 'FUTURE', clue: 'Tương lai', hint: 'F _ T _ R _' },
      ],
    };
    updateConfig({ boards: [...boards, nextBoard] });
    setActiveBoardIdx(boards.length);
  };

  const handleDeleteBoard = (idx) => {
    if (boards.length <= 1) return;
    const next = boards.filter((_, i) => i !== idx);
    updateConfig({ boards: next });
    setActiveBoardIdx(Math.max(0, idx - 1));
  };

  const handleAddWord = () => {
    const nextWords = [
      ...(activeBoard.words || []),
      { id: `w-${Date.now()}`, word: '', clue: '', hint: '' },
    ];
    updateActiveBoard({ words: nextWords });
  };

  const handleUpdateWord = (wordId, patch) => {
    const nextWords = (activeBoard.words || []).map((w) =>
      w.id === wordId ? { ...w, ...patch } : w
    );
    updateActiveBoard({ words: nextWords });
  };

  const handleDeleteWord = (wordId) => {
    if ((activeBoard.words || []).length <= 1) return;
    updateActiveBoard({
      words: (activeBoard.words || []).filter((w) => w.id !== wordId),
    });
  };

  const buildPayload = () => {
    const finalTitle =
      game.title.trim() ||
      `Khóa bí mật ${game.subject} ${game.grade} – ${game.unit}`;
    return {
      ...game,
      id: game.id || `custom-sc-${Date.now()}`,
      slug: slugifyVietnamese(finalTitle),
      title: finalTitle,
      description:
        game.description.trim() ||
        `Trò chơi truy tìm từ ẩn Khóa Bí Mật (${boards.length} bảng) do ${teacherName} thiết kế.`,
      type: 'secret-code',
      createdBy: game.createdBy || teacherName,
      ownerId: game.ownerId || ownerId,
      createdAt: game.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      config: {
        ...config,
        boards: boards.map((b) => ({
          ...b,
          words: (b.words || [])
            .map((w) => ({
              ...w,
              word: sanitizeSecretWord(w.word),
            }))
            .filter((w) => w.word.length >= 2),
        })),
      },
    };
  };

  const handleSave = () => {
    const payload = buildPayload();
    setGame(payload);
    onSaveGame?.(payload);
    setNotice('✅ Đã lưu trò chơi Khóa Bí Mật vào Kho Trò Chơi của Thầy!');
    setTimeout(() => setNotice(''), 3500);
  };

  const handlePreview = () => {
    onPreviewGame?.(buildPayload());
  };

  const handleDuplicate = () => {
    const payload = buildPayload();
    const copy = {
      ...payload,
      id: `custom-sc-${Date.now()}`,
      title: `${payload.title} (Bản sao)`,
      slug: `${payload.slug}-copy-${Date.now().toString().slice(-4)}`,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    onDuplicateGame?.(copy);
    setGame(copy);
    setNotice('📋 Đã nhân bản thành trò chơi Khóa Bí Mật mới!');
    setTimeout(() => setNotice(''), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-teal-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 font-black text-[10px] uppercase tracking-wider">
              🔐 SECRET CODE STUDIO 4.0
            </span>
            <span className="text-[11px] font-bold text-slate-400">
              Ma trận chữ tự động • Hỗ trợ nhiều bảng liên tiếp
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
            Xưởng Thiết Kế Khóa Bí Mật (Truy Tìm Từ Ẩn)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Chơi thử / Trình chiếu</span>
          </button>

          <button
            type="button"
            onClick={handleDuplicate}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200 transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Nhân bản</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu trò chơi</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-extrabold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CỘT TRÁI: CẤU HÌNH & DANH SÁCH TỪ (7 CỘT) */}
        <div className="lg:col-span-7 space-y-4 text-xs">
          {/* Metadata & Cấu hình ma trận */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px]">
              1. Thông tin & Hướng giấu từ trong ma trận
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Tên trò chơi Khóa bí mật:</label>
                <input
                  type="text"
                  value={game.title}
                  onChange={(e) => setGame({ ...game, title: e.target.value })}
                  placeholder="VD: Khóa bí mật Tiếng Anh 9 – Unit 5: Looking Back"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Môn học:</label>
                <select
                  value={game.subject}
                  onChange={(e) => setGame({ ...game, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                >
                  {SUBJECT_OPTIONS.filter((s) => s !== 'Tất cả môn').map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Khối lớp:</label>
                <select
                  value={game.grade}
                  onChange={(e) => setGame({ ...game, grade: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                >
                  {GRADE_OPTIONS.filter((g) => g !== 'Tất cả khối').map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Unit / Chủ đề:</label>
                <select
                  value={game.unit}
                  onChange={(e) => setGame({ ...game, unit: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                >
                  {UNIT_OPTIONS.filter((u) => u !== 'Tất cả Unit').map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tiết học (Lesson):</label>
                <select
                  value={game.lesson}
                  onChange={(e) => setGame({ ...game, lesson: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                >
                  {LESSON_OPTIONS.filter((l) => l !== 'Tất cả Lesson').map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Quyền hiển thị:</label>
                <select
                  value={game.visibility}
                  onChange={(e) => setGame({ ...game, visibility: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                >
                  <option value="private">🔒 Riêng tư (Chỉ giáo viên thấy)</option>
                  <option value="shared">🌐 Chia sẻ vào Thư viện dùng chung</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Cỡ lưới:</label>
                  <select
                    value={config.gridSize}
                    onChange={(e) => updateConfig({ gridSize: Number(e.target.value) })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                  >
                    {[8, 9, 10, 11, 12, 13, 14].map((sz) => (
                      <option key={sz} value={sz}>{sz}×{sz}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Giây:</label>
                  <input
                    type="number"
                    min="30"
                    max="1800"
                    value={config.timeLimitSec}
                    onChange={(e) => updateConfig({ timeLimitSec: Number(e.target.value) || 240 })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Điểm/từ:</label>
                  <input
                    type="number"
                    min="5"
                    value={config.pointsPerWord}
                    onChange={(e) => updateConfig({ pointsPerWord: Number(e.target.value) || 15 })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Chọn hướng giấu từ */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <span className="font-black text-slate-700">Hướng giấu từ:</span>
              {[
                { key: 'horizontal', label: '→ Ngang' },
                { key: 'vertical', label: '↓ Dọc' },
                { key: 'diagonal', label: '↘ Chéo' },
                { key: 'reverse', label: '↩ Đảo ngược (Nâng cao)' },
              ].map((dir) => (
                <label key={dir.key} className="flex items-center space-x-1.5 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config.directions?.[dir.key])}
                    onChange={(e) =>
                      updateConfig({
                        directions: { ...(config.directions || {}), [dir.key]: e.target.checked },
                      })
                    }
                    className="rounded text-emerald-600"
                  />
                  <span>{dir.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Quản lý Nhiều bảng chơi liên tiếp */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {boards.map((b, idx) => (
                  <div key={b.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setActiveBoardIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl font-black text-xs transition cursor-pointer flex items-center space-x-1 ${
                        activeBoardIdx === idx
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Bảng {idx + 1}</span>
                    </button>
                    {boards.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteBoard(idx)}
                        className="ml-0.5 p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Xóa bảng này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleAddBoard}
                  className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 font-black text-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm bảng chơi</span>
                </button>
              </div>
            </div>

            {activeBoard && (
              <div className="space-y-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tiêu đề bảng đang soạn:</label>
                  <input
                    type="text"
                    value={activeBoard.title}
                    onChange={(e) => updateActiveBoard({ title: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-black text-slate-800 uppercase text-[11px]">
                    Danh sách từ ẩn ({activeBoard.words?.length || 0} từ)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddWord}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-black text-[11px] flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm từ khóa</span>
                  </button>
                </div>

                {(activeBoard.words || []).map((w, idx) => (
                  <div
                    key={w.id}
                    className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={w.word}
                        onChange={(e) =>
                          handleUpdateWord(w.id, { word: e.target.value.toUpperCase() })
                        }
                        placeholder={`Từ ${idx + 1} (VD: CORAL)`}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-mono font-black uppercase text-emerald-950"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={w.clue}
                        onChange={(e) => handleUpdateWord(w.id, { clue: e.target.value })}
                        placeholder="Câu hỏi / Nghĩa tiếng Việt..."
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-medium"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={w.hint || ''}
                        onChange={(e) => handleUpdateWord(w.id, { hint: e.target.value })}
                        placeholder="Gợi ý (VD: C _ R _ L)"
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-mono text-[11px]"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleDeleteWord(w.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: XEM TRƯỚC MA TRẬN CHỮ CÁI (5 CỘT) */}
        <div className="lg:col-span-5">
          <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-emerald-950 text-white p-5 rounded-2xl shadow-md sticky top-20 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Ma trận tự động ({previewMatrix?.size || 10}×{previewMatrix?.size || 10})
                </span>
                <h3 className="text-sm font-black">{activeBoard?.title || 'Bảng 1'}</h3>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowSolutionOverlay((v) => !v)}
                  className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
                  title="Hiện/Ẩn vị trí từ giấu"
                >
                  {showSolutionOverlay ? <Eye className="w-4 h-4 text-amber-300" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => updateConfig({ matrixSeed: (config.matrixSeed || 42) + 7 })}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex items-center space-x-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Xáo ma trận</span>
                </button>
              </div>
            </div>

            {previewMatrix && (
              <div className="overflow-x-auto flex justify-center py-1">
                <div
                  className="inline-grid gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${previewMatrix.size}, minmax(22px, 30px))`,
                  }}
                >
                  {previewMatrix.grid.map((rowArr, r) =>
                    rowArr.map((ch, c) => {
                      const isWordCell = showSolutionOverlay && highlightedCellSet.has(`${r}-${c}`);
                      return (
                        <div
                          key={`${r}-${c}`}
                          className={`aspect-square rounded-md font-mono font-black text-xs flex items-center justify-center border ${
                            isWordCell
                              ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-xs'
                              : 'bg-white/10 text-emerald-50 border-white/10'
                          }`}
                        >
                          {ch}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {previewMatrix?.unplaced?.length > 0 && (
              <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-xs text-rose-100 flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  Chưa đặt được từ: <b>{previewMatrix.unplaced.join(', ')}</b>. Hãy tăng cỡ lưới hoặc bấm &ldquo;Xáo ma trận&rdquo;!
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
