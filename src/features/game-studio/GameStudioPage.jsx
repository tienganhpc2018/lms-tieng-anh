import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Gamepad2,
  Search,
  PlusCircle,
  Sparkles,
  Filter,
  Send,
  Play,
  Trash2,
  CheckCircle2,
  Clock,
  BookOpen,
  Star,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  GAME_CATEGORIES,
  SUBJECT_OPTIONS,
  GRADE_OPTIONS,
  UNIT_OPTIONS,
  LESSON_OPTIONS,
  loadCustomStudioGames,
  saveCustomStudioGames,
  loadFeaturedGameIds,
  saveFeaturedGameIds,
  mergeGameRegistry,
  loadGameAssignments,
  saveGameAssignments,
  loadGameResults,
  appendGameResult,
  loadLessonGameLinks,
  saveLessonGameLinks,
} from './gameRegistry';
import GameCard from './components/GameCard';
import GameLauncherModal from './components/GameLauncherModal';
import GameAssignModal from './components/GameAssignModal';
import GameResultsTab from './components/GameResultsTab';
import GameGuideTab from './components/GameGuideTab';
import CrosswordBuilder from './crossword/CrosswordBuilder';
import CrosswordPlayer from './crossword/CrosswordPlayer';
import SecretCodeBuilder from './secret-code/SecretCodeBuilder';
import SecretCodePlayer from './secret-code/SecretCodePlayer';

export default function GameStudioPage() {
  const { user, profile, isTeacher } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentUserName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    profile?.username ||
    user?.email?.split('@')[0] ||
    (isTeacher ? 'Thầy Nguyễn Văn Hải' : 'Học sinh');
  const currentUserId = user?.id || profile?.id || '';

  // 8 Tab chuẩn theo kiến trúc Game Studio 4.0 (học sinh chỉ thấy các tab phù hợp quyền)
  const studioTabs = useMemo(() => {
    const all = [
      { id: 'overview', label: '1. Tổng quan', icon: '📊', allowStudent: true },
      { id: 'library', label: '2. Kho Games', icon: '🎮', allowStudent: true },
      { id: 'create', label: '3. Tạo trò chơi', icon: '✨', allowStudent: false },
      { id: 'my-games', label: '4. Trò chơi của tôi', icon: '📁', allowStudent: false },
      { id: 'shared', label: '5. Thư viện dùng chung', icon: '🌐', allowStudent: true },
      { id: 'assign', label: '6. Giao bài', icon: '✈️', allowStudent: true },
      { id: 'results', label: '7. Kết quả học sinh', icon: '🏆', allowStudent: true },
      { id: 'guide', label: '8. Hướng dẫn', icon: '📖', allowStudent: true },
    ];
    return isTeacher ? all : all.filter((t) => t.allowStudent);
  }, [isTeacher]);

  const [activeTab, setActiveTab] = useState(() => {
    const t = searchParams.get('tab');
    return t || 'overview';
  });

  // Dữ liệu Game Registry dùng chung
  const [customGames, setCustomGames] = useState([]);
  const [featuredIds, setFeaturedIds] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  // Bộ lọc tìm kiếm Kho Games
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterSubject, setFilterSubject] = useState('Tất cả môn');
  const [filterGrade, setFilterGrade] = useState('Tất cả khối');
  const [filterUnit, setFilterUnit] = useState('Tất cả Unit');
  const [filterLesson, setFilterLesson] = useState('Tất cả Lesson');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'crossword' | 'secret-code' | 'builtin'

  // Công cụ tạo game đang mở ở Tab 3 ('crossword' | 'secret-code')
  const [builderTool, setBuilderTool] = useState(() => searchParams.get('tool') || 'crossword');
  const [editingGame, setEditingGame] = useState(null);

  // Modal chơi game & Giao bài
  const [activeBuiltinModalKey, setActiveBuiltinModalKey] = useState(null);
  const [playingCustomState, setPlayingCustomState] = useState(null); // { game, assessmentMode }
  const [assigningGame, setAssigningGame] = useState(null);
  const [statusBanner, setStatusBanner] = useState('');

  // Nạp dữ liệu từ Game Registry
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const [cGames, fIds, asgs, res] = await Promise.all([
        loadCustomStudioGames(),
        loadFeaturedGameIds(),
        loadGameAssignments(),
        loadGameResults(),
      ]);
      if (!mounted) return;
      setCustomGames(cGames);
      setFeaturedIds(fIds);
      setAssignments(asgs);
      setResults(res);
      setLoading(false);
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  // Danh mục hợp nhất duy nhất
  const allGames = useMemo(
    () => mergeGameRegistry(customGames, featuredIds, isTeacher, currentUserId),
    [customGames, featuredIds, isTeacher, currentUserId]
  );

  // Xử lý deep-link từ Trang Chủ Dashboard / LessonsTab (?tab=...&tool=...&play=...&playCustom=...)
  useEffect(() => {
    if (loading) return;
    const tabParam = searchParams.get('tab');
    const toolParam = searchParams.get('tool');
    const playSlug = searchParams.get('play');
    const playCustomId = searchParams.get('playCustom');

    if (tabParam && studioTabs.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
    if (toolParam === 'crossword' || toolParam === 'secret-code') {
      setBuilderTool(toolParam);
    }
    if (playSlug) {
      const matched = allGames.find((g) => g.slug === playSlug);
      if (matched?.modalKey) {
        setActiveBuiltinModalKey(matched.modalKey);
      }
      setSearchParams({}, { replace: true });
    } else if (playCustomId) {
      const matched = customGames.find((g) => g.id === playCustomId);
      if (matched && (isTeacher || matched.visibility === 'shared')) {
        setPlayingCustomState({ game: matched, assessmentMode: !isTeacher });
      }
      setSearchParams({}, { replace: true });
    }
  }, [loading, searchParams, allGames, customGames, isTeacher, studioTabs, setSearchParams]);

  const showNotice = (msg) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 3500);
  };

  // Lưu trò chơi tự tạo (Crossword hoặc Secret Code)
  const handleSaveCustomGame = async (savedGame) => {
    const exists = customGames.some((g) => g.id === savedGame.id);
    const next = exists
      ? customGames.map((g) => (g.id === savedGame.id ? savedGame : g))
      : [savedGame, ...customGames];
    setCustomGames(next);
    await saveCustomStudioGames(next);
    setEditingGame(savedGame);
    showNotice(`✅ Đã lưu "${savedGame.title}" vào kho trò chơi LMS!`);
  };

  const handleDuplicateCustomGame = async (gameToCopy) => {
    const copy = {
      ...JSON.parse(JSON.stringify(gameToCopy)),
      id: `custom-${gameToCopy.type === 'secret-code' ? 'sc' : 'cw'}-${Date.now()}`,
      title: `${gameToCopy.title} (Bản sao)`,
      visibility: 'private',
      isDemo: false,
      ownerId: currentUserId,
      createdBy: currentUserName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = [copy, ...customGames];
    setCustomGames(next);
    await saveCustomStudioGames(next);
    showNotice(`📋 Đã nhân bản "${copy.title}"!`);
  };

  const handleDeleteCustomGame = async (gameToDelete) => {
    if (!window.confirm(`Thầy có chắc muốn xóa trò chơi "${gameToDelete.title}"?`)) return;
    const next = customGames.filter((g) => g.id !== gameToDelete.id);
    setCustomGames(next);
    await saveCustomStudioGames(next);
    showNotice(`🗑️ Đã xóa trò chơi "${gameToDelete.title}".`);
  };

  // Ghim / Bỏ ghim game nổi bật hiển thị trên Trang Chủ (tối đa 6 game)
  const handleToggleFeatured = async (gameId) => {
    if (!isTeacher) return;
    let next;
    if (featuredIds.includes(gameId)) {
      next = featuredIds.filter((id) => id !== gameId);
    } else {
      if (featuredIds.length >= 6) {
        showNotice('⚠️ Trang chủ hiển thị tối đa 6 game nổi bật. Hãy bỏ ghim 1 game trước khi thêm!');
        return;
      }
      next = [...featuredIds, gameId];
    }
    setFeaturedIds(next);
    await saveFeaturedGameIds(next);
    showNotice('⭐ Đã cập nhật danh sách game nổi bật trên Trang chủ!');
  };

  // Giao bài trò chơi + tự động gắn vào Học liệu tiết học nếu giáo viên chọn
  const handleConfirmAssign = async (newAssignment) => {
    const nextAsgs = [newAssignment, ...assignments];
    setAssignments(nextAsgs);
    await saveGameAssignments(nextAsgs);

    if (newAssignment.attachToLesson) {
      const links = await loadLessonGameLinks();
      const key = `${newAssignment.grade}__${newAssignment.unit}__${newAssignment.lesson}`;
      const existing = Array.isArray(links[key]) ? links[key] : [];
      if (!existing.includes(newAssignment.gameId)) {
        links[key] = [newAssignment.gameId, ...existing];
        await saveLessonGameLinks(links);
      }
    }

    showNotice(
      `✈️ Đã giao "${newAssignment.gameTitle}" cho ${newAssignment.targetClass} (${newAssignment.unit} – ${newAssignment.lesson})!`
    );
  };

  const handleDeleteAssignment = async (asgId) => {
    const next = assignments.filter((a) => a.id !== asgId);
    setAssignments(next);
    await saveGameAssignments(next);
  };

  // Ghi nhận kết quả chơi trò chơi (tách biệt với sổ điểm TT22)
  const handleSubmitGameResult = async (resPayload) => {
    const next = await appendGameResult(resPayload);
    setResults(next);
  };

  // Chơi 1 thẻ game bất kỳ từ Game Registry
  const handlePlayGameCard = (game) => {
    if (game.gameType === 'builtin-modal' && game.modalKey) {
      setActiveBuiltinModalKey(game.modalKey);
      return;
    }
    if (game.gameType === 'studio-tool') {
      const demo = customGames.find((g) => g.type === game.toolKey);
      if (demo) {
        setPlayingCustomState({ game: demo, assessmentMode: !isTeacher });
      } else if (isTeacher) {
        setBuilderTool(game.toolKey);
        setEditingGame(null);
        setActiveTab('create');
      }
      return;
    }
    if (game.gameType === 'custom-game') {
      setPlayingCustomState({ game, assessmentMode: !isTeacher });
    }
  };

  const handleOpenCreateTool = (toolKey) => {
    if (!isTeacher) return;
    setBuilderTool(toolKey || 'crossword');
    setEditingGame(null);
    setActiveTab('create');
  };

  const handleEditCustomGame = (game) => {
    if (!isTeacher) return;
    setBuilderTool(game.type === 'secret-code' ? 'secret-code' : 'crossword');
    setEditingGame(game);
    setActiveTab('create');
  };

  // Lọc Kho Games theo tìm kiếm & 6 tiêu chí lọc
  const filteredGames = useMemo(() => {
    return allGames.filter((g) => {
      if (filterCategory !== 'all' && g.category !== filterCategory) return false;
      if (filterSubject !== 'Tất cả môn' && g.subject !== filterSubject) return false;
      if (filterGrade !== 'Tất cả khối' && g.grade && g.grade !== filterGrade && g.grade !== 'Liên khối THCS') return false;
      if (filterUnit !== 'Tất cả Unit' && g.unit !== filterUnit) return false;
      if (filterLesson !== 'Tất cả Lesson' && g.lesson !== filterLesson) return false;
      if (filterType === 'crossword' && g.type !== 'crossword' && g.toolKey !== 'crossword') return false;
      if (filterType === 'secret-code' && g.type !== 'secret-code' && g.toolKey !== 'secret-code') return false;
      if (filterType === 'builtin' && g.gameType !== 'builtin-modal') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${g.title} ${g.description} ${g.subject} ${g.grade} ${g.unit} ${g.lesson}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allGames, filterCategory, filterSubject, filterGrade, filterUnit, filterLesson, filterType, searchQuery]);

  const myCustomGames = useMemo(
    () => allGames.filter((g) => g.gameType === 'custom-game'),
    [allGames]
  );

  const sharedCustomGames = useMemo(
    () => allGames.filter((g) => g.gameType === 'custom-game' && g.visibility === 'shared'),
    [allGames]
  );

  return (
    <div className="min-h-screen bg-slate-50/80 pb-16 font-sans">
      {/* TOP HEADER & 8-TAB NAVIGATION */}
      <div className="bg-white border-b border-emerald-200 sticky top-16 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-900 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  MR HAI – GAME STUDIO 4.0
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  {isTeacher ? 'Chế độ Giáo viên thiết kế' : 'Chế độ Học sinh trải nghiệm'}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                Kho Trò Chơi & Xưởng Thiết Kế Học Liệu Tương Tác
              </h1>
            </div>
          </div>

          {isTeacher && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenCreateTool('crossword')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Tạo Ô Chữ</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreateTool('secret-code')}
                className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-black text-xs shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Tạo Khóa Bí Mật</span>
              </button>
            </div>
          )}
        </div>

        {/* 8 Sub-Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-100 flex overflow-x-auto no-scrollbar py-1.5 gap-1.5">
          {studioTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition flex items-center space-x-1.5 shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN WORKSPACE */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {statusBanner && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-black flex items-center space-x-2 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* TAB 1: TỔNG QUAN */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Banner tổng quan */}
            <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-950 text-white rounded-3xl p-6 sm:p-7 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Hệ sinh thái học liệu tương tác LMS Tiếng Anh</span>
                </span>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  Biến mỗi tiết học Tiếng Anh thành một sân chơi tri thức cuốn hút
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                  Tập hợp đầy đủ các trò chơi lớp học đã xác minh (Bộ Đội Hành Quân, Đua Vịt, Bi Lăn, Hái Hoa...) kết hợp 2 bộ máy tự thiết kế <b>Ô Chữ Kiến Thức</b> và <b>Khóa Bí Mật</b> không giới hạn số lượng.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 shrink-0">
                <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                  <div className="text-[10px] text-emerald-200 font-bold uppercase">Tổng trò chơi</div>
                  <div className="text-2xl font-black text-white">{allGames.length}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                  <div className="text-[10px] text-emerald-200 font-bold uppercase">Game tự tạo</div>
                  <div className="text-2xl font-black text-amber-300">{customGames.length}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                  <div className="text-[10px] text-emerald-200 font-bold uppercase">Bài đã giao</div>
                  <div className="text-2xl font-black text-white">{assignments.length}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                  <div className="text-[10px] text-emerald-200 font-bold uppercase">Lượt hoàn thành</div>
                  <div className="text-2xl font-black text-emerald-300">{results.length}</div>
                </div>
              </div>
            </div>

            {/* 6 Game nổi bật hiện trên Trang chủ */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                    <span>Trò chơi nổi bật trên Trang chủ ({featuredIds.length}/6)</span>
                  </h3>
                  {isTeacher && (
                    <p className="text-xs text-slate-500">
                      Bấm biểu tượng ngôi sao ★ trên góc phải mỗi thẻ để chọn tối đa 6 game hiển thị trên Trang chủ Dashboard.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="text-xs font-black text-emerald-700 hover:underline cursor-pointer"
                >
                  Mở toàn bộ Kho Games →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {allGames.slice(0, 6).map((g) => (
                  <GameCard
                    key={g.id}
                    game={g}
                    isTeacher={isTeacher}
                    isFeatured={featuredIds.includes(g.id)}
                    onPlay={handlePlayGameCard}
                    onCreate={handleOpenCreateTool}
                    onEdit={handleEditCustomGame}
                    onDuplicate={handleDuplicateCustomGame}
                    onAssign={(gm) => setAssigningGame(gm)}
                    onDelete={handleDeleteCustomGame}
                    onToggleFeatured={handleToggleFeatured}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KHO GAMES (TÌM KIẾM & BỘ LỌC ĐẦY ĐỦ) */}
        {activeTab === 'library' && (
          <div className="space-y-5">
            {/* Thanh tìm kiếm & lọc */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3 text-xs">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm trò chơi theo tên, từ khóa, Unit, kỹ năng..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none font-semibold"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={filterSubject}
                    onChange={(e) => setFilterSubject(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={filterGrade}
                    onChange={(e) => setFilterGrade(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  <select
                    value={filterUnit}
                    onChange={(e) => setFilterUnit(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                  >
                    {UNIT_OPTIONS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                  <select
                    value={filterLesson}
                    onChange={(e) => setFilterLesson(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                  >
                    {LESSON_OPTIONS.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white"
                  >
                    <option value="all">Mọi loại game</option>
                    <option value="crossword">🧩 Ô chữ (Crossword)</option>
                    <option value="secret-code">🔐 Khóa bí mật (Secret Code)</option>
                    <option value="builtin">⚡ Game tương tác lớp học</option>
                  </select>
                </div>
              </div>

              {/* 6 Nhóm phân loại trò chơi */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <Filter className="w-3.5 h-3.5 text-emerald-600 mr-1" />
                {GAME_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFilterCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl font-black text-[11px] transition cursor-pointer ${
                      filterCategory === cat.id
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {cat.icon} {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredGames.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 font-bold">
                Không tìm thấy trò chơi nào khớp với bộ lọc hiện tại.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredGames.map((g) => (
                  <GameCard
                    key={g.id}
                    game={g}
                    isTeacher={isTeacher}
                    isFeatured={featuredIds.includes(g.id)}
                    onPlay={handlePlayGameCard}
                    onCreate={handleOpenCreateTool}
                    onEdit={handleEditCustomGame}
                    onDuplicate={handleDuplicateCustomGame}
                    onAssign={(gm) => setAssigningGame(gm)}
                    onDelete={handleDeleteCustomGame}
                    onToggleFeatured={handleToggleFeatured}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TẠO TRÒ CHƠI (CHỈ GIÁO VIÊN) */}
        {activeTab === 'create' && isTeacher && (
          <div className="space-y-4">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBuilderTool('crossword');
                    if (editingGame?.type !== 'crossword') setEditingGame(null);
                  }}
                  className={`px-4 py-2 rounded-xl font-black text-xs transition cursor-pointer ${
                    builderTool === 'crossword'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  🧩 1. Crossword – Ô Chữ Kiến Thức
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBuilderTool('secret-code');
                    if (editingGame?.type !== 'secret-code') setEditingGame(null);
                  }}
                  className={`px-4 py-2 rounded-xl font-black text-xs transition cursor-pointer ${
                    builderTool === 'secret-code'
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-teal-50'
                  }`}
                >
                  🔐 2. Secret Code – Khóa Bí Mật
                </button>
              </div>

              {editingGame && (
                <button
                  type="button"
                  onClick={() => setEditingGame(null)}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  + Tạo bản mới trắng
                </button>
              )}
            </div>

            {builderTool === 'crossword' ? (
              <CrosswordBuilder
                key={editingGame?.id || 'new-cw'}
                initialGame={editingGame?.type === 'crossword' ? editingGame : null}
                teacherName={currentUserName}
                ownerId={currentUserId}
                onSaveGame={handleSaveCustomGame}
                onPreviewGame={(g) => setPlayingCustomState({ game: g, assessmentMode: false })}
                onDuplicateGame={handleDuplicateCustomGame}
              />
            ) : (
              <SecretCodeBuilder
                key={editingGame?.id || 'new-sc'}
                initialGame={editingGame?.type === 'secret-code' ? editingGame : null}
                teacherName={currentUserName}
                ownerId={currentUserId}
                onSaveGame={handleSaveCustomGame}
                onPreviewGame={(g) => setPlayingCustomState({ game: g, assessmentMode: false })}
                onDuplicateGame={handleDuplicateCustomGame}
              />
            )}
          </div>
        )}

        {/* TAB 4: TRÒ CHƠI CỦA TÔI (GIÁO VIÊN) */}
        {activeTab === 'my-games' && isTeacher && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Kho Trò Chơi Tự Thiết Kế ({myCustomGames.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Trò chơi cá nhân mặc định riêng tư • Không giới hạn số lượng lưu trữ, sửa, nhân bản và giao bài.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenCreateTool('crossword')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs cursor-pointer"
                >
                  + Tạo Ô chữ
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCreateTool('secret-code')}
                  className="px-3.5 py-2 rounded-xl bg-teal-700 text-white font-black text-xs cursor-pointer"
                >
                  + Tạo Khóa bí mật
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {myCustomGames.map((g) => (
                <GameCard
                  key={g.id}
                  game={g}
                  isTeacher={true}
                  isFeatured={featuredIds.includes(g.id)}
                  onPlay={handlePlayGameCard}
                  onEdit={handleEditCustomGame}
                  onDuplicate={handleDuplicateCustomGame}
                  onAssign={(gm) => setAssigningGame(gm)}
                  onDelete={handleDeleteCustomGame}
                  onToggleFeatured={handleToggleFeatured}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: THƯ VIỆN DÙNG CHUNG */}
        {activeTab === 'shared' && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <h3 className="text-base font-black text-slate-900">
                🌐 Thư Viện Học Liệu Trò Chơi Dùng Chung ({sharedCustomGames.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Các trò chơi Ô chữ và Khóa bí mật đã được mở chia sẻ công khai để học sinh luyện tập và giáo viên nhân bản giảng dạy.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {sharedCustomGames.map((g) => (
                <GameCard
                  key={g.id}
                  game={g}
                  isTeacher={isTeacher}
                  isFeatured={featuredIds.includes(g.id)}
                  onPlay={handlePlayGameCard}
                  onEdit={isTeacher ? handleEditCustomGame : undefined}
                  onDuplicate={isTeacher ? handleDuplicateCustomGame : undefined}
                  onAssign={isTeacher ? (gm) => setAssigningGame(gm) : undefined}
                  onToggleFeatured={isTeacher ? handleToggleFeatured : undefined}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: GIAO BÀI */}
        {activeTab === 'assign' && (
          <div className="space-y-4">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <Send className="w-4 h-4 text-emerald-600" />
                  <span>Danh Sách Trò Chơi Đã Giao Cho Học Sinh ({assignments.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isTeacher
                    ? 'Chọn bất kỳ trò chơi Ô chữ hoặc Khóa bí mật nào để giao lớp và tự động gắn vào tiết học.'
                    : 'Bấm "Chơi làm bài" để hoàn thành nhiệm vụ trò chơi thầy cô đã giao.'}
                </p>
              </div>
              {isTeacher && customGames.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAssigningGame(customGames[0])}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center space-x-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Giao trò chơi mới</span>
                </button>
              )}
            </div>

            {assignments.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-2">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="text-sm font-black text-slate-700">Chưa có bài trò chơi nào được giao</div>
                <p className="text-xs text-slate-500">
                  {isTeacher
                    ? 'Hãy bấm nút Giao bài (✈️) trên bất kỳ trò chơi Ô chữ hoặc Khóa bí mật nào để giao cho lớp!'
                    : 'Khi giáo viên giao trò chơi ôn tập, nhiệm vụ sẽ xuất hiện tại đây.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignments.map((asg) => {
                  const targetGame = customGames.find((g) => g.id === asg.gameId);
                  return (
                    <div
                      key={asg.id}
                      className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-black text-[10px]">
                            {asg.gameType === 'crossword' ? '🧩 Ô chữ' : '🔐 Khóa bí mật'} • {asg.targetClass}
                          </span>
                          <h4 className="text-sm font-black text-slate-900 mt-1.5">{asg.gameTitle}</h4>
                        </div>
                        {isTeacher && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAssignment(asg.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 space-y-1">
                        <div>
                          📚 Học liệu: <b>{asg.grade} → {asg.unit} → {asg.lesson}</b>
                        </div>
                        <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>Hạn: {asg.deadline}</span>
                          </span>
                          {asg.assessmentMode && (
                            <span className="text-rose-700 font-bold flex items-center space-x-1">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Chế độ Đánh giá (Ẩn đáp án)</span>
                            </span>
                          )}
                        </div>
                        {asg.instructions && (
                          <p className="italic text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100">
                            &ldquo;{asg.instructions}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        {targetGame ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPlayingCustomState({
                                game: targetGame,
                                assessmentMode: !isTeacher || asg.assessmentMode,
                              })
                            }
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center space-x-1.5 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                            <span>{isTeacher ? 'Mở trình chiếu' : 'Chơi làm bài ngay'}</span>
                          </button>
                        ) : (
                          <span className="text-xs text-rose-500 font-bold">Trò chơi gốc đã bị xóa</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 7: KẾT QUẢ HỌC SINH */}
        {activeTab === 'results' && (
          <GameResultsTab
            results={results}
            isTeacher={isTeacher}
            currentStudentName={currentUserName}
          />
        )}

        {/* TAB 8: HƯỚNG DẪN */}
        {activeTab === 'guide' && <GameGuideTab />}
      </div>

      {/* LAUNCHER CÁC GAME NỘI BỘ SỔ NỀ NẾP (LAZY LOADED) */}
      <GameLauncherModal
        modalKey={activeBuiltinModalKey}
        onClose={() => setActiveBuiltinModalKey(null)}
      />

      {/* PLAYER Ô CHỮ KIẾN THỨC */}
      {playingCustomState?.game?.type === 'crossword' && (
        <CrosswordPlayer
          game={playingCustomState.game}
          isTeacher={isTeacher}
          assessmentMode={Boolean(playingCustomState.assessmentMode)}
          studentName={currentUserName}
          onClose={() => setPlayingCustomState(null)}
          onSubmitResult={handleSubmitGameResult}
        />
      )}

      {/* PLAYER KHÓA BÍ MẬT */}
      {playingCustomState?.game?.type === 'secret-code' && (
        <SecretCodePlayer
          game={playingCustomState.game}
          isTeacher={isTeacher}
          assessmentMode={Boolean(playingCustomState.assessmentMode)}
          studentName={currentUserName}
          onClose={() => setPlayingCustomState(null)}
          onSubmitResult={handleSubmitGameResult}
        />
      )}

      {/* MODAL GIAO BÀI & GẮN HỌC LIỆU */}
      <GameAssignModal
        game={assigningGame}
        isOpen={Boolean(assigningGame)}
        onClose={() => setAssigningGame(null)}
        onConfirmAssign={handleConfirmAssign}
      />
    </div>
  );
}
