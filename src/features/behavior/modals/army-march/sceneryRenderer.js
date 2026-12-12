// Hệ thống vẽ phong cảnh 2D Digital Painting tách 5 lớp Parallax liền mạch
// Gồm:
//   Lớp 0 (0.10x): Bầu trời, mây trôi, tia nắng xuyên tán cây, chim bay xa
//   Lớp 1 (0.26x): Dãy núi xa mờ sương tạo chiều sâu không gian
//   Lớp 2 (0.48x): Tranh Digital Painting 4 vùng (Rừng già -> Thác suối -> Ruộng bậc thang -> Đỉnh núi) chuyển tiếp mờ mượt
//   Lớp 3 (1.00x): Mặt đường đất tự nhiên, suối nước sóng lấp lánh phản chiếu ánh sáng, cầu tre, dốc cỏ, vách đá đỉnh núi & cờ Việt Nam
//   Lớp 5 (1.28x): Tán lá tiền cảnh đung đưa, lá rơi, bụi đất, đá lở, sóng nước té, mưa rừng, pháo giấy

import { WORLD_CONFIG, getTerrainGroundY, smoothstep } from './armyMarchConfig';
import { drawWavingVietnamFlag } from './soldierRenderer';

// Vẽ mây trôi bồng bềnh (Lớp 0)
function drawDriftingClouds(ctx, width, height, cameraX, time, rainIntensity) {
  ctx.save();
  const cloudAlpha = 0.72 - rainIntensity * 0.28;
  const cloudColor = rainIntensity > 0.35 ? 'rgba(203, 213, 225,' : 'rgba(255, 255, 255,';

  for (let i = 0; i < 7; i++) {
    const base = i * 310 + 80;
    const parallaxX = ((base - cameraX * 0.08 + time * (7 + (i % 3) * 3)) % (width + 360)) - 180;
    const y = 36 + (i % 4) * 32;
    const scale = 0.72 + (i % 3) * 0.24;

    ctx.fillStyle = `${cloudColor}${cloudAlpha})`;
    ctx.beginPath();
    ctx.ellipse(parallaxX, y, 48 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(parallaxX - 28 * scale, y + 6 * scale, 32 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(parallaxX + 30 * scale, y + 5 * scale, 35 * scale, 15 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Vẽ đàn chim bay xa (Lớp 0)
function drawDistantBirds(ctx, width, height, cameraX, time, rainIntensity) {
  if (rainIntensity > 0.45) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 58, 76, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  for (let b = 0; b < 6; b++) {
    const speed = 26 + (b % 3) * 9;
    const bx = ((b * 210 + time * speed - cameraX * 0.14) % (width + 240)) - 80;
    const by = 52 + (b % 3) * 28 + Math.sin(time * 2.2 + b) * 7;
    const flap = Math.sin(time * 9.5 + b * 1.4) * 4.5;
    const span = 6 + (b % 2) * 2.5;

    ctx.beginPath();
    ctx.moveTo(bx - span, by - flap);
    ctx.quadraticCurveTo(bx - span * 0.45, by - 3.5, bx, by);
    ctx.quadraticCurveTo(bx + span * 0.45, by - 3.5, bx + span, by - flap);
    ctx.stroke();
  }
  ctx.restore();
}

// Vẽ dãy núi xa mờ sương (Lớp 1 - Parallax 0.26x)
function drawDistantMountainsLayer(ctx, width, height, cameraX) {
  ctx.save();
  const baseY = height * 0.54;
  ctx.fillStyle = 'rgba(65, 118, 128, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let sx = -40; sx <= width + 40; sx += 32) {
    const wx = sx + cameraX * 0.24;
    const ridge =
      Math.sin(wx * 0.0022) * 58 +
      Math.sin(wx * 0.0054 + 1.1) * 28 +
      Math.cos(wx * 0.0011) * 32;
    ctx.lineTo(sx, baseY - ridge);
  }
  ctx.lineTo(width + 40, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Vẽ tranh nền 2D Digital Painting liền mạch (Lớp 2 - Parallax 0.48x)
// Tự động hòa trộn mượt mà 4 vùng cảnh: Rừng già -> Suối thác -> Ruộng bậc thang -> Đỉnh núi
function drawSeamlessDigitalPaintingBackdrop(ctx, width, height, cameraX, images) {
  const weights = [
    {
      key: 'bgForest',
      alpha: 1 - smoothstep(780, 1380, cameraX),
    },
    {
      key: 'bgWaterfall',
      alpha:
        smoothstep(780, 1380, cameraX) * (1 - smoothstep(2300, 3050, cameraX)),
    },
    {
      key: 'bgTerraces',
      alpha:
        smoothstep(2300, 3050, cameraX) * (1 - smoothstep(3920, 4620, cameraX)),
    },
    {
      key: 'bgSummit',
      alpha: smoothstep(3920, 4620, cameraX),
    },
  ];

  // Nền trời dự phòng trường hợp ảnh đang tải
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#7DD3FC');
  skyGrad.addColorStop(0.55, '#D9F99D');
  skyGrad.addColorStop(1, '#3F6212');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Tỷ lệ vẽ phủ toàn bộ chiều cao (cover) có dịch chuyển parallax ngang mượt
  weights.forEach(({ key, alpha }) => {
    if (alpha <= 0.01) return;
    const img = images?.[key];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    const imgAspect = img.naturalWidth / img.naturalHeight;
    // Giãn rộng thêm 22% để dịch chuyển parallax mượt mà không lộ viền
    const drawH = height * 1.04;
    const drawW = Math.max(width * 1.28, drawH * imgAspect);

    // Tọa độ pan riêng cho từng vùng để cảnh trôi tự nhiên theo bước chân đoàn quân
    let localProgress = 0.5;
    if (key === 'bgForest') {
      localProgress = Math.max(0, Math.min(1, cameraX / 1380));
    } else if (key === 'bgWaterfall') {
      localProgress = Math.max(0, Math.min(1, (cameraX - 780) / 2200));
    } else if (key === 'bgTerraces') {
      localProgress = Math.max(0, Math.min(1, (cameraX - 2300) / 2200));
    } else if (key === 'bgSummit') {
      localProgress = Math.max(0, Math.min(1, (cameraX - 3920) / 1150));
    }

    const maxPanX = Math.max(0, drawW - width);
    const drawX = -maxPanX * localProgress;
    const drawY = -height * 0.02;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  });
}

// Vẽ tia nắng xuyên qua tán cây (Volumetric God Rays)
function drawSunbeams(ctx, width, height, cameraX, time, rainIntensity) {
  if (rainIntensity > 0.65) return;
  ctx.save();
  const baseOpacity = (1 - rainIntensity * 0.85) * 0.16;

  for (let i = 0; i < 5; i++) {
    const beamX = ((i * 290 - cameraX * 0.18 + Math.sin(time * 0.6 + i) * 28) % (width + 320)) - 120;
    const beamW = 75 + (i % 3) * 35;

    const grad = ctx.createLinearGradient(beamX, 0, beamX + 140, height * 0.82);
    grad.addColorStop(0, `rgba(255, 250, 205, ${baseOpacity})`);
    grad.addColorStop(0.55, `rgba(254, 249, 195, ${baseOpacity * 0.55})`);
    grad.addColorStop(1, 'rgba(254, 249, 195, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(beamX, 0);
    ctx.lineTo(beamX + beamW, 0);
    ctx.lineTo(beamX + beamW + 170, height * 0.85);
    ctx.lineTo(beamX + 115, height * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Vẽ dòng suối nước lấp lánh phản chiếu ánh sáng + sóng nước dưới chân cầu tre & bờ suối
function drawSparklingStream(ctx, width, height, cameraX, time) {
  const streamStart = WORLD_CONFIG.BRIDGE_START_X - 90;
  const streamEnd = WORLD_CONFIG.BRIDGE_END_X + 140;
  const screenStart = streamStart - cameraX;
  const screenEnd = streamEnd - cameraX;

  if (screenEnd < -60 || screenStart > width + 60) return;

  const waterTopY = height * 0.785;
  ctx.save();

  // Dòng nước ngọc bích trong vắt
  const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, height);
  waterGrad.addColorStop(0, '#0284C7');
  waterGrad.addColorStop(0.35, '#0EA5E9');
  waterGrad.addColorStop(0.75, '#0369A1');
  waterGrad.addColorStop(1, '#0C4A6E');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(screenStart, waterTopY, screenEnd - screenStart, height - waterTopY);

  // Sóng nước & ánh sáng phản chiếu chuyển động ngang
  for (let row = 0; row < 6; row++) {
    const wy = waterTopY + 8 + row * ((height - waterTopY) / 6.2);
    for (let k = 0; k < 10; k++) {
      const wx =
        screenStart +
        ((k * 78 + time * (38 + row * 7) + row * 31) % Math.max(120, screenEnd - screenStart - 30));
      const shimmerW = 22 + Math.sin(time * 4 + k + row) * 9;
      ctx.fillStyle = row < 2 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(186, 230, 253, 0.42)';
      ctx.beginPath();
      ctx.roundRect(wx, wy, shimmerW, 3.2, 2);
      ctx.fill();
    }
  }

  // Bọt trắng ven đá bờ suối
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(screenStart, waterTopY + 3);
  for (let x = screenStart; x <= screenEnd; x += 18) {
    ctx.lineTo(x, waterTopY + 3 + Math.sin(x * 0.08 + time * 5) * 2.2);
  }
  ctx.stroke();

  ctx.restore();
}

// Vẽ Cầu Tre dân dã chắc chắn bắc qua suối
function drawBambooBridge(ctx, width, height, cameraX) {
  const startX = WORLD_CONFIG.BRIDGE_START_X;
  const endX = WORLD_CONFIG.BRIDGE_END_X;
  const sx1 = startX - cameraX;
  const sx2 = endX - cameraX;
  if (sx2 < -80 || sx1 > width + 80) return;

  ctx.save();

  // Trụ tre cắm xuống lòng suối
  for (let wx = startX + 35; wx <= endX - 35; wx += 95) {
    const sx = wx - cameraX;
    const deckY = getTerrainGroundY(wx, height) + 6;
    ctx.fillStyle = '#4D7C0F';
    ctx.strokeStyle = '#1A2E05';
    ctx.lineWidth = 1.6;
    ctx.fillRect(sx - 6, deckY, 12, height - deckY);
    ctx.strokeRect(sx - 6, deckY, 12, height - deckY);

    // Đốt tre ngang
    ctx.strokeStyle = '#A3E635';
    ctx.lineWidth = 1.2;
    for (let ny = deckY + 22; ny < height; ny += 28) {
      ctx.beginPath();
      ctx.moveTo(sx - 5.5, ny);
      ctx.lineTo(sx + 5.5, ny);
      ctx.stroke();
    }
  }

  // Lan can tre phía sau (vẽ trước sàn)
  ctx.strokeStyle = '#65A30D';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let wx = startX; wx <= endX; wx += 20) {
    const sx = wx - cameraX;
    const gy = getTerrainGroundY(wx, height) - 32;
    if (wx === startX) ctx.moveTo(sx, gy);
    else ctx.lineTo(sx, gy);
  }
  ctx.stroke();

  // Cọc lan can dọc + dây buộc mây
  for (let wx = startX + 12; wx <= endX - 12; wx += 48) {
    const sx = wx - cameraX;
    const gy = getTerrainGroundY(wx, height);
    ctx.fillStyle = '#84CC16';
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 1.3;
    ctx.fillRect(sx - 3.2, gy - 36, 6.4, 42);
    ctx.strokeRect(sx - 3.2, gy - 36, 6.4, 42);

    // Mối dây buộc nâu vàng
    ctx.fillStyle = '#D97706';
    ctx.fillRect(sx - 4.2, gy - 34, 8.4, 4.5);
  }

  // Sàn cầu ghép từng thanh tre tròn đều nhau
  for (let wx = startX; wx <= endX; wx += 14) {
    const sx = wx - cameraX;
    const gy = getTerrainGroundY(wx, height);
    const g = ctx.createLinearGradient(sx, gy - 4, sx, gy + 24);
    g.addColorStop(0, '#BEF264');
    g.addColorStop(0.5, '#84CC16');
    g.addColorStop(1, '#4D7C0F');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(sx - 6.5, gy - 3, 13, 24, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Thanh dầm tre ngang chịu lực phía trước cầu
  ctx.strokeStyle = '#3F6212';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let wx = startX; wx <= endX; wx += 20) {
    const sx = wx - cameraX;
    const gy = getTerrainGroundY(wx, height) + 21;
    if (wx === startX) ctx.moveTo(sx, gy);
    else ctx.lineTo(sx, gy);
  }
  ctx.stroke();

  ctx.restore();
}

// Vẽ địa hình mặt đường đất tự nhiên, bờ đá rêu, dốc cỏ & đỉnh núi cắm cờ (Lớp 3 - World Space 1.0x)
function drawInteractiveTerrain(ctx, width, height, cameraX, time, flagPlanted) {
  ctx.save();
  const step = 16;

  // 1. Vẽ khối đất/vách núi bên dưới đường đi (chừa khoảng suối dưới cầu tre)
  const segments = [
    { from: Math.max(-100, cameraX - 80), to: Math.min(WORLD_CONFIG.BRIDGE_START_X + 18, cameraX + width + 80), isSummitZone: false },
    { from: Math.max(WORLD_CONFIG.BRIDGE_END_X - 18, cameraX - 80), to: Math.min(WORLD_CONFIG.WORLD_END_X + 200, cameraX + width + 80), isSummitZone: true },
  ];

  segments.forEach((seg) => {
    if (seg.to <= seg.from) return;

    // Lớp đá & vách đồi phía dưới con đường (giới hạn chiều dày tự nhiên ở vùng đỉnh núi để không che lấp thung lũng tranh nền!)
    ctx.beginPath();
    for (let wx = seg.from; wx <= seg.to; wx += step) {
      const gy = getTerrainGroundY(wx, height);
      const sx = wx - cameraX;
      if (wx === seg.from) ctx.moveTo(sx, gy - 14);
      else ctx.lineTo(sx, gy - 14);
    }
    for (let wx = seg.to; wx >= seg.from; wx -= step) {
      const gy = getTerrainGroundY(wx, height);
      // Trên vùng đỉnh núi giữ độ dày dải đồi gọn 86px thay vì che đặc tới tận mép dưới màn hình
      const cliffBottomY =
        wx > WORLD_CONFIG.UPHILL_START_X
          ? Math.min(height + 20, gy + 74 + Math.sin(wx * 0.03) * 10)
          : height + 20;
      ctx.lineTo(wx - cameraX, cliffBottomY);
    }
    ctx.closePath();

    const cliffGrad = ctx.createLinearGradient(0, height * 0.5, 0, height);
    cliffGrad.addColorStop(0, '#6B4C35');
    cliffGrad.addColorStop(0.55, '#523B2B');
    cliffGrad.addColorStop(1, '#36271C');
    ctx.fillStyle = cliffGrad;
    ctx.fill();

    // Lớp đường đất đỏ tự nhiên (hoặc thảm cỏ xanh trên đỉnh núi)
    ctx.beginPath();
    for (let wx = seg.from; wx <= seg.to; wx += step) {
      const gy = getTerrainGroundY(wx, height);
      const sx = wx - cameraX;
      if (wx === seg.from) ctx.moveTo(sx, gy - 16);
      else ctx.lineTo(sx, gy - 16);
    }
    for (let wx = seg.to; wx >= seg.from; wx -= step) {
      const gy = getTerrainGroundY(wx, height);
      ctx.lineTo(wx - cameraX, gy + 28);
    }
    ctx.closePath();

    const trailGrad = ctx.createLinearGradient(0, height * 0.5, 0, height * 0.9);
    trailGrad.addColorStop(0, '#D97736');
    trailGrad.addColorStop(0.55, '#B45309');
    trailGrad.addColorStop(1, '#7C2D12');
    ctx.fillStyle = trailGrad;
    ctx.fill();

    // Riêng đoạn đỉnh núi (từ SUMMIT_START_X trở đi): phủ thảm cỏ xanh mướt trên mặt đồi!
    if (seg.to > WORLD_CONFIG.SUMMIT_START_X - 80) {
      const grassFrom = Math.max(seg.from, WORLD_CONFIG.SUMMIT_START_X - 110);
      if (seg.to > grassFrom) {
        ctx.beginPath();
        for (let wx = grassFrom; wx <= seg.to; wx += step) {
          const gy = getTerrainGroundY(wx, height);
          const sx = wx - cameraX;
          if (wx === grassFrom) ctx.moveTo(sx, gy - 16);
          else ctx.lineTo(sx, gy - 16);
        }
        for (let wx = seg.to; wx >= grassFrom; wx -= step) {
          const gy = getTerrainGroundY(wx, height);
          ctx.lineTo(wx - cameraX, gy + 36);
        }
        ctx.closePath();
        const summitGrad = ctx.createLinearGradient(0, height * 0.48, 0, height * 0.72);
        summitGrad.addColorStop(0, '#84CC16');
        summitGrad.addColorStop(0.55, '#4D7C0F');
        summitGrad.addColorStop(1, '#365314');
        ctx.fillStyle = summitGrad;
        ctx.fill();
      }
    }

    // Viền cỏ xanh tự nhiên dọc mép trên & mép dưới con đường + sỏi nhỏ
    for (let wx = Math.floor(seg.from / 28) * 28; wx <= seg.to; wx += 28) {
      const sx = wx - cameraX;
      const gy = getTerrainGroundY(wx, height);
      const sway = Math.sin(time * 2.8 + wx * 0.04) * 2.5;

      // Cụm cỏ mép trên
      ctx.fillStyle = wx > WORLD_CONFIG.SUMMIT_START_X - 100 ? '#A3E635' : '#4D7C0F';
      ctx.beginPath();
      ctx.moveTo(sx - 6, gy - 14);
      ctx.quadraticCurveTo(sx - 2 + sway, gy - 26, sx + 2, gy - 14);
      ctx.quadraticCurveTo(sx + 6 + sway, gy - 23, sx + 9, gy - 14);
      ctx.fill();

      // Viên đá nhỏ & cỏ mép dưới đường
      ctx.fillStyle = '#3F6212';
      ctx.beginPath();
      ctx.ellipse(sx + 8, gy + 26, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (wx < WORLD_CONFIG.SUMMIT_START_X - 100 && (Math.abs(wx) % 56 === 0)) {
        // Sỏi đất tự nhiên trên đường mòn
        ctx.fillStyle = 'rgba(254, 215, 170, 0.45)';
        ctx.beginPath();
        ctx.ellipse(sx + 4, gy + 4 + ((wx * 13) % 10), 4.5, 2.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // 2. Dòng suối & Cầu tre
  drawSparklingStream(ctx, width, height, cameraX, time);
  drawBambooBridge(ctx, width, height, cameraX);

  // 3. Cờ Việt Nam cắm trên đỉnh núi (khi đoàn đã lên tới đỉnh!)
  const flagScreenX = WORLD_CONFIG.FLAG_X - cameraX;
  if (flagPlanted && flagScreenX > -120 && flagScreenX < width + 140) {
    const flagGroundY = getTerrainGroundY(WORLD_CONFIG.FLAG_X, height) + 2;
    // Bóng chân cột cờ
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(flagScreenX, flagGroundY + 2, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawWavingVietnamFlag(ctx, flagScreenX, flagGroundY, 92, 62, 40, time, 1.55);
  }

  ctx.restore();
}

// Vẽ 3 chú khỉ rừng tinh nghịch đu dây leo ném chuối (sự kiện Gặp bầy khỉ trêu đoàn!)
function drawPlayfulMonkeys(ctx, monkeys, cameraX, time) {
  if (!monkeys || !monkeys.length) return;
  monkeys.forEach((m, idx) => {
    const sx = m.x - cameraX;
    const bounce = Math.abs(Math.sin(time * 7 + idx * 1.3)) * 14;
    const sy = m.y - bounce;

    ctx.save();
    // Dây leo từ tán cây trên xuống
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + Math.sin(time * 3 + idx) * 8, 0);
    ctx.quadraticCurveTo(sx - 10, sy * 0.5, sx, sy - 14);
    ctx.stroke();

    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(time * 5 + idx) * 0.14);

    // Đuôi khỉ xoắn
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.bezierCurveTo(-20, 4, -22, -10, -14, -12);
    ctx.stroke();

    // Thân khỉ nâu ấm
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 4, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bụng kem
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.ellipse(1, 5, 5.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tai khỉ & Đầu tròn
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.arc(-10, -11, 4, 0, Math.PI * 2);
    ctx.arc(10, -11, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -11, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mặt khỉ tươi cười
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.ellipse(0, -9, 7.2, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-3, -11, 1.5, 0, Math.PI * 2);
    ctx.arc(3, -11, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -7.8, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Quả chuối vàng cầm trên tay vẫy trêu đoàn!
    ctx.save();
    ctx.translate(12, -2 + Math.sin(time * 11 + idx) * 3);
    ctx.rotate(0.4);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0.2, Math.PI - 0.2);
    ctx.quadraticCurveTo(0, 2, -6.5, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  });
}

// Vẽ chùm dây leo rủ thấp ngang đường rừng (sự kiện Bò qua dây leo rừng già!)
function drawLowHangingVines(ctx, vineZone, cameraX, viewHeight, time) {
  if (!vineZone) return;
  const sx1 = vineZone.startX - cameraX;
  const sx2 = vineZone.endX - cameraX;
  if (sx2 < -80 || sx1 > ctx.canvas.width + 80) return;

  const groundY = getTerrainGroundY((vineZone.startX + vineZone.endX) * 0.5, viewHeight);
  const archY = groundY - 46; // Treo thấp vừa tầm đầu chiến sĩ để phải cúi bò qua!

  ctx.save();
  // 2 dây leo lớn võng ngang tạo cổng chướng ngại
  [0, 14].forEach((offsetY, idx) => {
    ctx.strokeStyle = idx === 0 ? '#15803D' : '#3F6212';
    ctx.lineWidth = idx === 0 ? 7 : 4.5;
    ctx.beginPath();
    ctx.moveTo(sx1 - 30, 0);
    ctx.quadraticCurveTo((sx1 + sx2) * 0.5, archY + offsetY + Math.sin(time * 3 + idx) * 4, sx2 + 30, 0);
    ctx.stroke();
  });

  // Các sợi dây leo rủ đứng + lá rừng xanh mướt
  for (let wx = vineZone.startX; wx <= vineZone.endX; wx += 34) {
    const sx = wx - cameraX;
    const sway = Math.sin(time * 3.5 + wx * 0.05) * 6;
    const tipY = archY + 8 + ((wx * 7) % 16);

    ctx.strokeStyle = '#4D7C0F';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.quadraticCurveTo(sx + sway * 0.5, tipY * 0.5, sx + sway, tipY);
    ctx.stroke();

    // Lá dọc theo dây leo
    for (let ly = 45; ly < tipY; ly += 26) {
      const lx = sx + (sway * ly) / tipY;
      ctx.fillStyle = (ly + wx) % 2 === 0 ? '#22C55E' : '#84CC16';
      ctx.beginPath();
      ctx.ellipse(lx + 7, ly, 8, 3.8, 0.35, 0, Math.PI * 2);
      ctx.ellipse(lx - 7, ly + 8, 8, 3.8, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Vẽ hiệu ứng môi trường động (Lớp 5 - Tiền cảnh, lá rơi, bụi chân, đá lở, sóng té, khỉ rừng, dây leo, mưa rừng, pháo giấy)
export function drawEnvironmentalEffects(ctx, width, height, cameraX, time, fxState) {
  const {
    leaves = [],
    dustPuffs = [],
    boulders = [],
    splashDrops = [],
    confetti = [],
    monkeys = [],
    vineZone = null,
    rainIntensity = 0,
  } = fxState;

  ctx.save();

  // 0a. Dây leo rừng già rủ thấp (nếu sự kiện Bò qua dây leo đang diễn ra)
  drawLowHangingVines(ctx, vineZone, cameraX, height, time);

  // 0b. Bầy khỉ rừng tinh nghịch đu dây (nếu sự kiện Gặp bầy khỉ đang diễn ra)
  drawPlayfulMonkeys(ctx, monkeys, cameraX, time);

  // 1. Bụi đất dưới chân chiến sĩ
  dustPuffs.forEach((p) => {
    const sx = p.x - cameraX;
    if (sx < -30 || sx > width + 30) return;
    ctx.fillStyle = `rgba(217, 160, 102, ${p.alpha * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });

  // 2. Đá lở lăn từ trên sườn núi xuống (sự kiện Đá lở!)
  boulders.forEach((b) => {
    const sx = b.x - cameraX;
    if (sx < -60 || sx > width + 60) return;
    ctx.save();
    ctx.translate(sx, b.y);
    ctx.rotate(b.rot);
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-b.r, 2);
    ctx.lineTo(-b.r * 0.6, -b.r * 0.85);
    ctx.lineTo(b.r * 0.4, -b.r * 0.92);
    ctx.lineTo(b.r, -b.r * 0.15);
    ctx.lineTo(b.r * 0.65, b.r * 0.8);
    ctx.lineTo(-b.r * 0.45, b.r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Vệt sáng trên đá
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.25, -b.r * 0.35, b.r * 0.32, b.r * 0.18, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 3. Tia nước bắn tung tóe (sự kiện TÕM!)
  splashDrops.forEach((d) => {
    const sx = d.x - cameraX;
    ctx.fillStyle = `rgba(186, 230, 253, ${d.alpha})`;
    ctx.strokeStyle = `rgba(14, 165, 233, ${d.alpha})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 4. Lá cây bay nhẹ theo gió
  leaves.forEach((leaf) => {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rot);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 5. Mưa rừng nhiệt đới (màn phủ xanh mát nhẹ + hạt mưa xiên)
  if (rainIntensity > 0.02) {
    ctx.fillStyle = `rgba(15, 42, 68, ${rainIntensity * 0.24})`;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = `rgba(224, 242, 254, ${rainIntensity * 0.68})`;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    const dropCount = Math.floor(110 * rainIntensity);
    for (let i = 0; i < dropCount; i++) {
      const rx = ((i * 89 + time * 420) % (width + 160)) - 80;
      const ry = ((i * 67 + time * 880) % (height + 80)) - 40;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 24);
    }
    ctx.stroke();
  }

  // 6. Tán lá tiền cảnh đung đưa nhẹ ở hai góc dưới (Parallax 1.28x tạo chiều sâu điện ảnh)
  const fgShift = (cameraX * 0.28) % 340;
  for (let i = -1; i <= Math.ceil(width / 340) + 1; i++) {
    const fx = i * 340 - fgShift;
    const sway = Math.sin(time * 2.2 + i) * 7;
    ctx.fillStyle = 'rgba(20, 83, 45, 0.58)';
    ctx.beginPath();
    ctx.ellipse(fx + sway, height + 6, 62, 22, -0.22, 0, Math.PI * 2);
    ctx.ellipse(fx + 50 - sway * 0.6, height + 10, 48, 18, 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Pháo giấy rực rỡ khi về đích
  confetti.forEach((c) => {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  });

  ctx.restore();
}

// Hàm tổng hợp vẽ toàn bộ 4 lớp phong cảnh (trước khi vẽ nhân vật)
export function renderMarchScenery(ctx, width, height, cameraX, time, images, options = {}) {
  const { rainIntensity = 0, flagPlanted = false } = options;

  // Lớp 2: Tranh nền Digital Painting chuyển tiếp liền mạch
  drawSeamlessDigitalPaintingBackdrop(ctx, width, height, cameraX, images);

  // Lớp 1: Núi xa mờ sương tăng cảm giác parallax nhiều tầng
  drawDistantMountainsLayer(ctx, width, height, cameraX);

  // Lớp 0: Mây trôi + chim bay xa + tia nắng xuyên tán rừng
  drawDriftingClouds(ctx, width, height, cameraX, time, rainIntensity);
  drawDistantBirds(ctx, width, height, cameraX, time, rainIntensity);
  drawSunbeams(ctx, width, height, cameraX, time, rainIntensity);

  // Lớp 3: Mặt đường đất tự nhiên, suối nước sóng lấp lánh, cầu tre, vách núi & cờ Việt Nam
  drawInteractiveTerrain(ctx, width, height, cameraX, time, flagPlanted);
}
