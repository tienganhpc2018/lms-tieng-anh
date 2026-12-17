// GAME REGISTRY TRUNG TÂM – MR HAI GAME STUDIO 4.0
// Nguồn dữ liệu duy nhất (Single Source of Truth) cho cả Trang Chủ Dashboard và Phân Hệ Game Studio 4.0
// Tái sử dụng siteSettingsService (localStorage 0ms + Supabase site_settings + Cloud JSON) -> KHÔNG cần tạo SQL migration rủi ro!

import { getSiteSetting, saveSiteSetting } from '../../services/siteSettingsService';
import { INITIAL_DEMO_GAMES } from './gameStudioSeedDemos';

export const GAME_CATEGORIES = [
  { id: 'all', label: 'Tất cả nhóm', icon: '🎯' },
  { id: 'discipline', label: 'Thi đua & Nề nếp', icon: '🛡️' },
  { id: 'classroom', label: 'Tương tác lớp học', icon: '⚡' },
  { id: 'knowledge', label: 'Trò chơi kiến thức', icon: '🧩' },
  { id: 'experiential', label: 'Học tập trải nghiệm', icon: '🏕️' },
  { id: '3d', label: 'Trò chơi 3D', icon: '🧊' },
  { id: 'review', label: 'Ôn tập & Đánh giá', icon: '🔐' },
];

export const SUBJECT_OPTIONS = ['Tất cả môn', 'Tiếng Anh', 'Tổng hợp / Nề nếp', 'Khoa học', 'Kỹ năng sống'];
export const GRADE_OPTIONS = ['Tất cả khối', 'Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9', 'Liên khối THCS'];
export const UNIT_OPTIONS = [
  'Tất cả Unit',
  'Unit 1', 'Unit 2', 'Unit 3', 'Unit 4', 'Unit 5', 'Unit 6',
  'Unit 7', 'Unit 8', 'Unit 9', 'Unit 10', 'Unit 11', 'Unit 12',
];
export const LESSON_OPTIONS = [
  'Tất cả Lesson',
  'Getting Started',
  'A Closer Look 1',
  'A Closer Look 2',
  'Communication',
  'Skills 1',
  'Skills 2',
  'Looking Back',
];

// Danh sách các trò chơi ĐÃ XÁC MINH hoạt động thực tế trong LMS Học Liệu (và liên kết ngoài hợp lệ)
// TUYỆT ĐỐI không đăng ký game giả hoặc đường dẫn lỗi!
export const BUILTIN_VERIFIED_GAMES = [
  {
    id: 'builtin-army-march',
    slug: 'bo-doi-hanh-quan',
    title: 'Bộ Đội Hành Quân 🎖️',
    description:
      'Trò chơi hành quân 2D Digital Painting 5 lớp parallax, hoạt hình xương chibi, cắt cảnh ống nhòm — hỗ trợ 3 chế độ: 1 về cuối, 3 về cuối, Về nhất nhận thưởng.',
    thumbnail: '/images/march-game/bg-forest.jpg',
    category: 'discipline',
    gameType: 'builtin-modal',
    modalKey: 'army-march',
    subject: 'Tổng hợp / Nề nếp',
    grade: 'Liên khối THCS',
    unit: '',
    lesson: '',
    route: '/game-studio?play=bo-doi-hanh-quan',
    access: 'teacher',
    status: 'active',
    order: 1,
    featured: true,
    sourceLabel: 'Tích hợp nội bộ • Sổ Nề Nếp',
  },
  {
    id: 'tool-crossword-studio',
    slug: 'crossword-o-chu-kien-thuc',
    title: 'Crossword – Ô Chữ Kiến Thức 🧩',
    description:
      'Xưởng thiết kế & trình chiếu Ô chữ từ vựng, tự động căn chữ vào cột từ khóa dọc, hỗ trợ hình ảnh, âm thanh TTS, lưới nâng cao và giao bài cho học sinh.',
    thumbnail: '/images/game-studio/thumb-crossword.jpg',
    category: 'knowledge',
    gameType: 'studio-tool',
    toolKey: 'crossword',
    subject: 'Tiếng Anh',
    grade: 'Liên khối THCS',
    unit: 'Unit 6',
    lesson: 'Getting Started',
    route: '/game-studio?tab=create&tool=crossword',
    access: 'all',
    status: 'active',
    order: 2,
    featured: true,
    sourceLabel: 'Xưởng thiết kế 4.0 • Mới',
  },
  {
    id: 'tool-secret-code-studio',
    slug: 'secret-code-khoa-bi-mat',
    title: 'Secret Code – Khóa Bí Mật 🔐',
    description:
      'Bộ máy tạo ma trận chữ cái giấu từ tự động theo 8 hướng, kéo chuột hoặc vuốt tìm từ khóa, hỗ trợ nhiều bảng liên tiếp, đếm ngược và giao bài.',
    thumbnail: '/images/game-studio/thumb-secret-code.jpg',
    category: 'review',
    gameType: 'studio-tool',
    toolKey: 'secret-code',
    subject: 'Tiếng Anh',
    grade: 'Liên khối THCS',
    unit: 'Unit 5',
    lesson: 'Looking Back',
    route: '/game-studio?tab=create&tool=secret-code',
    access: 'all',
    status: 'active',
    order: 3,
    featured: true,
    sourceLabel: 'Xưởng thiết kế 4.0 • Mới',
  },
  {
    id: 'builtin-duck-race',
    slug: 'dua-vit-vang-song-nuoc',
    title: 'Đua Vịt Vàng Sông Nước 🦆',
    description:
      'Cuộc đua vịt sôi động trên dòng sông xanh giúp khuấy động không khí lớp học, gọi tên học sinh ngẫu nhiên và trao sao thưởng ngay trong tiết dạy.',
    thumbnail: '/images/game-studio/thumb-duck-race.jpg',
    category: 'classroom',
    gameType: 'builtin-modal',
    modalKey: 'duck-race',
    subject: 'Tổng hợp / Nề nếp',
    grade: 'Liên khối THCS',
    unit: '',
    lesson: '',
    route: '/game-studio?play=dua-vit-vang-song-nuoc',
    access: 'teacher',
    status: 'active',
    order: 4,
    featured: true,
    sourceLabel: 'Tích hợp nội bộ • Sổ Nề Nếp',
  },
  {
    id: 'builtin-marble-race',
    slug: 'game-bi-lan-goi-ten',
    title: 'Game Bi Lăn Vật Lý 🔮',
    description:
      'Đường đua bi lăn đa bản đồ (Phễu cổ chai, Tháp Pinball, Thác Zíc Zắc) với hiệu ứng vật lý chân thực và bảng xếp hạng trực tiếp.',
    thumbnail: '/images/game-studio/thumb-marble-race.jpg',
    category: 'classroom',
    gameType: 'builtin-modal',
    modalKey: 'marble-race',
    subject: 'Tổng hợp / Nề nếp',
    grade: 'Liên khối THCS',
    unit: '',
    lesson: '',
    route: '/game-studio?play=game-bi-lan-goi-ten',
    access: 'teacher',
    status: 'active',
    order: 5,
    featured: true,
    sourceLabel: 'Tích hợp nội bộ • Sổ Nề Nếp',
  },
  {
    id: 'builtin-tet-hai-hoa',
    slug: 'hai-hoa-dan-chu-tri-thuc',
    title: 'Hái Hoa Tri Thức & Câu Hỏi 🌸',
    description:
      'Trò chơi hái hoa mai trả lời câu hỏi kiến thức trên lớp kèm ngân hàng câu hỏi tùy chỉnh, hiệu ứng lì xì và cộng điểm thi đua.',
    thumbnail: '/images/tet/tree_mai_real.jpg',
    category: 'experiential',
    gameType: 'builtin-modal',
    modalKey: 'tet-hai-hoa',
    subject: 'Tiếng Anh',
    grade: 'Liên khối THCS',
    unit: '',
    lesson: '',
    route: '/game-studio?play=hai-hoa-dan-chu-tri-thuc',
    access: 'teacher',
    status: 'active',
    order: 6,
    featured: true,
    sourceLabel: 'Tích hợp nội bộ • Sổ Nề Nếp',
  },
  {
    id: 'builtin-blind-pouch',
    slug: 'xe-tui-mu-may-man',
    title: 'Xé Túi Mù May Mắn 🎁',
    description:
      'Hoạt động tương tác xé túi quà bí mật nhận nhiệm vụ hoặc phần thưởng ngẫu nhiên tạo sự bất ngờ hào hứng cuối tiết học.',
    thumbnail: '/images/game-studio/thumb-blind-pouch.jpg',
    category: 'classroom',
    gameType: 'builtin-modal',
    modalKey: 'blind-pouch',
    subject: 'Tổng hợp / Nề nếp',
    grade: 'Liên khối THCS',
    unit: '',
    lesson: '',
    route: '/game-studio?play=xe-tui-mu-may-man',
    access: 'teacher',
    status: 'active',
    order: 7,
    featured: false,
    sourceLabel: 'Tích hợp nội bộ • Sổ Nề Nếp',
  },
  {
    id: 'builtin-suspense-call',
    slug: 'goi-ten-kich-tinh',
    title: 'Gọi Tên Kịch Tính (1 & 3 HS) ⚡',
    description:
      'Vòng chọn tên hồi hộp kèm âm thanh trống dồn, hỗ trợ gọi nhanh 1 học sinh hoặc nhóm 3 học sinh lên bảng kiểm tra bài cũ.',
    thumbnail: '/images/march-game/bg-summit.jpg',
    category: 'discipline',
    gameType: 'builtin-modal',
    modalKey: 'suspense-call',
    subject: 'Tổng hợp / Nề nếp',
    grade: 'Liên khối THCS',
    unit: '',
    lesson: '',
    route: '/game-studio?play=goi-ten-kich-tinh',
    access: 'teacher',
    status: 'active',
    order: 8,
    featured: false,
    sourceLabel: 'Tích hợp nội bộ • Sổ Nề Nếp',
  },
  {
    id: 'external-so-chu-nhiem-hub',
    slug: 'kho-game-so-chu-nhiem-3d',
    title: 'Kho Game Sổ Chủ Nhiệm (Giáng Sinh, Vườn Dưa, Rubik 3D) 🧊',
    description:
      'Liên kết trực tiếp tới hệ thống Sổ Chủ Nhiệm (Vercel Production đã xác minh) chứa bộ trò chơi 3D & chủ đề lễ hội chuyên biệt.',
    thumbnail: '/images/march-game/bg-terraces.jpg',
    category: '3d',
    gameType: 'external-link',
    externalUrl: 'https://so-chu-nhiem-eight.vercel.app',
    subject: 'Tổng hợp / Nề nếp',
    grade: 'Liên khối THCS',
    unit: '',
    lesson: '',
    route: 'https://so-chu-nhiem-eight.vercel.app',
    access: 'teacher',
    status: 'active',
    order: 9,
    featured: false,
    sourceLabel: 'Liên kết ngoài • Vercel Production',
  },
];

// Khóa lưu trữ trong bảng site_settings hiện có (không cần SQL migration mới)
const KEYS = {
  CUSTOM_GAMES: 'game_studio_custom_games_v1',
  ASSIGNMENTS: 'game_studio_assignments_v1',
  RESULTS: 'game_studio_results_v1',
  FEATURED_IDS: 'game_studio_featured_ids_v1',
  LESSON_LINKS: 'game_studio_lesson_links_v1',
};

// 1. Tải danh sách trò chơi tự thiết kế (Ô chữ & Khóa bí mật)
export async function loadCustomStudioGames() {
  const data = await getSiteSetting(KEYS.CUSTOM_GAMES, INITIAL_DEMO_GAMES);
  if (!Array.isArray(data) || data.length === 0) return INITIAL_DEMO_GAMES;
  return data;
}

export async function saveCustomStudioGames(games) {
  return saveSiteSetting(KEYS.CUSTOM_GAMES, games);
}

// 2. Tải danh sách ID game nổi bật hiển thị trên Trang Chủ (tối đa 6 game)
export async function loadFeaturedGameIds() {
  const defaultIds = BUILTIN_VERIFIED_GAMES.filter((g) => g.featured)
    .slice(0, 6)
    .map((g) => g.id);
  const saved = await getSiteSetting(KEYS.FEATURED_IDS, defaultIds);
  if (!Array.isArray(saved) || saved.length === 0) return defaultIds;
  return saved.slice(0, 6);
}

export async function saveFeaturedGameIds(ids) {
  return saveSiteSetting(KEYS.FEATURED_IDS, ids.slice(0, 6));
}

// 3. Tổng hợp danh mục Game Registry duy nhất (gồm game xác minh + game giáo viên tự tạo)
export function mergeGameRegistry(customGames = [], featuredIds = [], isTeacher = false, currentUserId = '') {
  const featuredSet = new Set(featuredIds);

  const normalizedCustom = (customGames || [])
    .filter((g) => {
      if (isTeacher) return true;
      // Học sinh chỉ thấy trò chơi chia sẻ công khai (hoặc được giao)
      return g.visibility === 'shared';
    })
    .map((g, idx) => ({
      ...g,
      gameType: 'custom-game',
      route: `/game-studio?playCustom=${g.id}`,
      access: g.visibility === 'shared' ? 'all' : 'teacher',
      order: 100 + idx,
      featured: featuredSet.has(g.id),
      sourceLabel: g.type === 'crossword' ? 'Ô chữ tự thiết kế' : 'Khóa bí mật tự thiết kế',
      isOwner: !currentUserId || g.ownerId === currentUserId || isTeacher,
    }));

  const normalizedBuiltin = BUILTIN_VERIFIED_GAMES.filter((g) => {
    if (isTeacher) return true;
    return g.access === 'all';
  }).map((g) => ({
    ...g,
    featured: featuredSet.size > 0 ? featuredSet.has(g.id) : g.featured,
  }));

  return [...normalizedBuiltin, ...normalizedCustom].sort((a, b) => a.order - b.order);
}

// 4. Quản lý Giao bài trò chơi cho lớp / học sinh (Tách biệt hoàn toàn khỏi điểm TT22)
export async function loadGameAssignments() {
  const data = await getSiteSetting(KEYS.ASSIGNMENTS, []);
  return Array.isArray(data) ? data : [];
}

export async function saveGameAssignments(list) {
  return saveSiteSetting(KEYS.ASSIGNMENTS, list);
}

// 5. Quản lý Kết quả chơi trò chơi của học sinh (Tách biệt hoàn toàn khỏi điểm TT22)
export async function loadGameResults() {
  const data = await getSiteSetting(KEYS.RESULTS, []);
  return Array.isArray(data) ? data : [];
}

export async function appendGameResult(resultItem) {
  const current = await loadGameResults();
  const next = [
    {
      ...resultItem,
      id: `gres-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      submittedAt: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 500);
  await saveSiteSetting(KEYS.RESULTS, next);
  return next;
}

// 6. Quản lý liên kết Trò chơi ↔ Học liệu bài giảng (Grade / Unit / Lesson)
export async function loadLessonGameLinks() {
  const data = await getSiteSetting(KEYS.LESSON_LINKS, {
    'Lớp 7__Unit 6__Getting Started': ['custom-cw-demo-grade7-u6'],
    'Lớp 8__Unit 1__Getting Started': ['custom-cw-demo-grade7-u6'],
    'Lớp 9__Unit 5__Looking Back': ['custom-sc-demo-grade9-u5'],
  });
  return data && typeof data === 'object' ? data : {};
}

export async function saveLessonGameLinks(linksMap) {
  return saveSiteSetting(KEYS.LESSON_LINKS, linksMap);
}

export function slugifyVietnamese(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `game-${Date.now()}`;
}
