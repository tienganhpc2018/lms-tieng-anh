// 2 Trò chơi mẫu (Demo) được tạo hoàn toàn bằng chính bộ máy thiết kế Crossword & Secret Code
// Dùng làm học liệu khởi tạo để giáo viên có thể trình chiếu, sửa, nhân bản hoặc giao bài ngay lập tức

export const DEMO_CROSSWORD_GAME = {
  id: 'custom-cw-demo-grade7-u6',
  slug: 'o-chu-tieng-anh-7-unit-6-getting-started',
  title: 'Ô Chữ Từ Vựng: A Visit to a School (Tiếng Anh 7 – Unit 6)',
  description:
    'Ô chữ khởi động Getting Started giúp học sinh ôn nhanh 7 từ vựng trọng tâm về trường học, thư viện và phòng thí nghiệm với từ khóa dọc bí mật.',
  type: 'crossword',
  category: 'knowledge',
  subject: 'Tiếng Anh',
  grade: 'Lớp 7',
  unit: 'Unit 6',
  lesson: 'Getting Started',
  thumbnail: '/images/game-studio/thumb-crossword.jpg',
  visibility: 'shared', // 'private' | 'shared'
  status: 'active',
  featured: true,
  isDemo: true,
  createdBy: 'Thầy Nguyễn Văn Hải',
  createdAt: '2026-12-17T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
  config: {
    mode: 'keyword', // 'keyword' (căn dọc từ khóa) | 'grid' (lưới 2D tự do)
    keyword: 'SCHOOLS',
    keywordHint: 'Nơi chúng ta học tập, gặp gỡ thầy cô và bạn bè mỗi ngày (7 chữ cái)',
    timeLimitSec: 300,
    pointsPerRow: 10,
    keywordBonusPoints: 30,
    soundEnabled: true,
    rows: [
      {
        id: 'cw-r1',
        answer: 'SCIENCE',
        clue: 'Môn Khoa học tự nhiên (Vật lý, Hóa học, Sinh học) trong tiếng Anh là gì?',
        keyCharIndex: 0, // S
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      },
      {
        id: 'cw-r2',
        answer: 'CLASSROOM',
        clue: 'Phòng học nơi cả lớp ngồi nghe giảng hằng ngày.',
        keyCharIndex: 0, // C
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      },
      {
        id: 'cw-r3',
        answer: 'TEACHER',
        clue: 'Người trực tiếp giảng dạy và dìu dắt học sinh trên lớp.',
        keyCharIndex: 4, // H
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      },
      {
        id: 'cw-r4',
        answer: 'LIBRARY',
        clue: 'Nơi lưu giữ rất nhiều sách báo để học sinh đến đọc và mượn về nhà.',
        keyCharIndex: 1, // I? wait -> let's use PROJECT / NOTEBOOK for O!
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      },
      {
        id: 'cw-r5',
        answer: 'NOTEBOOK',
        clue: 'Quyển vở ghi chép bài học trên lớp.',
        keyCharIndex: 1, // O
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      },
      {
        id: 'cw-r6',
        answer: 'PLAYGROUND',
        clue: 'Sân chơi rộng rãi nơi học sinh vui đùa vào giờ ra chơi.',
        keyCharIndex: 1, // L
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      },
      {
        id: 'cw-r7',
        answer: 'STUDENT',
        clue: 'Từ tiếng Anh chỉ bạn học sinh ngồi trên ghế nhà trường.',
        keyCharIndex: 0, // S
        imageUrl: '',
        audioUrl: '',
        useTts: true,
      },
    ],
  },
};

// Sửa hàng 4 để khớp chính xác chữ 'O' trong từ khóa dọc 'SCHOOLS' (S-C-H-O-O-L-S)
DEMO_CROSSWORD_GAME.config.rows[3] = {
  id: 'cw-r4',
  answer: 'OUTDOOR',
  clue: 'Các hoạt động ngoài trời (_______ activities) tại sân trường.',
  keyCharIndex: 0, // O
  imageUrl: '',
  audioUrl: '',
  useTts: true,
};

export const DEMO_SECRET_CODE_GAME = {
  id: 'custom-sc-demo-grade9-u5',
  slug: 'khoa-bi-mat-tieng-anh-9-unit-5-looking-back',
  title: 'Khóa Bí Mật: Our Experiences (Tiếng Anh 9 – Unit 5)',
  description:
    'Trò chơi truy tìm từ vựng ẩn trong ma trận chữ cái gồm 2 bảng chơi liên tiếp, giúp học sinh củng cố từ vựng Unit 5 Looking Back qua thao tác kéo chuột hoặc vuốt màn hình.',
  type: 'secret-code',
  category: 'review',
  subject: 'Tiếng Anh',
  grade: 'Lớp 9',
  unit: 'Unit 5',
  lesson: 'Looking Back',
  thumbnail: '/images/game-studio/thumb-secret-code.jpg',
  visibility: 'shared',
  status: 'active',
  featured: true,
  isDemo: true,
  createdBy: 'Thầy Nguyễn Văn Hải',
  createdAt: '2026-12-17T08:05:00.000Z',
  updatedAt: '2026-12-17T08:05:00.000Z',
  config: {
    gridSize: 10,
    timeLimitSec: 240,
    pointsPerWord: 15,
    soundEnabled: true,
    directions: {
      horizontal: true,
      vertical: true,
      diagonal: true,
      reverse: false,
    },
    boards: [
      {
        id: 'sc-board-1',
        title: 'Bảng 1: Hoạt động trải nghiệm đáng nhớ',
        words: [
          { id: 'w1', word: 'CAMPING', clue: 'Hoạt động dựng lều cắm trại qua đêm ngoài thiên nhiên', hint: 'C _ M _ I _ G' },
          { id: 'w2', word: 'SNORKEL', clue: 'Lặn với ống thở ngắm rạn san hô dưới biển', hint: 'S _ O _ K _ L' },
          { id: 'w3', word: 'CORAL', clue: 'Rạn san hô rực rỡ dưới đáy đại dương', hint: 'C _ R _ L' },
          { id: 'w4', word: 'ECO', clue: 'Tiền tố chỉ du lịch sinh thái thân thiện môi trường (___-tour)', hint: 'E _ O' },
          { id: 'w5', word: 'TRIBAL', clue: 'Điệu múa bộ lạc truyền thống (______ dance)', hint: 'T _ I _ A L' },
        ],
      },
      {
        id: 'sc-board-2',
        title: 'Bảng 2: Cảm xúc & Kỷ niệm tuổi học trò',
        words: [
          { id: 'w6', word: 'AMAZING', clue: 'Tuyệt vời, đáng kinh ngạc', hint: 'A _ A _ I _ G' },
          { id: 'w7', word: 'BRILLIANT', clue: 'Xuất sắc, rực rỡ khó quên', hint: 'B _ I _ L _ A _ T' },
          { id: 'w8', word: 'THRILLING', clue: 'Hồi hộp, gay cấn và đầy phấn khích', hint: 'T _ R _ L _ I _ G' },
          { id: 'w9', word: 'MEMORABLE', clue: 'Đáng nhớ, lưu giữ mãi trong ký ức', hint: 'M _ M _ R _ B _ E' },
        ],
      },
    ],
  },
};

export const INITIAL_DEMO_GAMES = [DEMO_CROSSWORD_GAME, DEMO_SECRET_CODE_GAME];
