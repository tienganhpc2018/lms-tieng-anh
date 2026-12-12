import React, { useState } from 'react';
import { Award, Play, UserMinus, ListChecks, CheckCircle2, Star } from 'lucide-react';

// Thẻ vinh danh "CHIẾN SĨ NHẬN NHIỆM VỤ" phong cách xanh rêu viền vàng chuẩn video tham khảo
// Tích hợp cộng điểm thưởng trực tiếp vào Sổ Nề Nếp & đồng bộ Supabase
export default function ArmyMarchWinnerModal({
  student,
  onPlayAgain,
  onRestAndPlayAgain,
  onEditList,
  onAwardBonus,
}) {
  const [awardedPoints, setAwardedPoints] = useState(0);

  if (!student) return null;

  const isGirl = student.gender === 'female';
  const avatarSrc =
    student.avatar ||
    (isGirl ? '/images/avatars/student_female_1.jpg' : '/images/avatars/student_male_1.jpg');

  const handleBonus = (pts) => {
    setAwardedPoints((prev) => prev + pts);
    onAwardBonus?.(student, pts);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4 animate-fade-in">
      <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#2A4A2E] via-[#213B25] to-[#1A2F1D] border-[3px] border-amber-400/90 shadow-2xl px-6 pt-8 pb-6 text-center text-white">
        {/* Ruy băng đỏ phía trên */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <div className="px-6 py-1.5 rounded-full bg-gradient-to-r from-red-700 via-red-600 to-rose-600 border-2 border-amber-300 shadow-lg text-xs font-black uppercase tracking-wider text-amber-50 whitespace-nowrap flex items-center space-x-1.5">
            <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            <span>CHIẾN SĨ NHẬN NHIỆM VỤ</span>
            <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
          </div>
        </div>

        {/* Ảnh đại diện học sinh khung tròn viền vàng */}
        <div className="mx-auto mt-2 w-24 h-24 rounded-full border-4 border-amber-300 shadow-xl overflow-hidden bg-emerald-950 flex items-center justify-center">
          <img
            src={avatarSrc}
            alt={student.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>

        {/* Tên học sinh to rõ */}
        <h2 className="mt-4 text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-sm">
          {student.name}
        </h2>

        <p className="mt-1.5 text-sm font-extrabold text-amber-300">
          Mời em lên bảng nhận nhiệm vụ!
        </p>
        <p className="text-xs text-emerald-100/85 mt-0.5">
          Em là chiến sĩ về đỉnh núi sau cùng của đợt hành quân này
        </p>

        {/* Tích hợp thưởng sao trực tiếp vào Sổ Nề Nếp */}
        {onAwardBonus && (
          <div className="mt-4 p-2.5 rounded-2xl bg-black/25 border border-emerald-400/25 flex flex-wrap items-center justify-center gap-2">
            {awardedPoints > 0 ? (
              <span className="text-xs font-black text-emerald-300 flex items-center space-x-1.5 py-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Đã cộng +{awardedPoints} sao vào Sổ Nề Nếp!</span>
              </span>
            ) : (
              <>
                <span className="text-[11px] font-bold text-emerald-100/80">
                  Ghi nhận Sổ Nề Nếp:
                </span>
                <button
                  type="button"
                  onClick={() => handleBonus(1)}
                  className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition cursor-pointer flex items-center space-x-1 shadow-xs"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>+1 Sao thưởng</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleBonus(2)}
                  className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition cursor-pointer flex items-center space-x-1 shadow-xs"
                >
                  <Star className="w-3.5 h-3.5 fill-slate-950" />
                  <span>+2 Xuất sắc</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* 3 nút hành động chính chuẩn video tham khảo */}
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
            <span>Cho bạn này nghỉ, chơi tiếp</span>
          </button>

          <button
            type="button"
            onClick={onEditList}
            className="px-3.5 py-2.5 rounded-full bg-emerald-950/70 hover:bg-emerald-900 text-emerald-100 border border-emerald-400/35 font-bold text-xs transition cursor-pointer flex items-center space-x-1.5"
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Sửa danh sách</span>
          </button>
        </div>
      </div>
    </div>
  );
}
