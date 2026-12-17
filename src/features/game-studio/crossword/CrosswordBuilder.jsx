import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Play,
  Copy,
  Image as ImageIcon,
  Volume2,
  Sparkles,
  Grid,
  AlignCenter,
  CheckCircle2,
  AlertTriangle,
  Upload,
} from 'lucide-react';
import {
  computeKeywordCrosswordLayout,
  createEmptyAdvancedGrid,
  extractAdvancedGridClues,
  sanitizeCrosswordAnswer,
} from './crosswordLayoutEngine';
import {
  SUBJECT_OPTIONS,
  GRADE_OPTIONS,
  UNIT_OPTIONS,
  LESSON_OPTIONS,
  slugifyVietnamese,
} from '../gameRegistry';
import { uploadLMSFile } from '../../../lib/supabase';

const DEFAULT_NEW_CROSSWORD = () => ({
  id: '',
  title: '',
  description: '',
  type: 'crossword',
  category: 'knowledge',
  subject: 'Tiếng Anh',
  grade: 'Lớp 7',
  unit: 'Unit 1',
  lesson: 'Getting Started',
  thumbnail: '/images/game-studio/thumb-crossword.jpg',
  visibility: 'private', // Mặc định riêng tư cho giáo viên
  status: 'active',
  config: {
    mode: 'keyword',
    keyword: 'ENGLISH',
    keywordHint: 'Môn ngoại ngữ quốc tế giúp em kết nối toàn cầu',
    timeLimitSec: 300,
    pointsPerRow: 10,
    keywordBonusPoints: 30,
    soundEnabled: true,
    rows: [
      { id: 'r1', answer: 'ELEPHANT', clue: 'Con voi to lớn có cái vòi dài', keyCharIndex: 0, imageUrl: '', audioUrl: '', useTts: true },
      { id: 'r2', answer: 'NOTEBOOK', clue: 'Quyển vở dùng để ghi chép bài học', keyCharIndex: 0, imageUrl: '', audioUrl: '', useTts: true },
      { id: 'r3', answer: 'GARDEN', clue: 'Khu vườn trồng nhiều hoa và cây xanh', keyCharIndex: 0, imageUrl: '', audioUrl: '', useTts: true },
      { id: 'r4', answer: 'LIBRARY', clue: 'Thư viện nơi đọc và mượn sách ở trường', keyCharIndex: 0, imageUrl: '', audioUrl: '', useTts: true },
      { id: 'r5', answer: 'ISLAND', clue: 'Hòn đảo nằm giữa biển khơi', keyCharIndex: 0, imageUrl: '', audioUrl: '', useTts: true },
      { id: 'r6', answer: 'SCHOOL', clue: 'Ngôi trường thân yêu của chúng em', keyCharIndex: 0, imageUrl: '', audioUrl: '', useTts: true },
      { id: 'r7', answer: 'HOLIDAY', clue: 'Ngày lễ hoặc kỳ nghỉ vui vẻ', keyCharIndex: 0, imageUrl: '', audioUrl: '', useTts: true },
    ],
    advancedGrid: createEmptyAdvancedGrid(7, 9),
    advancedClues: {},
  },
});

export default function CrosswordBuilder({
  initialGame = null,
  teacherName = 'Giáo viên',
  ownerId = '',
  onSaveGame,
  onPreviewGame,
  onDuplicateGame,
}) {
  const [game, setGame] = useState(() => {
    if (initialGame) {
      const cloned = JSON.parse(JSON.stringify(initialGame));
      if (!cloned.config.advancedGrid) {
        cloned.config.advancedGrid = createEmptyAdvancedGrid(7, 9);
      }
      if (!cloned.config.advancedClues) cloned.config.advancedClues = {};
      return cloned;
    }
    return DEFAULT_NEW_CROSSWORD();
  });

  const [uploadingRowId, setUploadingRowId] = useState(null);
  const [notice, setNotice] = useState('');

  const config = game.config;
  const keywordLayout = useMemo(() => computeKeywordCrosswordLayout(config), [config]);
  const advancedEntries = useMemo(
    () => extractAdvancedGridClues(config.advancedGrid || []),
    [config.advancedGrid]
  );

  const updateConfig = (patch) => {
    setGame((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
  };

  // Tự động đồng bộ số hàng theo độ dài Từ khóa dọc khi giáo viên bấm nút
  const handleSyncRowsToKeyword = () => {
    const cleanKey = sanitizeCrosswordAnswer(config.keyword || '');
    if (!cleanKey) return;
    const nextRows = Array.from({ length: cleanKey.length }, (_, idx) => {
      const existing = config.rows[idx];
      if (existing) return existing;
      return {
        id: `cw-row-${Date.now()}-${idx}`,
        answer: cleanKey[idx],
        clue: `Câu hỏi gợi ý cho hàng số ${idx + 1} (chứa chữ "${cleanKey[idx]}")`,
        keyCharIndex: 0,
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      };
    });
    updateConfig({ keyword: cleanKey, rows: nextRows });
    setNotice(`Đã tự động đồng bộ ${cleanKey.length} hàng ngang theo từ khóa "${cleanKey}"!`);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleUpdateRow = (rowId, patch) => {
    const nextRows = config.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r));
    updateConfig({ rows: nextRows });
  };

  const handleAddRow = () => {
    const idx = config.rows.length;
    const keyChar = sanitizeCrosswordAnswer(config.keyword)[idx] || '';
    updateConfig({
      rows: [
        ...config.rows,
        {
          id: `cw-row-${Date.now()}`,
          answer: keyChar,
          clue: '',
          keyCharIndex: 0,
          imageUrl: '',
          audioUrl: '',
          useTts: true,
        },
      ],
    });
  };

  const handleDeleteRow = (rowId) => {
    if (config.rows.length <= 2) return;
    updateConfig({ rows: config.rows.filter((r) => r.id !== rowId) });
  };

  const handleUploadRowImage = async (rowId, file) => {
    if (!file) return;
    setUploadingRowId(rowId);
    try {
      const url = await uploadLMSFile(file, 'game-studio/crossword');
      if (url) {
        handleUpdateRow(rowId, { imageUrl: url });
        setNotice('Đã tải ảnh gợi ý lên hệ thống thành công!');
        setTimeout(() => setNotice(''), 2500);
      }
    } catch (err) {
      alert('Không tải được ảnh: ' + err.message);
    } finally {
      setUploadingRowId(null);
    }
  };

  // Thao tác lưới 2D nâng cao (thêm/xóa hàng & cột)
  const updateAdvancedCell = (r, c, val) => {
    const ch = sanitizeCrosswordAnswer(val).slice(-1);
    const next = config.advancedGrid.map((row, ri) =>
      ri === r ? row.map((cell, ci) => (ci === c ? ch : cell)) : row
    );
    updateConfig({ advancedGrid: next });
  };

  const addGridRow = () => {
    const cols = config.advancedGrid[0]?.length || 9;
    updateConfig({
      advancedGrid: [...config.advancedGrid, Array.from({ length: cols }, () => '')],
    });
  };

  const removeGridRow = () => {
    if (config.advancedGrid.length <= 4) return;
    updateConfig({ advancedGrid: config.advancedGrid.slice(0, -1) });
  };

  const addGridCol = () => {
    updateConfig({
      advancedGrid: config.advancedGrid.map((r) => [...r, '']),
    });
  };

  const removeGridCol = () => {
    if ((config.advancedGrid[0]?.length || 0) <= 4) return;
    updateConfig({
      advancedGrid: config.advancedGrid.map((r) => r.slice(0, -1)),
    });
  };

  const buildValidatedPayload = () => {
    const finalTitle =
      game.title.trim() ||
      `Ô chữ ${game.subject} ${game.grade} – ${config.keyword || 'Kiến thức'}`;
    return {
      ...game,
      id: game.id || `custom-cw-${Date.now()}`,
      slug: slugifyVietnamese(finalTitle),
      title: finalTitle,
      description:
        game.description.trim() ||
        `Trò chơi Ô chữ ${game.subject} (${game.grade} – ${game.unit}) do ${teacherName} thiết kế.`,
      type: 'crossword',
      createdBy: game.createdBy || teacherName,
      ownerId: game.ownerId || ownerId,
      createdAt: game.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      config: {
        ...config,
        keyword: sanitizeCrosswordAnswer(config.keyword),
        rows: keywordLayout.rows.map((r) => ({
          id: r.id,
          answer: r.cleanAnswer,
          clue: r.clue,
          keyCharIndex: r.keyCharIndex,
          imageUrl: r.imageUrl || '',
          audioUrl: r.audioUrl || '',
          useTts: r.useTts !== false,
        })),
      },
    };
  };

  const handleSave = () => {
    const payload = buildValidatedPayload();
    setGame(payload);
    onSaveGame?.(payload);
    setNotice('✅ Đã lưu trò chơi Ô chữ thành công vào Kho Trò Chơi của Thầy!');
    setTimeout(() => setNotice(''), 3500);
  };

  const handlePreview = () => {
    const payload = buildValidatedPayload();
    onPreviewGame?.(payload);
  };

  const handleDuplicate = () => {
    const payload = buildValidatedPayload();
    const copy = {
      ...payload,
      id: `custom-cw-${Date.now()}`,
      title: `${payload.title} (Bản sao)`,
      slug: `${payload.slug}-copy-${Date.now().toString().slice(-4)}`,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    onDuplicateGame?.(copy);
    setGame(copy);
    setNotice('📋 Đã nhân bản thành trò chơi mới!');
    setTimeout(() => setNotice(''), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Thanh tiêu đề & hành động chính */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-black text-[10px] uppercase tracking-wider">
              🧩 CROSSWORD STUDIO 4.0
            </span>
            <span className="text-[11px] font-bold text-slate-400">
              Không giới hạn số lượng trò chơi tạo mới
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
            Xưởng Thiết Kế Ô Chữ Kiến Thức
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Trình chiếu / Chơi thử</span>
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

      {/* Thông tin học liệu & Cấu hình chung */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CỘT TRÁI: TRÌNH SOẠN THẢO (7 CỘT) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3 text-xs">
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-[11px]">
              1. Thông tin bài học & Cấu hình
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Tên trò chơi Ô chữ:</label>
                <input
                  type="text"
                  value={game.title}
                  onChange={(e) => setGame({ ...game, title: e.target.value })}
                  placeholder="VD: Ô chữ từ vựng Tiếng Anh 7 – Unit 6: Getting Started"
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
                  <label className="font-bold text-slate-700 block mb-1">Giây:</label>
                  <input
                    type="number"
                    min="30"
                    max="1800"
                    value={config.timeLimitSec}
                    onChange={(e) => updateConfig({ timeLimitSec: Number(e.target.value) || 180 })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Điểm/hàng:</label>
                  <input
                    type="number"
                    min="5"
                    value={config.pointsPerRow}
                    onChange={(e) => updateConfig({ pointsPerRow: Number(e.target.value) || 10 })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Thưởng khóa:</label>
                  <input
                    type="number"
                    min="10"
                    value={config.keywordBonusPoints}
                    onChange={(e) =>
                      updateConfig({ keywordBonusPoints: Number(e.target.value) || 30 })
                    }
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Chọn chế độ thiết kế Ô chữ */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateConfig({ mode: 'keyword' })}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center space-x-1.5 transition cursor-pointer ${
                    config.mode !== 'grid'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                  <span>Tự động căn Từ khóa dọc</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateConfig({ mode: 'grid' })}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center space-x-1.5 transition cursor-pointer ${
                    config.mode === 'grid'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Xếp lưới 2D nâng cao</span>
                </button>
              </div>

              <label className="flex items-center space-x-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.soundEnabled !== false}
                  onChange={(e) => updateConfig({ soundEnabled: e.target.checked })}
                  className="rounded text-emerald-600"
                />
                <span>🔊 Âm thanh hiệu ứng</span>
              </label>
            </div>
          </div>

          {/* CHẾ ĐỘ 1: NHẬP NHANH TỪ KHÓA & CÁC HÀNG NGANG */}
          {config.mode !== 'grid' ? (
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-black text-amber-950 uppercase text-[11px]">
                    🔑 Từ Khóa Dọc Bí Mật (Viết liền không dấu cách):
                  </label>
                  <button
                    type="button"
                    onClick={handleSyncRowsToKeyword}
                    className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] transition flex items-center space-x-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Tự động tạo hàng theo từ khóa</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={config.keyword}
                    onChange={(e) => updateConfig({ keyword: e.target.value.toUpperCase() })}
                    placeholder="VD: SCHOOLS"
                    className="px-3 py-2 rounded-xl border-2 border-amber-400 bg-white font-mono font-black text-base tracking-widest text-emerald-900 uppercase"
                  />
                  <input
                    type="text"
                    value={config.keywordHint}
                    onChange={(e) => updateConfig({ keywordHint: e.target.value })}
                    placeholder="Gợi ý cho từ khóa dọc..."
                    className="px-3 py-2 rounded-xl border border-amber-300 bg-white font-semibold"
                  />
                </div>
              </div>

              {/* Danh sách từng hàng ngang */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-slate-800 uppercase text-[11px]">
                    2. Danh sách hàng ngang ({keywordLayout.rows.length} câu hỏi)
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-black text-[11px] flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm hàng ngang</span>
                  </button>
                </div>

                {keywordLayout.rows.map((row, idx) => (
                  <div
                    key={row.id}
                    className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                      row.isAligned
                        ? 'border-slate-200 bg-slate-50/60'
                        : 'border-amber-400 bg-amber-50/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="w-6 h-6 rounded-lg bg-emerald-700 text-white font-black flex items-center justify-center text-[11px]">
                          {idx + 1}
                        </span>
                        {row.targetChar && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-200 text-amber-950 font-black text-[11px]">
                            Chữ giao từ khóa: {row.targetChar}
                          </span>
                        )}
                        {!row.isAligned && row.targetChar && (
                          <span className="text-[11px] font-bold text-amber-700 flex items-center space-x-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Đáp án chưa có chữ &ldquo;{row.targetChar}&rdquo;</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Xóa hàng này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={row.answer}
                          onChange={(e) =>
                            handleUpdateRow(row.id, { answer: e.target.value.toUpperCase() })
                          }
                          placeholder="Đáp án (VD: SCIENCE)"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-mono font-black uppercase tracking-wider text-emerald-950"
                        />
                      </div>
                      <div className="sm:col-span-8">
                        <input
                          type="text"
                          value={row.clue}
                          onChange={(e) => handleUpdateRow(row.id, { clue: e.target.value })}
                          placeholder="Nhập câu hỏi / gợi ý cho học sinh..."
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-medium"
                        />
                      </div>
                    </div>

                    {/* Chọn vị trí chữ giao từ khóa nếu đáp án có nhiều chữ trùng */}
                    {row.matches.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-slate-500 font-bold">Chọn vị trí căn trục dọc:</span>
                        {row.matches.map((mIdx) => (
                          <button
                            key={mIdx}
                            type="button"
                            onClick={() => handleUpdateRow(row.id, { keyCharIndex: mIdx })}
                            className={`px-2 py-0.5 rounded-md font-black cursor-pointer ${
                              row.keyCharIndex === mIdx
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700'
                            }`}
                          >
                            Ô số {mIdx + 1} ({row.cleanAnswer[mIdx]})
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Đính kèm hình ảnh & âm thanh (Audio URL / TTS) */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1 border-t border-slate-200/70">
                      <div className="sm:col-span-6 flex items-center space-x-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <input
                          type="text"
                          value={row.imageUrl || ''}
                          onChange={(e) => handleUpdateRow(row.id, { imageUrl: e.target.value })}
                          placeholder="Link ảnh gợi ý (tùy chọn)"
                          className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                        />
                        <label className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-200 cursor-pointer flex items-center space-x-1 shrink-0">
                          <Upload className="w-3 h-3" />
                          <span>{uploadingRowId === row.id ? '...' : 'Tải ảnh'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUploadRowImage(row.id, e.target.files?.[0])}
                          />
                        </label>
                      </div>

                      <div className="sm:col-span-6 flex items-center space-x-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <input
                          type="text"
                          value={row.audioUrl || ''}
                          onChange={(e) => handleUpdateRow(row.id, { audioUrl: e.target.value })}
                          placeholder="Link MP3 audio (hoặc để trống dùng TTS)"
                          className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* CHẾ ĐỘ 2: LƯỚI 2D NÂNG CAO (THÊM/XÓA HÀNG CỘT) */
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-black text-slate-800 uppercase text-[11px]">
                  Lưới 2D Nâng Cao ({config.advancedGrid.length} hàng ×{' '}
                  {config.advancedGrid[0]?.length || 0} cột)
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={addGridRow} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 cursor-pointer">
                    + Hàng
                  </button>
                  <button type="button" onClick={removeGridRow} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200 cursor-pointer">
                    - Hàng
                  </button>
                  <button type="button" onClick={addGridCol} className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 font-bold border border-teal-200 cursor-pointer">
                    + Cột
                  </button>
                  <button type="button" onClick={removeGridCol} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200 cursor-pointer">
                    - Cột
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${config.advancedGrid[0]?.length || 9}, 36px)` }}>
                  {config.advancedGrid.map((rowArr, r) =>
                    rowArr.map((cell, c) => (
                      <input
                        key={`${r}-${c}`}
                        type="text"
                        maxLength={1}
                        value={cell}
                        onChange={(e) => updateAdvancedCell(r, c, e.target.value)}
                        className={`w-9 h-9 text-center font-mono font-black text-sm rounded-lg border uppercase transition focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                          cell
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            : 'bg-slate-800 border-slate-700 text-white'
                        }`}
                      />
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-black text-slate-700">
                  Các từ tự động nhận diện từ lưới ({advancedEntries.length} từ):
                </div>
                {advancedEntries.length === 0 ? (
                  <p className="text-slate-400 italic">
                    Gõ các chữ cái liên tiếp theo hàng ngang hoặc hàng dọc vào ô tối để tự động tạo câu hỏi!
                  </p>
                ) : (
                  advancedEntries.map((entry) => (
                    <div key={entry.id} className="flex items-center gap-2">
                      <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-black text-[11px] shrink-0">
                        {entry.number} {entry.direction === 'across' ? 'Ngang' : 'Dọc'}: {entry.answer}
                      </span>
                      <input
                        type="text"
                        value={config.advancedClues?.[entry.id] || ''}
                        onChange={(e) =>
                          updateConfig({
                            advancedClues: {
                              ...(config.advancedClues || {}),
                              [entry.id]: e.target.value,
                            },
                          })
                        }
                        placeholder={`Nhập gợi ý cho từ ${entry.answer}...`}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* CỘT PHẢI: XEM TRƯỚC TRỰC QUAN Ô CHỮ (5 CỘT) */}
        <div className="lg:col-span-5">
          <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-emerald-950 text-white p-5 rounded-2xl shadow-md sticky top-20 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Xem trước trực tiếp (Live Preview)
                </span>
                <h3 className="text-sm font-black text-white">
                  {game.title || 'Bảng Ô Chữ Của Thầy'}
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold">
                {config.mode === 'grid'
                  ? `${advancedEntries.length} từ`
                  : `${keywordLayout.rows.length} hàng`}
              </span>
            </div>

            {config.mode !== 'grid' ? (
              <div className="overflow-x-auto py-2">
                <div className="space-y-1.5 inline-block min-w-full">
                  {keywordLayout.rows.map((row, rIdx) => (
                    <div key={row.id} className="flex items-center gap-1">
                      <span className="w-6 h-6 rounded-md bg-white/15 text-amber-300 font-black text-[10px] flex items-center justify-center shrink-0">
                        {rIdx + 1}
                      </span>
                      {Array.from({ length: keywordLayout.totalCols }).map((_, cIdx) => {
                        const charIndex = cIdx - row.startCol;
                        const ch =
                          charIndex >= 0 && charIndex < row.cleanAnswer.length
                            ? row.cleanAnswer[charIndex]
                            : '';
                        const isKeyCol = cIdx === keywordLayout.alignCol && ch !== '';

                        if (!ch) {
                          return <div key={cIdx} className="w-7 h-7 shrink-0" />;
                        }

                        return (
                          <div
                            key={cIdx}
                            className={`w-7 h-7 rounded-lg font-mono font-black text-xs flex items-center justify-center shrink-0 border shadow-xs ${
                              isKeyCol
                                ? 'bg-amber-400 text-slate-950 border-amber-200 ring-2 ring-amber-300/60'
                                : 'bg-white text-emerald-950 border-emerald-300'
                            }`}
                          >
                            {ch}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto py-2">
                <div
                  className="inline-grid gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${config.advancedGrid[0]?.length || 9}, 28px)`,
                  }}
                >
                  {config.advancedGrid.map((rowArr, r) =>
                    rowArr.map((cell, c) => (
                      <div
                        key={`${r}-${c}`}
                        className={`w-7 h-7 rounded-md font-mono font-black text-xs flex items-center justify-center ${
                          cell
                            ? 'bg-white text-emerald-950 border border-emerald-300'
                            : 'bg-emerald-950/60 border border-white/10'
                        }`}
                      >
                        {cell}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-white/10 border border-white/15 text-[11px] text-emerald-100 space-y-1">
              <div className="font-black text-amber-300">
                🔑 Từ khóa dọc: {config.keyword || '(Chưa đặt)'}
              </div>
              <div>Gợi ý: {config.keywordHint || 'Chưa có gợi ý'}</div>
              <div>
                ⏱️ Thời gian: <b>{config.timeLimitSec}s</b> • 🎯 {config.pointsPerRow}đ/hàng • 🏆 +{config.keywordBonusPoints}đ giải từ khóa
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
