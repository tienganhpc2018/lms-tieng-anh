import React, { useEffect, useRef, useState } from 'react';
import { MARCH_ASSETS } from './armyMarchConfig';
import { drawChibiSoldier, drawSoldierNameplates } from './soldierRenderer';

// Màn cắt cảnh điện ảnh đặc trưng theo video tham khảo Trần_Hữu_Thắng.mp4:
// 1. CUTSCENE_BINOCULARS: Cận cảnh Anh Chỉ Huy giơ ống nhòm ("THIẾU MỘT ĐỒNG CHÍ!")
// 2. CUTSCENE_SEARCH: Hiệu ứng ống nhòm hai vòng tròn tối, lia camera dọc đường rừng -> phát hiện bạn tụt lại ("KÌA RỒI!")
// 3. CUTSCENE_SANDAL: Cận cảnh tay cầm dép cao su đứt quai ("PỰC! Đứt quai dép rồi...")
// 4. CUTSCENE_CRY: Cận cảnh chiến sĩ (nam/nữ) vừa chạy vừa khóc dễ thương ("CHỜ EM VỚIII!" + dải ruy băng tên đầy đủ)

function BinocularSearchCanvas({ student }) {
  const canvasRef = useRef(null);
  const trailImgRef = useRef(null);
  const [spotted, setSpotted] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = MARCH_ASSETS.cutsceneTrail;
    trailImgRef.current = img;

    const timer = setTimeout(() => setSpotted(true), 1750);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;
    const startMs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth || 960;
      const h = parent.clientHeight || 540;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const render = (now) => {
      const elapsed = (now - startMs) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, w, h);

      // Chuyển động lia ống nhòm tìm kiếm mượt (quét sang phải -> lùi về giữa -> zoom nhẹ vào chiến sĩ)
      const searchT = Math.min(1, elapsed / 1.75);
      const easeT = searchT < 0.5 ? 2 * searchT * searchT : 1 - Math.pow(-2 * searchT + 2, 2) / 2;
      const panX = (0.35 - easeT * 0.35) * w * 0.28 + Math.sin(elapsed * 2.4) * (1 - searchT) * 18;
      const panY = (0.28 - easeT * 0.28) * h * 0.22;
      const zoom = 1.15 + (elapsed > 1.75 ? Math.min(0.18, (elapsed - 1.75) * 0.22) : 0);

      // Tạo vùng cắt ống nhòm 2 vòng tròn giao nhau đúng chuẩn điện ảnh
      ctx.save();
      const lensR = Math.min(w * 0.275, h * 0.415);
      const leftCx = w * 0.5 - lensR * 0.56;
      const rightCx = w * 0.5 + lensR * 0.56;
      const lensCy = h * 0.5;

      ctx.beginPath();
      ctx.arc(leftCx, lensCy, lensR, 0, Math.PI * 2);
      ctx.arc(rightCx, lensCy, lensR, 0, Math.PI * 2);
      ctx.clip();

      // Vẽ ảnh đường mòn rừng núi đang lia
      ctx.save();
      ctx.translate(w * 0.5 + panX, h * 0.5 + panY);
      ctx.scale(zoom, zoom);
      ctx.translate(-w * 0.5, -h * 0.5);

      const img = trailImgRef.current;
      if (img && img.complete && img.naturalWidth > 0) {
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const drawW = Math.max(w * 1.35, h * 1.35 * imgAspect);
        const drawH = drawW / imgAspect;
        ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
      } else {
        ctx.fillStyle = '#365314';
        ctx.fillRect(0, 0, w, h);
      }

      // Vẽ chính chiến sĩ đang tập tễnh tụt lại trên đường đất (hoạt hình xương trực tiếp!)
      const soldierX = w * 0.48;
      const soldierY = h * 0.56;
      drawChibiSoldier(
        ctx,
        {
          animState: 'tired',
          facing: 1,
          stridePhase: elapsed * 3.8,
          gender: student?.gender || 'male',
          seed: 7,
        },
        soldierX,
        soldierY,
        elapsed,
        { scale: Math.min(1.45, h / 370), slopeAngle: -0.1, isSelectedGlow: true }
      );

      // Thẻ tên vàng rực trên đầu chiến sĩ bị phát hiện
      drawSoldierNameplates(ctx, [
        {
          label: student?.shortName || student?.name || 'Chiến sĩ',
          anchorX: soldierX,
          anchorY: soldierY - 88,
          isHighlight: true,
        },
      ]);

      ctx.restore();

      // Hiệu ứng viền tối nhẹ bên trong thấu kính + ánh phản chiếu kính xanh nhạt
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, lensR * 0.65, w * 0.5, h * 0.5, lensR * 1.6);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.75, 'rgba(0,0,0,0.16)');
      vig.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Tâm ngắm mảnh của ống nhòm quân sự
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 24, h * 0.5);
      ctx.lineTo(w * 0.5 + 24, h * 0.5);
      ctx.moveTo(w * 0.5, h * 0.5 - 24);
      ctx.lineTo(w * 0.5, h * 0.5 + 24);
      ctx.stroke();

      ctx.restore();

      // Vẽ chữ "KÌA RỒI!" nổi bật khi đã khóa mục tiêu
      if (elapsed > 1.75) {
        const pop = Math.min(1, (elapsed - 1.75) * 4.5);
        ctx.save();
        ctx.translate(w * 0.5, h * 0.78);
        ctx.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3);
        ctx.font = '900 42px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#1E293B';
        ctx.lineJoin = 'round';
        ctx.strokeText('KÌA RỒI!', 0, 0);
        ctx.fillStyle = '#FACC15';
        ctx.fillText('KÌA RỒI!', 0, 0);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [student]);

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef} className="w-full h-full block" />
      {spotted && (
        <div className="sr-only">Đã tìm thấy chiến sĩ đang tụt lại phía sau</div>
      )}
    </div>
  );
}

export default function ArmyMarchCutsceneOverlay({ phase, chosenStudent }) {
  if (
    phase !== 'CUTSCENE_BINOCULARS' &&
    phase !== 'CUTSCENE_SEARCH' &&
    phase !== 'CUTSCENE_SANDAL' &&
    phase !== 'CUTSCENE_CRY'
  ) {
    return null;
  }

  const isGirl = chosenStudent?.gender === 'female';

  return (
    <div className="absolute inset-0 z-20 overflow-hidden bg-slate-950 animate-fade-in">
      {/* 1. CẮT CẢNH ỐNG NHÒM CẬN CẢNH */}
      {phase === 'CUTSCENE_BINOCULARS' && (
        <div className="relative w-full h-full flex items-center justify-center">
          <img
            src={MARCH_ASSETS.cutsceneBinoculars}
            alt="Chỉ huy nhìn ống nhòm"
            className="w-full h-full object-cover scale-105 transition-transform duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />
          <div className="absolute bottom-14 inset-x-0 text-center px-4">
            <span
              className="inline-block text-3xl sm:text-5xl font-black tracking-wide text-yellow-300 uppercase drop-shadow-[0_5px_0_rgba(15,23,42,0.95)]"
              style={{ WebkitTextStroke: '2px #1e293b' }}
            >
              THIẾU MỘT ĐỒNG CHÍ!
            </span>
          </div>
        </div>
      )}

      {/* 2. CẮT CẢNH TÌM KIẾM QUA THẤU KÍNH ỐNG NHÒM */}
      {phase === 'CUTSCENE_SEARCH' && (
        <BinocularSearchCanvas student={chosenStudent} />
      )}

      {/* 3. CẮT CẢNH ĐỨT QUAI DÉP CAO SU ("PỰC!") */}
      {phase === 'CUTSCENE_SANDAL' && (
        <div className="relative w-full h-full flex items-center justify-center">
          <img
            src={MARCH_ASSETS.cutsceneSandal}
            alt="Đứt quai dép rồi"
            className="w-full h-full object-cover animate-pulse"
            style={{ animationDuration: '2.2s' }}
          />
          {/* Chữ PỰC! phong cách truyện tranh */}
          <div className="absolute top-[18%] right-[16%] sm:right-[22%] rotate-6 animate-bounce">
            <span
              className="text-5xl sm:text-7xl font-black text-amber-300 drop-shadow-[0_6px_0_#1e293b]"
              style={{ WebkitTextStroke: '3px #1e3a8a' }}
            >
              PỰC!
            </span>
          </div>
          {/* Phụ đề hài hước bên dưới */}
          <div className="absolute bottom-14 inset-x-0 text-center px-4">
            <span className="inline-block px-6 py-2 rounded-full bg-slate-950/75 text-white text-xl sm:text-3xl font-black border border-white/25 shadow-xl">
              Đứt quai dép rồi...
            </span>
          </div>
        </div>
      )}

      {/* 4. CẮT CẢNH CHIẾN SĨ CHẠY VỪA KHÓC VỪA GỌI ("CHỜ EM VỚIII!") */}
      {phase === 'CUTSCENE_CRY' && (
        <div className="relative w-full h-full flex items-center justify-center">
          <img
            src={isGirl ? MARCH_ASSETS.cutsceneCryGirl : MARCH_ASSETS.cutsceneCryBoy}
            alt="Chờ em với"
            className="w-full h-full object-cover scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/40" />

          {/* Tiêu đề "CHỜ EM VỚIII!" phía trên */}
          <div className="absolute top-12 inset-x-0 text-center px-4 animate-bounce">
            <span
              className="text-4xl sm:text-6xl font-black text-white tracking-wider drop-shadow-[0_6px_0_#1e3a8a]"
              style={{ WebkitTextStroke: '3px #1e3a8a' }}
            >
              CHỜ EM VỚIII!
            </span>
          </div>

          {/* Ruy băng đỏ hiển thị họ tên đầy đủ của học sinh được chọn */}
          <div className="absolute bottom-14 inset-x-0 flex justify-center px-4">
            <div className="px-7 py-2.5 rounded-full bg-gradient-to-r from-red-700 via-red-600 to-rose-600 text-white font-black text-2xl sm:text-3xl border-[3px] border-white shadow-2xl tracking-wide">
              {chosenStudent?.name || 'Chiến sĩ nhỏ'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
