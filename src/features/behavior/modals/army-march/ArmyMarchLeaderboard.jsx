import React from 'react';
import { Star } from 'lucide-react';

// Cột trái "★ BẢNG HÀNH QUÂN" phong cách giấy kem ấm chuẩn video tham khảo
// Tự động cuộn mượt, hỗ trợ 40+ học sinh gọn gàng, tô nổi bật top 3 & chiến sĩ tụt lại cuối bảng
export default function ArmyMarchLeaderboard({
  ranking = [],
  highlightLast = false,
  classLabel = 'Lớp học',
  calledCount = 0,
}) {
  return (
    <aside className="w-[185px] sm:w-[215px] shrink-0 h-full flex flex-col bg-[#F5F1DE]/95 backdrop-blur-md border-r-2 border-amber-900/20 shadow-xl z-30 select-none">
      {/* Huy hiệu lớp + số lượt đã gọi */}
      <div className="px-2.5 pt-2.5 pb-2 flex flex-wrap items-center gap-1.5 border-b border-amber-900/15 bg-[#EDE6C8]/80">
        <span className="px-2 py-0.5 rounded-full bg-emerald-800 text-white text-[10px] font-black shadow-2xs truncate max-w-[115px]">
          {classLabel} ({ranking.length})
        </span>
        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black">
          Đã gọi: {calledCount}
        </span>
      </div>

      {/* Tiêu đề Bảng Hành Quân */}
      <div className="px-3 py-2 flex items-center justify-center space-x-1.5 border-b border-amber-900/15">
        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
        <span className="text-[11px] font-black uppercase tracking-wider text-emerald-950">
          BẢNG HÀNH QUÂN
        </span>
      </div>

      {/* Danh sách chiến sĩ xếp hạng trực tiếp */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5 space-y-0.5 custom-scrollbar">
        {ranking.map((item, index) => {
          const rank = index + 1;
          const isLastAndHighlighted = highlightLast && item.isChosen;
          const isTop1 = rank === 1;
          const isTop2 = rank === 2;
          const isTop3 = rank === 3;

          return (
            <div
              key={item.id}
              className={`flex items-center space-x-2 px-2 py-1 rounded-lg text-xs transition-all duration-300 ${
                isLastAndHighlighted
                  ? 'bg-rose-200/90 text-rose-950 font-black border border-rose-400 shadow-2xs'
                  : 'text-slate-800 hover:bg-amber-200/40 font-semibold'
              }`}
            >
              {/* Số thứ tự / Huy chương Top 3 */}
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                  isTop1
                    ? 'bg-amber-400 text-amber-950 shadow-2xs'
                    : isTop2
                    ? 'bg-slate-300 text-slate-800'
                    : isTop3
                    ? 'bg-orange-400 text-white'
                    : isLastAndHighlighted
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-500'
                }`}
              >
                {rank}
              </span>

              {/* Tên ngắn gọn dễ đọc */}
              <span className="truncate flex-1 text-[11.5px] leading-tight">
                {item.shortName || item.name}
              </span>

              {isLastAndHighlighted && (
                <span className="text-[9px] font-black text-rose-700 shrink-0">
                  ★
                </span>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
