import React from 'react';
import { BookOpen, Sparkles, ShieldCheck, Layers, MousePointerClick } from 'lucide-react';

export default function GameGuideTab() {
  const steps = [
    {
      icon: '🧩',
      title: '1. Thiết kế Ô Chữ Kiến Thức (Crossword)',
      points: [
        'Vào tab "3. Tạo trò chơi" → chọn "Crossword – Ô chữ kiến thức".',
        'Nhập Từ khóa dọc bí mật (VD: SCHOOLS) rồi bấm "Tự động tạo hàng theo từ khóa".',
        'Điền đáp án và câu hỏi từng hàng ngang; hệ thống tự căn thẳng chữ cái giao vào trục dọc màu vàng.',
        'Có thể tải ảnh minh họa trực tiếp lên Supabase Storage hoặc chọn chế độ "Xếp lưới 2D nâng cao" để tự vẽ hàng/cột.',
      ],
    },
    {
      icon: '🔐',
      title: '2. Thiết kế Khóa Bí Mật (Secret Code)',
      points: [
        'Chọn "Secret Code – Khóa bí mật", tùy chọn cỡ lưới (8×8 đến 14×14) và hướng giấu từ (Ngang, Dọc, Chéo, Đảo ngược).',
        'Bấm "+ Thêm bảng chơi" để tạo chuỗi 2–5 bảng liên tiếp cho 1 tiết ôn tập Looking Back.',
        'Bấm "Xáo ma trận" để đổi cách sắp chữ tự động mà không làm mất danh sách từ khóa.',
        'Khi chơi: học sinh giữ chuột kéo thẳng hoặc vuốt ngón tay trên điện thoại/bảng tương tác để giải mã từ.',
      ],
    },
    {
      icon: '📚',
      title: '3. Gắn trò chơi làm học liệu & Giao cho học sinh',
      points: [
        'Trong tab "4. Trò chơi của tôi", bấm nút Giao bài (✈️) để chọn Lớp, Unit, Lesson (VD: Tiếng Anh 7 → Unit 6 → Getting Started).',
        'Bật "Chế độ Đánh giá" để khóa nút mở đáp án khi học sinh tự chơi tại nhà.',
        'Mở phân hệ "Soạn Đề & Quản Lý → 3. Bài học & Học liệu" để thấy và trình chiếu ngay các trò chơi đã gắn cho từng tiết học.',
      ],
    },
    {
      icon: '🛡️',
      title: '4. Nguyên tắc phân quyền & tách biệt điểm TT22',
      points: [
        'Trò chơi mới tạo mặc định ở chế độ Riêng tư; Giáo viên có thể chuyển sang "Chia sẻ thư viện dùng chung" bất cứ lúc nào.',
        'Học sinh chỉ nhìn thấy trò chơi công khai hoặc bài trò chơi đã được giao, không thể chỉnh sửa hay xem đáp án trước.',
        'Toàn bộ điểm trò chơi được lưu tách biệt tại tab "7. Kết quả học sinh", KHÔNG làm sai lệch Sổ Điểm chính thức TT22 và Sổ Nề Nếp.',
      ],
    },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white p-6 rounded-3xl shadow-sm">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-[11px] font-black uppercase">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Cẩm Nang Sử Dụng Game Studio 4.0</span>
        </div>
        <h3 className="text-xl font-black mt-2">
          Quy trình 3 bước thiết kế & tổ chức dạy học bằng trò chơi tương tác
        </h3>
        <p className="text-xs text-emerald-100 mt-1 max-w-2xl">
          Không giới hạn số lượng trò chơi tạo mới • Trình chiếu toàn màn hình trên tivi/máy chiếu lớp học • Tương thích chuột máy tính và cảm ứng điện thoại.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {steps.map((s) => (
          <div
            key={s.title}
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3"
          >
            <div className="flex items-center space-x-2.5">
              <span className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-xl">
                {s.icon}
              </span>
              <h4 className="text-sm font-black text-slate-900">{s.title}</h4>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 font-medium list-disc pl-5 leading-relaxed">
              {s.points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
