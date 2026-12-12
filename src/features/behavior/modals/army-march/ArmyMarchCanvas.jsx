import React, { useEffect, useRef } from 'react';
import {
  MARCH_ASSETS,
  getTerrainGroundY,
  getTerrainSlope,
} from './armyMarchConfig';
import { renderMarchScenery, drawEnvironmentalEffects } from './sceneryRenderer';
import {
  drawChibiSoldier,
  drawSoldierNameplates,
  drawSpeechBubble,
} from './soldierRenderer';

// Vẽ thẻ tiêu đề mở màn "Bộ Đội Hành Quân" giữa màn hình (giống video tham khảo)
function drawIntroTitleCard(ctx, width, height, time) {
  const cardW = Math.min(340, width * 0.42);
  const cardH = 195;
  const cx = width * 0.5;
  const cy = height * 0.34;
  const popScale = Math.min(1, 0.85 + Math.sin(Math.min(1, time * 2.5) * Math.PI * 0.5) * 0.15);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(popScale, popScale);
  ctx.rotate(-0.025);

  // Bóng đổ thẻ
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.roundRect(-cardW / 2 + 5, -cardH / 2 + 8, cardW, cardH, 22);
  ctx.fill();

  // Khung giấy kem ấm sang trọng
  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = '#65A30D';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 22);
  ctx.fill();
  ctx.stroke();

  // Chiến sĩ chibi giơ tay chào ở giữa thẻ
  drawChibiSoldier(
    ctx,
    { animState: 'salute', facing: 1, stridePhase: 0, gender: 'male', seed: 1 },
    0,
    24,
    time,
    { scale: 1.85 }
  );

  // Chữ tiêu đề "Bộ Đội Hành Quân"
  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#B91C1C';
  ctx.fillText('Bộ Đội Hành Quân', 0, cardH / 2 - 28);

  ctx.restore();
}

// Vẽ chữ sự kiện nổi bật giữa trời (VD: "Đá lở! Cẩn thận!", "TÕM!", "Mưa rừng! Đi tiếp nào!")
function drawEventBanner(ctx, width, height, text, timer) {
  if (!text || timer <= 0) return;
  const alpha = Math.min(1, timer * 2.2);
  const bounce = 1 + Math.sin(timer * 10) * 0.03;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(width * 0.52, height * 0.23);
  ctx.scale(bounce, bounce);

  ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Viền xanh đậm / đen nổi bật trên nền trời sáng
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#0F172A';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, 0, 0);

  const grad = ctx.createLinearGradient(0, -18, 0, 18);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.55, '#FFFFFF');
  grad.addColorStop(1, '#BAE6FD');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);

  ctx.restore();
}

export default function ArmyMarchCanvas({ simRef }) {
  const canvasRef = useRef(null);
  const imagesRef = useRef({});
  const rafRef = useRef(null);
  const lastFrameRef = useRef(0);

  // Tải sẵn toàn bộ tranh 2D digital painting
  useEffect(() => {
    const loaded = {};
    ['bgForest', 'bgWaterfall', 'bgTerraces', 'bgSummit'].forEach((key) => {
      const img = new Image();
      img.src = MARCH_ASSETS[key];
      loaded[key] = img;
    });
    imagesRef.current = loaded;
  }, []);

  // Vòng lặp Render 60FPS tách biệt khỏi React state để luôn siêu mượt với 40 học sinh
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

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
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize);

    const loop = (nowMs) => {
      if (!lastFrameRef.current) lastFrameRef.current = nowMs;
      const dt = (nowMs - lastFrameRef.current) / 1000;
      lastFrameRef.current = nowMs;

      const sim = simRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewW = canvas.width / dpr;
      const viewH = canvas.height / dpr;

      if (sim && viewW > 0 && viewH > 0) {
        sim.update(dt, viewW, viewH);

        ctx.save();
        // Áp dụng Zoom Camera mượt & rung lắc nhẹ khi đá lở
        const zoom = sim.cameraZoom || 1;
        const shakeX = sim.shakeAmount ? (Math.random() - 0.5) * sim.shakeAmount : 0;
        const shakeY = sim.shakeAmount ? (Math.random() - 0.5) * sim.shakeAmount : 0;
        const anchorX = viewW * 0.56;
        const anchorY = viewH * 0.68;

        ctx.translate(anchorX + shakeX, anchorY + shakeY);
        ctx.scale(zoom, zoom);
        ctx.translate(-anchorX, -anchorY);

        // 1. Vẽ 4 lớp phong cảnh Digital Painting Parallax + Cầu tre + Suối + Đỉnh núi + Cờ
        renderMarchScenery(ctx, viewW, viewH, sim.cameraX, sim.time, imagesRef.current, {
          rainIntensity: sim.rainIntensity,
          flagPlanted: sim.flagPlanted,
        });

        // 2. Thu thập tất cả chiến sĩ + Chỉ huy, sắp xếp theo chiều sâu Y (Painter's Algorithm)
        const drawList = [];
        sim.soldiers.forEach((s) => {
          const sx = s.x - sim.cameraX;
          if (sx < -90 || sx > viewW + 90) return;
          const groundY = getTerrainGroundY(s.x, viewH) + s.laneOffsetY;
          const slope = getTerrainSlope(s.x, viewH);
          drawList.push({
            entity: s,
            sx,
            sy: groundY,
            slope,
            isCommander: false,
            scale: (s.depthScale || 1) * (viewH < 460 ? 0.85 : 0.96),
          });
        });

        const cmdX = sim.commander.x - sim.cameraX;
        const cmdY = getTerrainGroundY(sim.commander.x, viewH) + sim.commander.laneOffsetY;
        const cmdSlope = getTerrainSlope(sim.commander.x, viewH);
        drawList.push({
          entity: sim.commander,
          sx: cmdX,
          sy: cmdY,
          slope: cmdSlope,
          isCommander: true,
          scale: viewH < 460 ? 0.98 : 1.1,
        });

        // Sắp xếp từ xa đến gần để nhân vật trước che nhân vật sau tự nhiên
        drawList.sort((a, b) => a.sy - b.sy);

        const nameplates = [];
        drawList.forEach((item) => {
          const isHighlight =
            item.entity.isChosen &&
            (sim.phase === 'FINALE_RUN' ||
              sim.phase === 'FINISHED' ||
              item.entity.animState === 'tired');

          drawChibiSoldier(ctx, item.entity, item.sx, item.sy, sim.time, {
            scale: item.scale,
            slopeAngle: item.slope,
            isCommander: item.isCommander,
            isHoldingMap: item.isCommander && sim.isHoldingMap,
            isSelectedGlow: isHighlight,
          });

          if (!item.isCommander) {
            nameplates.push({
              label: item.entity.shortName,
              anchorX: item.sx,
              anchorY: item.sy - 62 * item.scale + (item.entity.jumpY || 0),
              isHighlight,
            });
          }
        });

        // 3. Vẽ thẻ tên chiến sĩ chống chồng lấn thông minh
        drawSoldierNameplates(ctx, nameplates);

        // 4. Vẽ hiệu ứng môi trường lớp tiền cảnh (bụi chân, đá lở, sóng té, khỉ rừng, dây leo, lá rơi, mưa, pháo giấy)
        drawEnvironmentalEffects(ctx, viewW, viewH, sim.cameraX, sim.time, {
          leaves: sim.leaves,
          dustPuffs: sim.dustPuffs,
          boulders: sim.boulders,
          splashDrops: sim.splashDrops,
          confetti: sim.confetti,
          monkeys: sim.monkeys,
          vineZone: sim.vineZone,
          rainIntensity: sim.rainIntensity,
        });

        // 5. Bong bóng lời thoại của Chỉ huy & Đội quân
        if (sim.commanderSpeech) {
          drawSpeechBubble(ctx, cmdX - 10, cmdY - 76, sim.commanderSpeech, {
            bgColor: '#FEF08A',
            borderColor: '#1E293B',
            textColor: '#0F172A',
          });
        }
        if (sim.squadSpeech && sim.soldiers.length > 0) {
          const midSoldier = sim.soldiers[Math.floor(sim.soldiers.length / 2)];
          const msx = midSoldier.x - sim.cameraX;
          const msy = getTerrainGroundY(midSoldier.x, viewH);
          drawSpeechBubble(ctx, msx, msy - 88, sim.squadSpeech, {
            bgColor: '#FFFFFF',
            borderColor: '#1E293B',
            textColor: '#0F172A',
          });
        }

        ctx.restore();

        // 6. Các yếu tố HUD không bị zoom theo camera (Thẻ mở màn, Banner sự kiện)
        if (sim.showTitleCard && sim.phase === 'INTRO') {
          drawIntroTitleCard(ctx, viewW, viewH, sim.time);
        }
        if (sim.bannerText && sim.bannerTimer > 0) {
          drawEventBanner(ctx, viewW, viewH, sim.bannerText, sim.bannerTimer);
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [simRef]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block select-none"
    />
  );
}
