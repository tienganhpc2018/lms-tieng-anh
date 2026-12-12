// Bộ vẽ nhân vật Chibi Bộ Đội bằng hoạt hình xương 2D (Skeletal Animation - chu kỳ 12 pha mượt mà)
// KHÔNG dùng emoji, hình khối sơ sài hay ảnh tĩnh trượt ngang.
// Gồm đầy đủ: bóng tiếp xúc dưới chân, khớp đùi-cẳng chân-dép cao su, khớp vai-khuỷu tay,
// thân người nhún & nghiêng theo độ dốc địa hình, ba lô con cóc + bi đông nảy theo quán tính,
// mũ cối sao vàng 5 cánh, tóc nam / bím tóc nữ, biểu cảm sinh động (mắt chớp, cười, giật mình, mệt, khóc, ăn mừng),
// và cờ Việt Nam bay theo sóng gió cho Anh Chỉ Huy.

const SKIN_LIGHT = '#FFE0BD';
const SKIN_SHADE = '#F2C094';
const UNIFORM_MAIN = '#5E7F3B';
const UNIFORM_LIGHT = '#759B4A';
const UNIFORM_DARK = '#425B28';
const PANTS_MAIN = '#4B692E';
const HELMET_MAIN = '#557533';
const HELMET_RIM = '#3F5924';
const PACK_MAIN = '#6B7E3E';
const PACK_STRAPS = '#4A3925';
const OUTLINE = '#232B19';

// Vẽ ngôi sao vàng 5 cánh sắc nét
export function drawFivePointStar(ctx, cx, cy, outerR, innerR, fill = '#FACC15', stroke = '#92400E') {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

// Vẽ lá cờ Việt Nam bay phần phật theo sóng gió (Cloth Sine Wave)
export function drawWavingVietnamFlag(ctx, poleX, poleBottomY, poleHeight, flagW, flagH, time, windBoost = 1) {
  ctx.save();

  // Cán cờ bằng tre/gỗ có đầu tròn vàng
  ctx.strokeStyle = '#6E4720';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(poleX, poleBottomY);
  ctx.lineTo(poleX, poleBottomY - poleHeight);
  ctx.stroke();

  // Đầu tròn vàng trên đỉnh cán
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(poleX, poleBottomY - poleHeight - 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lá cờ đỏ uốn lượn 12 phân đoạn mượt mà
  const topY = poleBottomY - poleHeight + 2;
  const segments = 12;
  const stepX = flagW / segments;
  const waveAmp = 3.2 * windBoost;

  ctx.beginPath();
  ctx.moveTo(poleX, topY);
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const dy = Math.sin(time * 7.5 - t * 4.2) * waveAmp * t;
    ctx.lineTo(poleX + i * stepX, topY + dy);
  }
  for (let i = segments; i >= 0; i--) {
    const t = i / segments;
    const dy = Math.sin(time * 7.5 - t * 4.2 + 0.35) * waveAmp * t;
    ctx.lineTo(poleX + i * stepX, topY + flagH + dy);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(poleX, topY, poleX + flagW, topY + flagH);
  grad.addColorStop(0, '#DC2626');
  grad.addColorStop(0.45, '#EF4444');
  grad.addColorStop(0.75, '#B91C1C');
  grad.addColorStop(1, '#DC2626');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#7F1D1D';
  ctx.stroke();

  // Sao vàng giữa cờ nhấp nhô theo đúng sóng vải
  const starT = 0.5;
  const starWaveY = Math.sin(time * 7.5 - starT * 4.2) * waveAmp * starT;
  drawFivePointStar(
    ctx,
    poleX + flagW * 0.48,
    topY + flagH * 0.5 + starWaveY,
    flagH * 0.29,
    flagH * 0.115,
    '#FDE047',
    null
  );

  ctx.restore();
}

// Vẽ một chân có khớp đùi -> đầu gối -> cẳng chân -> dép cao su
function drawArticulatedLeg(ctx, hipX, hipY, thighAngle, kneeBend, isBack = false) {
  const thighLen = 9.5;
  const shinLen = 9.5;

  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(thighAngle);

  // Đùi (ống quần bộ đội)
  ctx.fillStyle = isBack ? UNIFORM_DARK : PANTS_MAIN;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-3.6, -1, 7.2, thighLen + 2, 3.2);
  ctx.fill();
  ctx.stroke();

  // Khớp đầu gối -> cẳng chân
  ctx.translate(0, thighLen);
  ctx.rotate(kneeBend);

  // Ống quần dưới + cổ chân
  ctx.fillStyle = isBack ? UNIFORM_DARK : PANTS_MAIN;
  ctx.beginPath();
  ctx.roundRect(-3.1, -1, 6.2, shinLen - 2, 2.5);
  ctx.fill();
  ctx.stroke();

  // Bàn chân + dép cao su (dép râu bộ đội)
  ctx.fillStyle = isBack ? SKIN_SHADE : SKIN_LIGHT;
  ctx.beginPath();
  ctx.roundRect(-2.6, shinLen - 3.5, 6.2, 4.2, 2);
  ctx.fill();
  ctx.stroke();

  // Đế dép & quai dép đen
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(-3.4, shinLen - 0.5, 8.6, 2.8, 1.4);
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-1.5, shinLen - 2.6);
  ctx.lineTo(2.4, shinLen - 0.5);
  ctx.stroke();

  ctx.restore();
}

// Vẽ một tay có khớp vai -> khuỷu tay -> bàn tay
function drawArticulatedArm(ctx, shoulderX, shoulderY, upperAngle, elbowAngle, isBack = false) {
  const upperLen = 8.5;
  const foreLen = 7.5;

  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(upperAngle);

  // Tay áo trên
  ctx.fillStyle = isBack ? UNIFORM_DARK : UNIFORM_MAIN;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(-3.0, -1.5, 6.0, upperLen + 2, 3);
  ctx.fill();
  ctx.stroke();

  // Khuỷu tay -> cẳng tay
  ctx.translate(0, upperLen);
  ctx.rotate(elbowAngle);

  ctx.fillStyle = isBack ? UNIFORM_DARK : UNIFORM_LIGHT;
  ctx.beginPath();
  ctx.roundRect(-2.5, -1, 5.0, foreLen, 2.4);
  ctx.fill();
  ctx.stroke();

  // Bàn tay tròn chibi
  ctx.fillStyle = isBack ? SKIN_SHADE : SKIN_LIGHT;
  ctx.beginPath();
  ctx.arc(0.5, foreLen + 1.2, 3.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Vẽ 1 chiến sĩ Chibi hoàn chỉnh tại tọa độ chân (footX, footY)
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} soldier - trạng thái nhân vật
 * @param {number} footX - tọa độ X trên màn hình
 * @param {number} footY - tọa độ mặt đất Y tại chân nhân vật
 * @param {number} time - thời gian toàn cục (giây)
 * @param {object} opts - { scale, slopeAngle, isCommander, isHoldingMap, isSelectedGlow }
 */
export function drawChibiSoldier(ctx, soldier, footX, footY, time, opts = {}) {
  const {
    scale = 1,
    slopeAngle = 0,
    isCommander = false,
    isHoldingMap = false,
    isSelectedGlow = false,
  } = opts;

  const state = soldier.animState || 'march'; // 'idle' | 'salute' | 'march' | 'jump' | 'tired' | 'slip' | 'cry' | 'celebrate' | 'crawl' | 'drink'
  const facing = soldier.facing ?? 1; // 1 = phải, -1 = trái
  const phase = soldier.stridePhase || 0;
  const jumpOffset = soldier.jumpY || 0; // âm là nhảy lên cao

  // Tính chu kỳ 12 pha xương mượt mà
  const isMoving = state === 'march' || state === 'tired' || state === 'cry' || state === 'crawl';
  const speedAmp = state === 'tired' ? 0.58 : state === 'crawl' ? 0.65 : state === 'cry' ? 1.15 : isMoving ? 1.0 : 0;

  // Nhún cơ thể theo từng bước (bobbing lên xuống)
  let bodyBob = 0;
  let squashX = 1;
  let squashY = 1;

  if (state === 'crawl') {
    // Khom thấp người bò qua dây leo rừng già
    bodyBob = 8.5 + Math.abs(Math.sin(phase)) * 2.2;
    squashX = 1.08;
    squashY = 0.86;
  } else if (isMoving) {
    const rawBob = Math.abs(Math.sin(phase));
    bodyBob = -rawBob * (state === 'tired' ? 2.6 : 4.6);
    squashX = 1 + (0.5 - rawBob) * 0.05;
    squashY = 1 - (0.5 - rawBob) * 0.05;
  } else if (state === 'celebrate') {
    const bounce = Math.abs(Math.sin(time * 7.2 + (soldier.seed || 0)));
    bodyBob = -bounce * 7.5;
    squashX = 1 + (0.4 - bounce) * 0.06;
    squashY = 1 - (0.4 - bounce) * 0.06;
  } else if (state === 'drink') {
    // Nhịp ngửa đầu uống nước ực ực vui nhộn
    bodyBob = Math.sin(time * 8 + (soldier.seed || 0)) * 1.4;
  } else if (state === 'idle' || state === 'salute') {
    // Nhịp thở nhẹ tự nhiên
    bodyBob = Math.sin(time * 2.8 + (soldier.seed || 0)) * 0.9;
  }

  // Độ nghiêng thân người (khi leo dốc hơi nghiêng về trước, khi bò cúi rạp, khi uống nước hơi ngả nhẹ)
  let torsoLean = 0;
  if (state === 'crawl') {
    torsoLean = 0.62;
  } else if (state === 'drink') {
    torsoLean = -0.14 + Math.sin(time * 8) * 0.04;
  } else if (isMoving) {
    const uphillLean = slopeAngle < -0.04 ? Math.min(0.28, Math.abs(slopeAngle) * 0.95) : 0;
    torsoLean = 0.07 + uphillLean + (state === 'tired' ? 0.14 : 0) + (state === 'cry' ? 0.12 : 0);
  } else if (state === 'slip') {
    torsoLean = -0.35;
  }

  // Quán tính ba lô trễ pha 0.55 rad so với thân người
  const backpackInertiaY = isMoving ? Math.sin(phase * 2 - 0.6) * 2.2 : 0;
  const backpackInertiaRot = isMoving ? Math.sin(phase - 0.55) * 0.08 : 0;

  // Góc chân & tay đối xứng tự nhiên
  let leftThigh = 0;
  let leftKnee = 0;
  let rightThigh = 0;
  let rightKnee = 0;
  let backArmUpper = 0.1;
  let backArmElbow = -0.3;
  let frontArmUpper = -0.1;
  let frontArmElbow = -0.3;

  if (isMoving) {
    const swing = Math.sin(phase) * 0.68 * speedAmp;
    const oppSwing = Math.sin(phase + Math.PI) * 0.68 * speedAmp;

    // Chân trái & phải đối xứng + gập gối tự nhiên khi nhấc chân
    leftThigh = swing;
    leftKnee = Math.max(0, -Math.cos(phase)) * 0.62 * speedAmp;
    rightThigh = oppSwing;
    rightKnee = Math.max(0, -Math.cos(phase + Math.PI)) * 0.62 * speedAmp;

    // Tay vung ngược pha với chân
    backArmUpper = -swing * 0.95;
    backArmElbow = -0.45 - Math.max(0, swing) * 0.35;
    frontArmUpper = -oppSwing * 0.95;
    frontArmElbow = -0.45 - Math.max(0, oppSwing) * 0.35;

    if (state === 'cry') {
      frontArmUpper = -1.65 + Math.sin(time * 16) * 0.25;
      frontArmElbow = -0.8;
    }
  } else if (state === 'jump') {
    leftThigh = -0.52;
    leftKnee = 0.88;
    rightThigh = 0.45;
    rightKnee = 0.72;
    backArmUpper = -2.2;
    backArmElbow = -0.3;
    frontArmUpper = -2.0;
    frontArmElbow = -0.4;
  } else if (state === 'salute') {
    frontArmUpper = -2.15;
    frontArmElbow = -1.45;
    backArmUpper = 0.1;
    backArmElbow = -0.12;
  } else if (state === 'celebrate') {
    const wave = Math.sin(time * 12 + (soldier.seed || 0)) * 0.32;
    backArmUpper = -2.55 + wave;
    backArmElbow = -0.25;
    frontArmUpper = -2.45 - wave;
    frontArmElbow = -0.3;
    leftThigh = Math.sin(time * 7.2) * 0.16;
    rightThigh = -Math.sin(time * 7.2) * 0.16;
  } else if (state === 'drink') {
    frontArmUpper = -1.75;
    frontArmElbow = -1.15;
    backArmUpper = 0.25;
    backArmElbow = -0.3;
  } else if (state === 'slip') {
    leftThigh = -0.7;
    rightThigh = 0.6;
    backArmUpper = -2.4;
    frontArmUpper = -1.4;
  }

  // Nếu là Chỉ huy đang cầm cờ hoặc cầm bản đồ
  if (isCommander && state !== 'celebrate' && state !== 'slip') {
    if (isHoldingMap) {
      frontArmUpper = -1.05;
      frontArmElbow = -0.65;
    } else {
      frontArmUpper = -0.95 + Math.sin(phase) * 0.12;
      frontArmElbow = -0.7;
    }
  }

  ctx.save();
  ctx.translate(footX, footY);

  // 1. BÓNG TIẾP XÚC DƯỚI CHÂN (thu nhỏ & mờ đi khi nhảy cao)
  const heightFactor = Math.max(0.45, 1 + jumpOffset / 65);
  ctx.save();
  ctx.fillStyle = isSelectedGlow
    ? 'rgba(250, 204, 21, 0.42)'
    : 'rgba(18, 28, 12, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 15 * scale * heightFactor, 4.8 * scale * heightFactor, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Áp dụng vị trí nhảy, scale và hướng mặt
  ctx.translate(0, jumpOffset);
  ctx.scale(facing * scale * squashX, scale * squashY);

  // Tọa độ hông so với mặt đất
  const hipY = -18.5 + bodyBob;

  // 2. CHÂN SAU & TAY SAU (vẽ trước để có chiều sâu 2.5D)
  drawArticulatedLeg(ctx, -3.2, hipY, rightThigh, rightKnee, true);
  drawArticulatedArm(ctx, 2.5, hipY - 12.5, backArmUpper, backArmElbow, true);

  // 3. BA LÔ CON CÓC (chuyển động trễ pha theo quán tính)
  ctx.save();
  ctx.translate(-8.8, hipY - 12 + backpackInertiaY);
  ctx.rotate(torsoLean * 0.7 + backpackInertiaRot);
  // Quai đeo & thân ba lô
  ctx.fillStyle = PACK_MAIN;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-8.5, -4, 11.5, 15.5, 4);
  ctx.fill();
  ctx.stroke();

  // Nắp ba lô + túi cóc nhỏ
  ctx.fillStyle = '#7D9249';
  ctx.beginPath();
  ctx.roundRect(-8.8, -4.5, 11.8, 5.2, 2.5);
  ctx.fill();
  ctx.stroke();

  // Dây thắt ba lô
  ctx.strokeStyle = PACK_STRAPS;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4.5, -4.2);
  ctx.lineTo(-4.5, 11.2);
  ctx.stroke();

  // Cuộn chăn/võng xanh phía trên ba lô
  ctx.fillStyle = '#4E6B31';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-8.2, -8.2, 10.5, 4.4, 2.2);
  ctx.fill();
  ctx.stroke();

  // Bi đông nước tròn bên hông ba lô
  ctx.fillStyle = '#3F6212';
  ctx.beginPath();
  ctx.arc(-5.5, 11.8, 3.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4. THÂN ÁO BỘ ĐỘI
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);

  // Áo quân phục xanh oliu
  ctx.fillStyle = UNIFORM_MAIN;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-8.5, -16.5, 17.0, 17.8, 5);
  ctx.fill();
  ctx.stroke();

  // Thắt lưng nâu + khóa đồng vàng
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(-8.4, -3.8, 16.8, 3.2);
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 0.8;
  ctx.fillRect(0.5, -4.0, 4.2, 3.6);
  ctx.strokeRect(0.5, -4.0, 4.2, 3.6);

  // Cổ áo + tiết đỏ sao vàng trên cổ áo
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-5.2, -16.0, 3.8, 2.4);
  ctx.fillRect(1.8, -16.0, 3.8, 2.4);

  // Hai túi ngực nhỏ + băng tay chỉ huy (nếu là Chỉ huy)
  ctx.fillStyle = UNIFORM_LIGHT;
  ctx.strokeStyle = UNIFORM_DARK;
  ctx.lineWidth = 0.9;
  ctx.fillRect(1.2, -11.5, 4.8, 4.2);
  ctx.strokeRect(1.2, -11.5, 4.8, 4.2);

  if (isCommander) {
    // Khăn quàng / dây đeo chéo chỉ huy nổi bật
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -15.5);
    ctx.lineTo(6.5, -3.5);
    ctx.stroke();
  }

  // 5. ĐẦU CHIBI + BIỂU CẢM + MŨ CỐI SAO VÀNG
  ctx.save();
  const headTilt =
    state === 'tired'
      ? 0.16
      : state === 'celebrate'
      ? Math.sin(time * 9 + (soldier.seed || 0)) * 0.08
      : Math.sin(phase) * 0.035;
  ctx.translate(0.5, -18.5);
  ctx.rotate(headTilt);

  // Tóc bím phía sau (nếu là học sinh nữ)
  if (soldier.gender === 'female' && !isCommander) {
    const pigtailSwing = Math.sin(phase - 0.4) * 0.25;
    ctx.save();
    ctx.translate(-11.5, -5.5);
    ctx.rotate(pigtailSwing);
    ctx.fillStyle = '#1C1917';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-2.5, 3.5, 3.4, 5.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Nơ đỏ cột tóc
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-0.5, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Khuôn mặt chibi tròn bầu bĩnh
  ctx.fillStyle = SKIN_LIGHT;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0.5, -9.5, 12.2, 11.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tai nhỏ
  ctx.fillStyle = SKIN_SHADE;
  ctx.beginPath();
  ctx.arc(-11.2, -8.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Má hồng đáng yêu
  ctx.fillStyle = 'rgba(244, 114, 182, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-4.5, -5.5, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(8.2, -5.5, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tóc mái trước trán
  ctx.fillStyle = '#1F1B18';
  ctx.beginPath();
  ctx.moveTo(-10.5, -13.8);
  ctx.quadraticCurveTo(-5, -11.0, -2, -14.2);
  ctx.quadraticCurveTo(2.5, -10.5, 6.2, -13.8);
  ctx.quadraticCurveTo(10, -11.5, 11.5, -14.5);
  ctx.lineTo(10, -18);
  ctx.lineTo(-10.5, -18);
  ctx.closePath();
  ctx.fill();

  // Mắt & Biểu cảm theo trạng thái
  const isBlinking =
    state !== 'cry' &&
    state !== 'celebrate' &&
    Math.sin(time * 1.9 + (soldier.seed || 0) * 5.7) > 0.965;

  ctx.strokeStyle = '#1C1917';
  ctx.fillStyle = '#1C1917';
  ctx.lineWidth = 1.5;

  if (state === 'celebrate') {
    // Mắt cười cong ^ ^
    ctx.beginPath();
    ctx.arc(-1.8, -8.8, 2.6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6.6, -8.8, 2.6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Miệng cười toe toét
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(2.8, -4.4, 3.2, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else if (state === 'cry') {
    // Mắt nhắm khóc + nước mắt bắn ra
    ctx.beginPath();
    ctx.moveTo(-4, -9.5);
    ctx.lineTo(0, -8.2);
    ctx.lineTo(-4, -7.0);
    ctx.moveTo(8.5, -9.5);
    ctx.lineTo(5, -8.2);
    ctx.lineTo(8.5, -7.0);
    ctx.stroke();

    // Giọt nước mắt xanh trong
    ctx.fillStyle = '#38BDF8';
    const tearOff = (time * 24) % 8;
    ctx.beginPath();
    ctx.ellipse(-3.5, -5.5 + tearOff * 0.4, 1.8, 2.6, 0.3, 0, Math.PI * 2);
    ctx.ellipse(8.2, -5.5 + ((tearOff + 4) % 8) * 0.4, 1.8, 2.6, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Miệng há to gọi
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.ellipse(2.8, -3.5, 3.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (state === 'jump' || state === 'slip') {
    // Mắt tròn to giật mình
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-1.6, -9.0, 2.6, 0, Math.PI * 2);
    ctx.arc(6.6, -9.0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-1.1, -9.0, 1.2, 0, Math.PI * 2);
    ctx.arc(7.1, -9.0, 1.2, 0, Math.PI * 2);
    ctx.fill();
    // Miệng chữ O
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(2.8, -3.8, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Mắt to long lanh có điểm sáng (hoặc chớp mắt)
    if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(-4, -9.0);
      ctx.lineTo(0.4, -9.0);
      ctx.moveTo(4.4, -9.0);
      ctx.lineTo(8.8, -9.0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.ellipse(-1.5, -9.0, 1.8, 2.3, 0, 0, Math.PI * 2);
      ctx.ellipse(6.5, -9.0, 1.8, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ánh sáng trắng trong mắt
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-0.9, -9.9, 0.75, 0, Math.PI * 2);
      ctx.arc(7.1, -9.9, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state === 'tired') {
      // Lông mày nhíu mệt + giọt mồ hôi + miệng thở dốc
      ctx.beginPath();
      ctx.moveTo(-4, -12.6);
      ctx.lineTo(0.5, -11.5);
      ctx.moveTo(8.6, -12.6);
      ctx.lineTo(4.5, -11.5);
      ctx.stroke();

      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(-8.5, -11);
      ctx.quadraticCurveTo(-10.5, -7.5, -8.5, -6.5);
      ctx.quadraticCurveTo(-6.5, -7.5, -8.5, -11);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(2.8, -3.8, 2.4, 1.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Nụ cười tươi tắn
      ctx.beginPath();
      ctx.arc(2.8, -5.0, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  // MŨ CỐI BỘ ĐỘI + SAO VÀNG NỔI BẬT
  ctx.fillStyle = HELMET_MAIN;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  // Chỏm mũ cối
  ctx.beginPath();
  ctx.arc(0.2, -14.8, 12.6, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ánh sáng highlight trên chỏm mũ
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-3.5, -21.2, 5.2, 2.3, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Vành mũ cối rộng
  ctx.fillStyle = HELMET_RIM;
  ctx.beginPath();
  ctx.ellipse(0.6, -14.5, 16.2, 3.6, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Huy hiệu sao vàng trước trán mũ
  drawFivePointStar(ctx, 2.8, -19.5, 4.1, 1.7, '#FDE047', '#92400E');

  ctx.restore(); // hết phần đầu
  ctx.restore(); // hết phần thân

  // 6. CHÂN TRƯỚC & TAY TRƯỚC
  drawArticulatedLeg(ctx, 3.4, hipY, leftThigh, leftKnee, false);
  drawArticulatedArm(ctx, -2.2, hipY - 12.2, frontArmUpper, frontArmElbow, false);

  // Bi đông nước khi đang nghỉ uống nước bên suối
  if (state === 'drink') {
    ctx.save();
    ctx.translate(10.5, hipY - 22 + Math.sin(time * 8) * 1.5);
    ctx.rotate(-0.65);
    ctx.fillStyle = '#3F6212';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.4, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-1.8, -7.2, 3.6, 2.2);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(5, -5 - ((time * 18) % 6), 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. PHỤ KIỆN CHỈ HUY: CỜ VIỆT NAM HOẶC BẢN ĐỒ
  if (isCommander) {
    if (isHoldingMap) {
      // Cầm bản đồ giấy da bò ngược hài hước
      ctx.save();
      ctx.translate(14, hipY - 11);
      ctx.rotate(-0.12 + Math.sin(time * 5) * 0.05);
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-2, -10, 17, 14, 2);
      ctx.fill();
      ctx.stroke();
      // Đường nét bản đồ đỏ chấm chấm
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(1, -2);
      ctx.quadraticCurveTo(6, -8, 12, -4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (!soldier.flagPlanted) {
      drawWavingVietnamFlag(ctx, 11.5, hipY - 6, 42, 26, 17, time, isMoving ? 1.25 : 0.75);
    }
  }

  ctx.restore();
}

/**
 * Vẽ thẻ tên chiến sĩ sắc nét, tự động chống chồng lấn cho 40 học sinh
 */
export function drawSoldierNameplates(ctx, nameplateItems = []) {
  if (!nameplateItems.length) return;

  const isDense = nameplateItems.length > 25;
  ctx.save();
  ctx.font = isDense
    ? '800 10.5px "Segoe UI", system-ui, sans-serif'
    : '800 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Chuẩn bị hộp khung từng thẻ tên
  const boxes = nameplateItems.map((item) => {
    const textW = ctx.measureText(item.label).width;
    const w = Math.max(isDense ? 32 : 36, textW + (isDense ? 11 : 14));
    const h = isDense ? 17 : 19;
    return {
      ...item,
      w,
      h,
      x: item.anchorX,
      y: item.anchorY,
    };
  });

  // Sắp xếp từ dưới lên trên và đẩy lên nhẹ (6 lượt tối ưu) để 40 học sinh không bị đè chữ
  boxes.sort((a, b) => b.y - a.y || a.x - b.x);
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapX = (a.w + b.w) * 0.5 + 3 - Math.abs(a.x - b.x);
        const overlapY = (a.h + b.h) * 0.5 + 2.5 - Math.abs(a.y - b.y);
        if (overlapX > 0 && overlapY > 0) {
          if (b.y <= a.y) {
            b.y -= overlapY + 1;
          } else {
            a.y -= overlapY + 1;
          }
        }
      }
    }
  }

  // Giới hạn không tràn khỏi mép trên màn hình
  boxes.forEach((box) => {
    box.y = Math.max(46, box.y);
  });

  // Vẽ thẻ nổi bật sau cùng để luôn nằm trên cùng
  boxes.sort((a, b) => (a.isHighlight ? 1 : 0) - (b.isHighlight ? 1 : 0));

  boxes.forEach((box) => {
    const rx = box.x - box.w / 2;
    const ry = box.y - box.h / 2;

    // Đường chỉ mảnh nối xuống đầu nếu thẻ bị đẩy cao lên
    if (box.anchorY - box.y > 14) {
      ctx.strokeStyle = box.isHighlight ? 'rgba(250, 204, 21, 0.75)' : 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x, ry + box.h);
      ctx.lineTo(box.anchorX, box.anchorY + 4);
      ctx.stroke();
    }

    // Bóng đổ nhẹ
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.roundRect(rx + 1, ry + 2, box.w, box.h, 6);
    ctx.fill();

    // Nền thẻ tên: vàng rực cho chiến sĩ đang được chú ý, đỏ tươi cho đồng đội
    ctx.fillStyle = box.isHighlight ? '#FDE047' : '#DC2626';
    ctx.strokeStyle = box.isHighlight ? '#713F12' : '#FFFFFF';
    ctx.lineWidth = box.isHighlight ? 1.8 : 1.35;
    ctx.beginPath();
    ctx.roundRect(rx, ry, box.w, box.h, 6);
    ctx.fill();
    ctx.stroke();

    // Chữ tên học sinh
    ctx.fillStyle = box.isHighlight ? '#1E293B' : '#FFFFFF';
    ctx.fillText(box.label, box.x, box.y + 0.5);
  });

  ctx.restore();
}

/**
 * Vẽ bong bóng lời thoại hoạt hình sạch đẹp trên đầu nhân vật
 */
export function drawSpeechBubble(ctx, x, y, text, opts = {}) {
  if (!text) return;
  const { bgColor = '#FEF08A', borderColor = '#1E293B', textColor = '#0F172A' } = opts;

  ctx.save();
  ctx.font = '800 13.5px "Segoe UI", system-ui, sans-serif';
  const paddingX = 14;
  const textW = ctx.measureText(text).width;
  const w = textW + paddingX * 2;
  const h = 32;

  // Giữ bong bóng trong khung hình
  const clampedX = Math.max(w / 2 + 16, Math.min(ctx.canvas.width - w / 2 - 16, x));
  const rx = clampedX - w / 2;
  const ry = Math.max(54, y - h - 10);

  // Bóng đổ
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.roundRect(rx + 2, ry + 3, w, h, 14);
  ctx.fill();

  // Thân bong bóng
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 14);
  ctx.fill();
  ctx.stroke();

  // Đuôi tam giác nhỏ chỉ xuống nhân vật
  const tailX = Math.max(rx + 14, Math.min(rx + w - 14, x));
  ctx.beginPath();
  ctx.moveTo(tailX - 6, ry + h - 1);
  ctx.lineTo(tailX, ry + h + 8);
  ctx.lineTo(tailX + 6, ry + h - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Che đường viền đáy đuôi
  ctx.fillStyle = bgColor;
  ctx.fillRect(tailX - 5, ry + h - 2.5, 10, 3);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, clampedX, ry + h / 2 + 0.5);

  ctx.restore();
}
