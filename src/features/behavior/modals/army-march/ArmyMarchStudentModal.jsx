import React, { useState } from 'react';
import { X, Users, Sparkles, Check, RotateCcw } from 'lucide-react';
import {
  SAMPLE_40_STUDENTS,
  SELECTION_MODES,
  resolveStudentFullName,
} from './armyMarchConfig';

export default function ArmyMarchStudentModal({
  isOpen,
  onClose,
  classes = [],
  currentClassId = null,
  students = [],
  excludedIds = [],
  selectionMode = 'last_1',
  onChangeSelectionMode,
  onSelectClass,
  onApplyCustomList,
  onToggleExcluded,
  onResetExcluded,
}) {
  const [pasteText, setPasteText] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);

  if (!isOpen) return null;

  const activeCount = students.filter((s) => !excludedIds.includes(s.id)).length;

  const handleLoad40Sample = () => {
    onApplyCustomList(SAMPLE_40_STUDENTS);
    onClose();
  };

  const handleApplyPaste = () => {
    const names = pasteText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (names.length < 2) {
      alert('Vui lòng nhập ít nhất 2 học sinh (mỗi học sinh 1 dòng).');
      return;
    }
    const customList = names.map((name, i) => ({
      id: `custom-march-${Date.now()}-${i}`,
      name,
      full_name: name,
      plus_points: 0,
      minus_points: 0,
      called_at: null,
      status: 'Present',
    }));
    onApplyCustomList(customList);
    setPasteText('');
    setShowPasteBox(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-800 to-teal-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-sm font-black">Cài Đặt Chế Độ & Danh Sách Chiến Sĩ</h3>
              <p className="text-[11px] text-emerald-100">
                Đang tham gia: <b>{activeCount}</b> / {students.length} học sinh
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Chọn chế độ chọn học sinh */}
          <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <div className="font-black text-emerald-950 text-[11px] uppercase tracking-wider">
              Chọn chế độ chọn học sinh:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SELECTION_MODES.map((m) => {
                const active = selectionMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeSelectionMode?.(m.id)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <div className="font-black text-xs">{m.shortLabel}</div>
                    <div
                      className={`text-[10px] mt-0.5 leading-snug ${
                        active ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {m.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chọn lớp từ Sổ Nề Nếp + Nút nạp nhanh 40 HS */}
          <div className="flex flex-wrap items-center gap-2">
            {classes.length > 0 && (
              <select
                value={currentClassId || ''}
                onChange={(e) => onSelectClass?.(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-bold text-slate-800"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Lớp {c.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleLoad40Sample}
              className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-black flex items-center space-x-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>Nạp thử danh sách 40 học sinh</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold cursor-pointer"
            >
              {showPasteBox ? 'Đóng ô dán danh sách' : '+ Dán danh sách nhanh'}
            </button>

            {excludedIds.length > 0 && (
              <button
                type="button"
                onClick={onResetExcluded}
                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center space-x-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Cho tất cả thi lại ({excludedIds.length} đang nghỉ)</span>
              </button>
            )}
          </div>

          {showPasteBox && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="font-bold text-slate-700 block">
                Dán danh sách học sinh (mỗi dòng 1 họ tên):
              </label>
              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Nguyễn Ngọc Ánh\nPhạm Ngọc Mai\nĐặng Minh Triết...'}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium text-xs"
              />
              <button
                type="button"
                onClick={handleApplyPaste}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer"
              >
                Áp dụng danh sách này
              </button>
            </div>
          )}

          {/* Danh sách bật/tắt từng học sinh */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {students.map((st, idx) => {
              const isExcluded = excludedIds.includes(st.id);
              const fullName = resolveStudentFullName(st);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onToggleExcluded(st.id)}
                  className={`px-2.5 py-2 rounded-xl border text-left transition flex items-center space-x-2 cursor-pointer ${
                    isExcluded
                      ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                      : 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-bold'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                      isExcluded ? 'bg-slate-300 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {!isExcluded && <Check className="w-3 h-3" />}
                  </span>
                  <span className="truncate">
                    {idx + 1}. {fullName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs cursor-pointer"
          >
            Hoàn tất & Quay lại Hành Quân
          </button>
        </div>
      </div>
    </div>
  );
}
