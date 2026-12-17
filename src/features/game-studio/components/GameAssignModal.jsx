import React, { useState } from 'react';
import { X, Send, ShieldCheck, BookOpen } from 'lucide-react';
import { GRADE_OPTIONS, UNIT_OPTIONS, LESSON_OPTIONS } from '../gameRegistry';
import { loadClasses } from '../../behavior/behaviorStorage';

export default function GameAssignModal({ game, isOpen, onClose, onConfirmAssign }) {
  const existingClasses = loadClasses();
  const defaultClassLabel = existingClasses[0]?.name
    ? `Lớp ${existingClasses[0].name}`
    : game?.grade || 'Lớp 7A';

  const [targetClass, setTargetClass] = useState(defaultClassLabel);
  const [grade, setGrade] = useState(game?.grade || 'Lớp 7');
  const [unit, setUnit] = useState(game?.unit || 'Unit 6');
  const [lesson, setLesson] = useState(game?.lesson || 'Getting Started');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [assessmentMode, setAssessmentMode] = useState(true);
  const [attachToLesson, setAttachToLesson] = useState(true);
  const [instructions, setInstructions] = useState(
    'Các em hoàn thành trò chơi ôn tập từ vựng trước buổi học tới nhé!'
  );

  if (!isOpen || !game) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirmAssign?.({
      id: `gasg-${Date.now()}`,
      gameId: game.id,
      gameTitle: game.title,
      gameType: game.type,
      targetClass: targetClass.trim() || 'Tất cả học sinh',
      grade,
      unit,
      lesson,
      deadline,
      assessmentMode,
      attachToLesson,
      instructions: instructions.trim(),
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-emerald-200">
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-800 to-teal-800 text-white flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              Giao trò chơi & Gắn học liệu
            </span>
            <h3 className="text-sm font-black mt-0.5 line-clamp-1">{game.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Giao cho lớp / nhóm:</label>
              <input
                type="text"
                required
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                placeholder="VD: Lớp 7A1, 7A2"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Hạn hoàn thành:</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Khối lớp (Học liệu):</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
              >
                {GRADE_OPTIONS.filter((g) => g !== 'Tất cả khối').map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Unit:</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
              >
                {UNIT_OPTIONS.filter((u) => u !== 'Tất cả Unit').map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">Tiết học (Lesson):</label>
              <select
                value={lesson}
                onChange={(e) => setLesson(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
              >
                {LESSON_OPTIONS.filter((l) => l !== 'Tất cả Lesson').map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">Lời dặn dò học sinh:</label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
            </div>
          </div>

          <div className="space-y-2 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200">
            <label className="flex items-start space-x-2 cursor-pointer font-bold text-emerald-950">
              <input
                type="checkbox"
                checked={assessmentMode}
                onChange={(e) => setAssessmentMode(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600"
              />
              <span>
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-700" />
                Bật chế độ Đánh giá (Ẩn hoàn toàn nút mở đáp án khi học sinh chơi)
              </span>
            </label>
            <label className="flex items-start space-x-2 cursor-pointer font-bold text-emerald-950">
              <input
                type="checkbox"
                checked={attachToLesson}
                onChange={(e) => setAttachToLesson(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600"
              />
              <span>
                <BookOpen className="w-3.5 h-3.5 inline mr-1 text-teal-700" />
                Tự động gắn làm học liệu số cho mục <b>{grade} → {unit} → {lesson}</b>
              </span>
            </label>
            <p className="text-[11px] text-slate-500 pt-1">
              * Điểm trò chơi được lưu độc lập tại Game Studio, hoàn toàn tách biệt với điểm kiểm tra chính thức TT22.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-sm flex items-center space-x-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Xác nhận giao bài</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
