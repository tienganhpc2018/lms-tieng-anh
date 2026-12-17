import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, Gamepad2, PlusCircle } from 'lucide-react';
import {
  loadCustomStudioGames,
  loadFeaturedGameIds,
  mergeGameRegistry,
} from '../gameRegistry';
import GameCard from './GameCard';

// KHO TRÒ CHƠI DẠY HỌC 4.0 TRÊN TRANG CHỦ DASHBOARD
// Vị trí: Sau banner chào mừng và khẩu hiệu, trước phần giới thiệu các khóa học
// Đọc chung Game Registry duy nhất, hiển thị tối đa 6 game nổi bật, hỗ trợ lazy loading
export default function DashboardGameShelf({ userIsTeacher = false }) {
  const navigate = useNavigate();
  const [featuredGames, setFeaturedGames] = useState([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const [customGames, featuredIds] = await Promise.all([
        loadCustomStudioGames(),
        loadFeaturedGameIds(),
      ]);
      if (!mounted) return;
      const all = mergeGameRegistry(customGames, featuredIds, userIsTeacher);
      const starred = all.filter((g) => g.featured);
      const list = (starred.length > 0 ? starred : all).slice(0, 6);
      setFeaturedGames(list);
    };
    load();
    return () => {
      mounted = false;
    };
  }, [userIsTeacher]);

  const handlePlay = (game) => {
    if (game.gameType === 'studio-tool') {
      const demoId =
        game.toolKey === 'crossword'
          ? 'custom-cw-demo-grade7-u6'
          : 'custom-sc-demo-grade9-u5';
      navigate(`/game-studio?playCustom=${demoId}`);
      return;
    }
    if (game.gameType === 'custom-game') {
      navigate(`/game-studio?playCustom=${game.id}`);
      return;
    }
    if (game.gameType === 'builtin-modal') {
      navigate(`/game-studio?play=${game.slug}`);
    }
  };

  const handleCreate = (toolKey) => {
    navigate(`/game-studio?tab=create&tool=${toolKey || 'crossword'}`);
  };

  if (featuredGames.length === 0) return null;

  return (
    <section className="space-y-5">
      {/* Header khu vực Kho Trò Chơi Dạy Học 4.0 */}
      <div className="bg-white rounded-3xl border border-emerald-200/90 shadow-xs p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-black uppercase tracking-wider">
            <Gamepad2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>MR HAI – GAME STUDIO 4.0</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-emerald-950 tracking-tight">
            Kho Trò Chơi Dạy Học 4.0
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            {userIsTeacher
              ? 'Trình chiếu trò chơi tương tác lớp học, tự thiết kế Ô chữ & Khóa bí mật và giao bài học liệu ngay trên LMS.'
              : 'Khám phá các trò chơi ôn luyện từ vựng, giải mã khóa bí mật và thử thách kiến thức thú vị.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {userIsTeacher && (
            <Link
              to="/game-studio?tab=create&tool=crossword"
              className="px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-sm transition flex items-center space-x-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Tạo trò chơi mới</span>
            </Link>
          )}
          <Link
            to="/game-studio"
            className="px-4 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs shadow-sm transition flex items-center space-x-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Xem tất cả</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Lưới tối đa 6 game nổi bật */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {featuredGames.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            isTeacher={userIsTeacher}
            compact
            onPlay={handlePlay}
            onCreate={handleCreate}
          />
        ))}
      </div>
    </section>
  );
}
