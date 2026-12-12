import React, { useState } from 'react';
import {
  Award,
  Play,
  UserMinus,
  ListChecks,
  CheckCircle2,
  Star,
  X,
  Trophy,
} from 'lucide-react';
import { resolveStudentFullName } from './armyMarchConfig';

// Thẻ vinh danh hỗ trợ đầy đủ 3 chế độ:
//   - 'last_1'  : 1 em về cuối nhận nhiệm vụ lên bảng
//   - 'last_3'  : 3 em về cuối cùng lên bảng nhận nhiệm vụ
//   - 'first_1' : Em về nhất cắm cờ nhận thưởng 🏆
// Có nút X đóng bảng và nút "Thoát game" quay về Sổ Nề Nếp ngay lập tức!
export default function ArmyMarchWinnerModal({
  students = [],
  selectionMode = 'last_1',
  onPlayAgain,
  onRestAndPlayAgain,
  onEditList,
  onAwardBonus,
  onDismiss,
}) {
  const [awardedMap, setAwardedMap] = useState({});

  if (!students || students.length === 0) return null;

  const isFirstWin = selectionMode === 'first_1';
  const isGroup = students.length > 1;

  const handleBonusOne = (student, pts) => {
    setAwardedMap((prev) => ({
      ...prev,
      [student.id]: (prev[student.id] || 0) + pts,
    }));
    onAwardBonus?.(student, pts);
  };

  const handleBonusAll = (pts) => {
    const next = { ...awardedMap };
    students.forEach((st) => {
      next[st.id] = (next[st.id] || 0) + pts;
      onAwardBonus?.(st, pts);
    });
    setAwardedMap(next);
  };

  const getAvatar = (st) => {
    if (st.avatar) return st.avatar;
    return st.gender === 'female'
      ? '/images/avatars/student_female_1.jpg'
      : '/images/avatars/student_male_1.jpg';
  };

  const singleStudent = students[0];
  const singleFullName = resolveStudentFullName(singleStudent);
  const allAwarded = students.every((st) => (awardedMap[st.id] || 0) > 0);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-fade-in">
      <div
        className={`relative w-full ${
          isGroup ? 'max-w-xl' : 'max-w-md'
        } rounded-3xl border-[3px] shadow-2xl px-6 pt-9 pb-6 text-center text-white ${
          isFirstWin
            ? 'bg-gradient-to-b from-[#1F4B38] via-[#173A2B] to-[#0F2A1F] border-amber-300'
            : 'bg-gradient-to-b from-[#2A4A2E] via-[#213B25] to-[#1A2F1D] border-amber-400/90'
        }`}
      >
        {/* Nút X đóng nhanh khung thông báo (góc phải trên thẻ) */}
        <button
          type="button"
          onClick={onDismiss}
          title="Đóng thông báo này để xem lại đỉnh núi"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer border border-white/25"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Ruy băng tiêu đề phía trên */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <div
            className={`px-6 py-1.5 rounded-full border-2 border-amber-200 shadow-lg text-xs font-black uppercase tracking-wider whitespace-nowrap flex items-center space-x-1.5 ${
              isFirstWin
                ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950'
                : 'bg-gradient-to-r from-red-700 via-red-600 to-rose-600 text-amber-50'
            }`}
          >
            {isFirstWin ? (
              <Trophy className="w-3.5 h-3.5 text-slate-950" />
            ) : (
              <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            )}
            <span>
              {isFirstWin
                ? 'QUÁN QUÂN VỀ NHẤT NHẬN THƯỞNG'
                : isGroup
                ? `${students.length} CHIẾN SĨ NHẬN NHIỆM VỤ`
                : 'CHIẾN SĨ NHẬN NHIỆM VỤ'}
            </span>
            {isFirstWin ? (
              <Trophy className="w-3.5 h-3.5 text-slate-950" />
            ) : (
              <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            )}
          </div>
        </div>

        {/* HIỂN THỊ 1 HỌC SINH HOẶC NHÓM 3 HỌC SINH */}
        {!isGroup ? (
          <>
            <div className="mx-auto mt-1 w-24 h-24 rounded-full border-4 border-amber-300 shadow-xl overflow-hidden bg-emerald-950 flex items-center justify-center">
              <img
                src={getAvatar(singleStudent)}
                alt={singleFullName}
                className="w-full h-full object-cover"
              />
            </div>

            <h2 className="mt-4 text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-sm">
              {singleFullName}
            </h2>

            <p className="mt-1.5 text-sm font-extrabold text-amber-300">
              {isFirstWin
                ? '🏆 Chúc mừng em xuất sắc về đỉnh núi ĐẦU TIÊN!'
                : 'Mời em lên bảng nhận nhiệm vụ!'}
            </p>
            <p className="text-xs text-emerald-100/85 mt-0.5">
              {isFirstWin
                ? 'Chiến sĩ dẫn đầu toàn đoàn xứng đáng nhận phần thưởng vinh quang'
                : 'Em là chiến sĩ về đỉnh núi sau cùng của đợt hành quân này'}
            </p>

            {/* Thưởng sao trực tiếp vào Sổ Nề Nếp */}
            {onAwardBonus && (
              <div className="mt-4 p-2.5 rounded-2xl bg-black/25 border border-emerald-400/25 flex flex-wrap items-center justify-center gap-2">
                {awardedMap[singleStudent.id] > 0 ? (
                  <span className="text-xs font-black text-emerald-300 flex items-center space-x-1.5 py-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đã cộng +{awardedMap[singleStudent.id]} sao vào Sổ Nề Nếp!</span>
                  </span>
                ) : (
                  <>
                    <span className="text-[11px] font-bold text-emerald-100/80">
                      Ghi nhận Sổ Nề Nếp:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBonusOne(singleStudent, 1)}
                      className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition cursor-pointer flex items-center space-x-1 shadow-xs"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>+1 Sao thưởng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBonusOne(singleStudent, 2)}
                      className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition cursor-pointer flex items-center space-x-1 shadow-xs"
                    >
                      <Star className="w-3.5 h-3.5 fill-slate-950" />
                      <span>+2 Xuất sắc</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <p className="mt-1 text-sm font-extrabold text-amber-300">
              Mời {students.length} chiến sĩ cùng lên bảng nhận nhiệm vụ!
            </p>
            <p className="text-xs text-emerald-100/80 mb-3">
              Đây là {students.length} bạn về đỉnh núi sau cùng của đợt hành quân này
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {students.map((st, idx) => {
                const fullName = resolveStudentFullName(st);
                const pts = awardedMap[st.id] || 0;
                return (
                  <div
                    key={st.id}
                    className="p-3 rounded-2xl bg-black/25 border border-amber-300/35 flex flex-col items-center space-y-2"
                  >
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full border-3 border-amber-300 overflow-hidden bg-emerald-950">
                        <img
                          src={getAvatar(st)}
                          alt={fullName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-rose-600 border-2 border-white text-[10px] font-black flex items-center justify-center">
                        #{idx + 1}
                      </span>
                    </div>
                    <div className="text-sm font-black text-white leading-tight line-clamp-2 min-h-[36px] flex items-center">
                      {fullName}
                    </div>
                    {onAwardBonus && (
                      pts > 0 ? (
                        <span className="text-[11px] font-black text-emerald-300 flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>+{pts} sao</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBonusOne(st, 1)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black transition cursor-pointer"
                        >
                          +1 Sao
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {onAwardBonus && !allAwarded && (
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => handleBonusAll(1)}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-black transition cursor-pointer flex items-center space-x-1.5 border border-emerald-400/40"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Cộng +1 sao cho cả {students.length} bạn</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* HÀNG NÚT HÀNH ĐỘNG ĐẦY ĐỦ + NÚT ĐÓNG / THOÁT GAME RÕ RÀNG */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-4 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-lg transition cursor-pointer flex items-center space-x-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            <span>Hành quân tiếp</span>
          </button>

          <button
            type="button"
            onClick={onRestAndPlayAgain}
            className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 font-extrabold text-xs transition cursor-pointer flex items-center space-x-1.5"
          >
            <UserMinus className="w-3.5 h-3.5" />
            <span>{isGroup ? `Cho ${students.length} bạn nghỉ, chơi tiếp` : 'Cho bạn này nghỉ, chơi tiếp'}</span>
          </button>

          <button
            type="button"
            onClick={onEditList}
            className="px-3.5 py-2.5 rounded-full bg-emerald-950/70 hover:bg-emerald-900 text-emerald-100 border border-emerald-400/35 font-bold text-xs transition cursor-pointer flex items-center space-x-1.5"
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Sửa danh sách</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="px-4 py-2.5 rounded-full bg-slate-800/90 hover:bg-slate-700 text-white font-black text-xs shadow-lg transition cursor-pointer flex items-center space-x-1.5 border border-white/25"
            title="Chỉ tắt bảng thông báo, vẫn ở lại trong trò chơi"
          >
            <X className="w-3.5 h-3.5" />
            <span>Đóng thông báo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
