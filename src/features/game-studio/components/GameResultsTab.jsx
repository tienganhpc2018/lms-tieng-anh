import React from 'react';
import { Award, Clock, ShieldCheck, BarChart3 } from 'lucide-react';

export default function GameResultsTab({ results = [], isTeacher = false, currentStudentName = '' }) {
  // Bảo mật quyền riêng tư: Học sinh chỉ xem kết quả của chính mình
  const visibleResults = isTeacher
    ? results
    : results.filter(
        (r) =>
          r.studentName?.toLowerCase() === currentStudentName?.toLowerCase()
      );

  const avgScore =
    visibleResults.length > 0
      ? Math.round(
          visibleResults.reduce((sum, r) => sum + (Number(r.score) || 0), 0) /
            visibleResults.length
        )
      : 0;

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            <span>Kết Quả Hoạt Động Trò Chơi Học Tập</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              Điểm thưởng trò chơi được theo dõi độc lập, tách biệt hoàn toàn với Sổ Điểm Chính Thức TT22.
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 font-black">
            Lượt hoàn thành: {visibleResults.length}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 font-black">
            Điểm TB: {avgScore} đ
          </span>
        </div>
      </div>

      {visibleResults.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-2">
          <Award className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-sm font-black text-slate-700">Chưa có lượt hoàn thành trò chơi nào</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Khi học sinh (hoặc giáo viên chơi thử) hoàn thành một trò chơi Ô chữ hoặc Khóa bí mật, điểm số và thời gian làm bài sẽ tự động ghi nhận tại đây.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-emerald-50 text-emerald-950 uppercase font-black text-[10px] border-b border-emerald-200">
                <tr>
                  <th className="py-3 px-4">Người chơi</th>
                  <th className="py-3 px-4">Trò chơi</th>
                  <th className="py-3 px-3 text-center">Loại</th>
                  <th className="py-3 px-3 text-center">Hoàn thành</th>
                  <th className="py-3 px-3 text-center">Thời gian</th>
                  <th className="py-3 px-4 text-right">Điểm trò chơi</th>
                  <th className="py-3 px-4 text-right">Thời điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleResults.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-black text-slate-900">{r.studentName}</td>
                    <td className="py-3 px-4 font-bold text-slate-700">{r.gameTitle}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-black text-[10px]">
                        {r.gameType === 'crossword' ? '🧩 Ô chữ' : '🔐 Khóa bí mật'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-700">
                      {r.solvedCount}/{r.totalItems}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-600 font-mono">
                      <Clock className="w-3 h-3 inline mr-1 text-slate-400" />
                      {r.timeSpentSec || 0}s
                    </td>
                    <td className="py-3 px-4 text-right font-black text-emerald-700 text-sm">
                      +{r.score} đ
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400 text-[11px]">
                      {r.submittedAt
                        ? new Date(r.submittedAt).toLocaleString('vi-VN')
                        : 'Vừa xong'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
