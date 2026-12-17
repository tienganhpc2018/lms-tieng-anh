import React from 'react';
import {
  Play,
  PlusCircle,
  ExternalLink,
  Edit3,
  Copy,
  Send,
  Star,
  Trash2,
  Lock,
  Globe,
} from 'lucide-react';
import { GAME_CATEGORIES } from '../gameRegistry';

export default function GameCard({
  game,
  isTeacher = false,
  isFeatured = false,
  onPlay,
  onCreate,
  onEdit,
  onDuplicate,
  onAssign,
  onDelete,
  onToggleFeatured,
  compact = false,
}) {
  const cat = GAME_CATEGORIES.find((c) => c.id === game.category) || GAME_CATEGORIES[0];
  const isExternal = game.gameType === 'external-link';
  const isStudioTool = game.gameType === 'studio-tool';
  const isCustom = game.gameType === 'custom-game';

  return (
    <div className="group bg-white rounded-3xl border border-emerald-200/80 shadow-xs hover:shadow-xl hover:border-emerald-400 transition-all duration-300 overflow-hidden flex flex-col">
      {/* Thumbnail 16:9 với Lazy Loading */}
      <div className="relative aspect-[16/9] overflow-hidden bg-emerald-950/10">
        <img
          src={game.thumbnail || '/images/game-studio/thumb-crossword.jpg'}
          alt={game.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-black/15" />

        {/* Nhãn nhóm trò chơi */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-emerald-950 text-[10px] font-black shadow-xs border border-emerald-200">
            {cat.icon} {cat.label}
          </span>
          {isCustom && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black flex items-center space-x-1 shadow-xs ${
                game.visibility === 'shared'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900/85 text-amber-300'
              }`}
            >
              {game.visibility === 'shared' ? <Globe className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
              <span>{game.visibility === 'shared' ? 'Dùng chung' : 'Riêng tư'}</span>
            </span>
          )}
        </div>

        {/* Nút ghim nổi bật trên Trang chủ (chỉ giáo viên) */}
        {isTeacher && onToggleFeatured && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFeatured(game.id);
            }}
            title={isFeatured ? 'Bỏ ghim khỏi Trang chủ' : 'Ghim nổi bật lên Trang chủ (tối đa 6)'}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition shadow-md cursor-pointer ${
              isFeatured
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-950/55 text-white hover:bg-amber-400 hover:text-slate-950'
            }`}
          >
            <Star className={`w-4 h-4 ${isFeatured ? 'fill-slate-950' : ''}`} />
          </button>
        )}

        {/* Nhãn nguồn & khối lớp */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-bold text-white/95">
          <span className="truncate bg-black/45 backdrop-blur-xs px-2 py-0.5 rounded-lg">
            {game.sourceLabel || game.subject}
          </span>
          {game.grade && (
            <span className="bg-emerald-700/90 px-2 py-0.5 rounded-lg shrink-0 ml-1">
              {game.grade} {game.unit ? `• ${game.unit}` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Nội dung thẻ */}
      <div className={`flex-1 flex flex-col justify-between ${compact ? 'p-4' : 'p-4 sm:p-5'} space-y-3`}>
        <div className="space-y-1.5">
          <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug line-clamp-1 group-hover:text-emerald-700 transition">
            {game.title}
          </h3>
          <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-2">
            {game.description}
          </p>
        </div>

        {/* Nút hành động */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          {isExternal ? (
            <a
              href={game.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="flex-1 py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-black text-xs transition flex items-center justify-center space-x-1.5 shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Mở Kho Game Ngoài</span>
            </a>
          ) : isStudioTool ? (
            <>
              <button
                type="button"
                onClick={() => onPlay?.(game)}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition flex items-center justify-center space-x-1.5 shadow-2xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Chơi mẫu</span>
              </button>
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => onCreate?.(game.toolKey)}
                  className="py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition flex items-center space-x-1 shadow-2xs cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Tạo mới</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => onPlay?.(game)}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition flex items-center justify-center space-x-1.5 shadow-2xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Chơi ngay</span>
            </button>
          )}

          {/* Nút quản trị dành cho Giáo viên trên game tự tạo */}
          {isTeacher && isCustom && (
            <div className="flex items-center gap-1">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(game)}
                  title="Chỉnh sửa trò chơi"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
              {onDuplicate && (
                <button
                  type="button"
                  onClick={() => onDuplicate(game)}
                  title="Nhân bản trò chơi"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-800 transition cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
              {onAssign && (
                <button
                  type="button"
                  onClick={() => onAssign(game)}
                  title="Giao bài cho lớp / Gắn vào bài giảng"
                  className="p-2 rounded-xl bg-amber-50 hover:bg-amber-200 text-amber-800 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && !game.isDemo && (
                <button
                  type="button"
                  onClick={() => onDelete(game)}
                  title="Xóa trò chơi"
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-200 text-rose-700 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
