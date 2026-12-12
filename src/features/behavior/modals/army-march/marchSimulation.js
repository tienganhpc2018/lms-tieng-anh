// Động cơ mô phỏng trò chơi Bộ Đội Hành Quân (State Machine + Easing Camera + 40-Student Formation)
// Đảm bảo:
// - Thuật toán lựa chọn học sinh công bằng (ưu tiên học sinh chưa gọi, tôn trọng danh sách nghỉ)
// - Sắp xếp 40 học sinh theo 3-4 làn chiều sâu đẹp mắt, không chen lấn vỡ bố cục
// - Camera bám mượt theo đoàn quân, tự động zoom nhẹ ở sự kiện quan trọng & đỉnh núi
// - Đầy đủ kịch bản sự kiện sinh động bám sát video tham khảo Trần_Hữu_Thắng.mp4

import {
  WORLD_CONFIG,
  buildUniqueShortNames,
  getTerrainGroundY,
} from './armyMarchConfig.js';
import { marchAudio } from './marchAudioEngine.js';

export class ArmyMarchSimulation {
  constructor(students, callbacks = {}) {
    this.callbacks = callbacks;
    this.rawStudents = buildUniqueShortNames(students);

    // Chọn ngẫu nhiên 1 chiến sĩ sẽ về đích sau cùng (nhận nhiệm vụ lên bảng)
    // Ưu tiên nhóm chưa được gọi (called_at == null) giống logic Sổ Nề Nếp
    const uncalled = this.rawStudents.filter((s) => !s.called_at);
    const pool = uncalled.length > 0 ? uncalled : this.rawStudents;
    const chosenIndex = Math.floor(Math.random() * pool.length);
    this.chosenStudent = pool[chosenIndex] || this.rawStudents[0];

    // Chọn ngẫu nhiên nhánh sự kiện vui nhộn giữa đường (té nước TÕM hoặc cầm ngược bản đồ)
    this.bridgeEventVariant = Math.random() < 0.6 ? 'landslide' : 'slippery';
    this.canyonEventVariant = Math.random() < 0.5 ? 'splash' : 'wrong_map';

    this.time = 0;
    this.phase = 'INTRO'; // INTRO -> MARCH -> SUMMIT_COUNT -> CUTSCENE_BINOCULARS -> CUTSCENE_SEARCH -> CUTSCENE_SANDAL -> CUTSCENE_CRY -> FINALE_RUN -> FINISHED
    this.phaseTimer = 0;

    // Camera mượt với easing + zoom động
    this.cameraX = 0;
    this.targetCameraX = 0;
    this.cameraZoom = 1.0;
    this.targetCameraZoom = 1.0;
    this.cameraFocusYRatio = 0.62;
    this.shakeAmount = 0;

    // Trạng thái hội thoại, phụ đề, sự kiện
    this.commanderSpeech = '';
    this.squadSpeech = '';
    this.bannerText = '';
    this.bannerTimer = 0;
    this.subtitle = `Lớp có ${this.rawStudents.length} chiến sĩ. Ai về đỉnh núi sau cùng thì nhận nhiệm vụ lên bảng!`;
    this.showTitleCard = true;
    this.flagPlanted = false;
    this.rainIntensity = 0;
    this.isHoldingMap = false;

    // Mốc kích hoạt các sự kiện 1 lần duy nhất
    this.triggered = {
      introLine2: false,
      introReply: false,
      introGo: false,
      bridgeEvent: false,
      canyonEvent: false,
      canyonStep2: false,
      canyonStep3: false,
      rainEvent: false,
      summitCallout: false,
      lagNotice: false,
      summitReached: false,
      countStep1: false,
      countStep2: false,
      countMissing: false,
      finaleClap: false,
    };

    // Hiệu ứng hạt môi trường
    this.leaves = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * 1100,
      y: Math.random() * 480,
      vx: -28 - Math.random() * 24,
      vy: 14 + Math.random() * 18,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 3.5,
      size: 4.5 + (i % 3) * 1.8,
      color: i % 3 === 0 ? '#84CC16' : i % 3 === 1 ? '#65A30D' : '#FACC15',
    }));
    this.dustPuffs = [];
    this.boulders = [];
    this.splashDrops = [];
    this.confetti = [];

    // Khởi tạo Anh Chỉ Huy dẫn đoàn (đứng cách nhóm đầu hợp lý kể cả khi có 40 học sinh)
    const isLargeClass = this.rawStudents.length > 24;
    this.commander = {
      id: 'commander',
      name: 'Chỉ huy',
      shortName: 'Chỉ huy',
      x: WORLD_CONFIG.START_X + (isLargeClass ? 395 : 270),
      laneOffsetY: 3,
      speed: 0,
      stridePhase: 0,
      animState: 'idle',
      facing: -1, // Quay lại dặn dò đội hình ở màn Intro
      jumpY: 0,
      jumpVy: 0,
      flagPlanted: false,
      seed: 0.5,
    };

    // Khởi tạo đội hình toàn bộ học sinh (tự co giãn đẹp cho từ 5 đến 45 học sinh!)
    const total = this.rawStudents.length;
    const lanes = total > 24 ? 4 : total > 12 ? 3 : 2;
    const cols = Math.ceil(total / lanes);
    const horizontalSpan = Math.min(540, Math.max(210, cols * 54));

    this.soldiers = this.rawStudents.map((st, idx) => {
      const laneIdx = idx % lanes;
      const colIdx = Math.floor(idx / lanes);
      const laneNorm = lanes > 1 ? laneIdx / (lanes - 1) : 0.5;
      const xSpacing = cols > 1 ? horizontalSpan / (cols - 1) : 0;

      // Xếp xen kẽ từng hàng để không che mặt nhau
      const staggerX = (laneIdx % 2) * 18 + (Math.random() - 0.5) * 8;
      const startX = WORLD_CONFIG.START_X - (isLargeClass ? 185 : 95) + colIdx * xSpacing + staggerX;

      return {
        ...st,
        isChosen: st.id === this.chosenStudent?.id,
        x: startX,
        laneIdx,
        laneOffsetY: -13 + laneNorm * 26, // Chiều sâu trên đường đất
        depthScale: (isLargeClass ? 0.84 : 0.9) + laneNorm * 0.13, // Bạn đứng gần hơn hơi lớn hơn
        baseSpeed: 138 + (Math.random() - 0.5) * 14,
        speed: 0,
        stridePhase: Math.random() * Math.PI * 2,
        animState: 'idle',
        facing: 1,
        jumpY: 0,
        jumpVy: 0,
        seed: (idx + 1) * 0.73,
        reachedSummit: false,
        summitTargetX:
          WORLD_CONFIG.SUMMIT_START_X +
          105 +
          (colIdx / Math.max(1, cols - 1)) * Math.min(435, cols * 44) +
          (laneIdx % 2) * 15,
      };
    });

    // Tách riêng vị trí tập kết trên đỉnh núi cho bạn về sau cùng (bên trái đoàn để mọi người vỗ tay đón!)
    this.soldiers.forEach((s) => {
      if (s.isChosen) {
        s.summitTargetX = WORLD_CONFIG.SUMMIT_START_X + 36;
        s.laneOffsetY = 9;
      }
    });
    this.finaleArrivedAt = null;

    this.lastLeaderboardPush = 0;
    this._emitSubtitle(this.subtitle);
    this._notifyState();
  }

  _emitEventToast(text) {
    this.callbacks.onEventToast?.(text);
  }

  _emitSubtitle(text) {
    this.subtitle = text;
    this.callbacks.onSubtitleChange?.(text);
  }

  _notifyState() {
    this.callbacks.onPhaseChange?.(this.phase, {
      chosenStudent: this.chosenStudent,
      totalCount: this.soldiers.length,
    });
  }

  // Bắt đầu phát nhạc & âm thanh ngay khi trò chơi chạy
  start() {
    marchAudio.setMood('march');
    marchAudio.startBgmLoop();
    marchAudio.playDialoguePop();
    this.commanderSpeech = 'Toàn đội chú ý! Mục tiêu: đỉnh núi phía trước!';
  }

  // Đẩy thứ hạng thời gian thực sang Bảng Hành Quân bên trái
  getSortedRanking() {
    return [...this.soldiers]
      .sort((a, b) => b.x - a.x)
      .map((s, idx) => ({
        id: s.id,
        name: s.name,
        shortName: s.shortName,
        rank: idx + 1,
        isChosen: s.isChosen,
        progress: Math.max(0, Math.min(100, Math.round((s.x / WORLD_CONFIG.SUMMIT_START_X) * 100))),
      }));
  }

  // Cập nhật từng frame vật lý & kịch bản (dt tính bằng giây, giới hạn <= 0.05s)
  update(rawDt, viewWidth, viewHeight) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.time += dt;
    this.phaseTimer += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = '';
    }
    if (this.shakeAmount > 0) {
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 18);
    }

    // Cập nhật từng pha kịch bản
    switch (this.phase) {
      case 'INTRO':
        this._updateIntro(dt);
        break;
      case 'MARCH':
        this._updateMarch(dt, viewHeight);
        break;
      case 'SUMMIT_COUNT':
        this._updateSummitCount(dt);
        break;
      case 'CUTSCENE_BINOCULARS':
        if (this.phaseTimer >= 1.95) {
          this._enterPhase('CUTSCENE_SEARCH');
        }
        break;
      case 'CUTSCENE_SEARCH':
        if (this.phaseTimer >= 3.2) {
          marchAudio.playSandalSnap();
          this._enterPhase('CUTSCENE_SANDAL');
        }
        break;
      case 'CUTSCENE_SANDAL':
        if (this.phaseTimer >= 2.2) {
          marchAudio.playDialoguePop();
          this._enterPhase('CUTSCENE_CRY');
        }
        break;
      case 'CUTSCENE_CRY':
        if (this.phaseTimer >= 2.6) {
          this._enterFinaleRun();
        }
        break;
      case 'FINALE_RUN':
        this._updateFinaleRun(dt, viewWidth, viewHeight);
        break;
      case 'FINISHED':
        this._updateConfetti(dt, viewWidth, viewHeight);
        break;
      default:
        break;
    }

    // Cập nhật hệ thống hạt môi trường
    this._updateParticles(dt, viewWidth, viewHeight);

    // Cập nhật Camera mượt (critically damped lerp + easing)
    this._updateCamera(dt, viewWidth);

    // Đồng bộ Bảng Hành Quân bên trái mỗi 0.22s (tối ưu React re-render cho 40 HS!)
    if (this.time - this.lastLeaderboardPush >= 0.22) {
      this.lastLeaderboardPush = this.time;
      this.callbacks.onRankingUpdate?.(this.getSortedRanking());
    }
  }

  _enterPhase(nextPhase) {
    this.phase = nextPhase;
    this.phaseTimer = 0;
    this._notifyState();
  }

  _updateIntro() {
    this.targetCameraX = Math.max(0, WORLD_CONFIG.START_X - 180);
    this.targetCameraZoom = 1.02;

    if (this.phaseTimer > 0.95 && !this.triggered.introLine2) {
      this.triggered.introLine2 = true;
      this.showTitleCard = false;
      this.commanderSpeech = 'Ai về sau cùng... nhận nhiệm vụ lên bảng!';
      marchAudio.playDialoguePop();
    }
    if (this.phaseTimer > 1.95 && !this.triggered.introReply) {
      this.triggered.introReply = true;
      this.squadSpeech = 'Rõ!';
      this.soldiers.forEach((s) => {
        s.animState = 'salute';
      });
      marchAudio.playDialoguePop();
    }
    if (this.phaseTimer > 2.65 && !this.triggered.introGo) {
      this.triggered.introGo = true;
      this.squadSpeech = '';
      this.commanderSpeech = 'Hành quân!';
      this.commander.facing = 1;
      marchAudio.playWhistleStart();
    }
    if (this.phaseTimer > 3.2) {
      this.commanderSpeech = '';
      this.soldiers.forEach((s) => {
        s.animState = 'march';
      });
      this.commander.animState = 'march';
      this._enterPhase('MARCH');
    }
  }

  _updateMarch(dt, viewHeight) {
    // Kiểm soát cường độ mưa ở vùng Ruộng Bậc Thang
    const leadX = this.commander.x;
    const inRainZone =
      leadX >= WORLD_CONFIG.RAIN_START_X && leadX <= WORLD_CONFIG.RAIN_END_X;
    const targetRain = inRainZone ? 0.92 : 0;
    this.rainIntensity += (targetRain - this.rainIntensity) * Math.min(1, dt * 2.2);

    // Kích hoạt sự kiện 1: Đá lở / Dốc trơn trên cầu tre
    if (leadX >= WORLD_CONFIG.BRIDGE_START_X + 210 && !this.triggered.bridgeEvent) {
      this.triggered.bridgeEvent = true;
      if (this.bridgeEventVariant === 'landslide') {
        this.bannerText = 'Đá lở! Cẩn thận!';
        this.bannerTimer = 2.4;
        this.shakeAmount = 5.5;
        this._emitEventToast('Đá lở cả đoàn nhảy tránh!');
        marchAudio.playLandslideAndJump();
        this._spawnBoulders(viewHeight);
        // Cả đoàn nhảy tránh đồng loạt vui nhộn
        this.soldiers.forEach((s) => {
          s.jumpVy = -260 - Math.random() * 80;
          s.animState = 'jump';
        });
      } else {
        this.bannerText = 'Dốc trơn! Bám chắc nào!';
        this.bannerTimer = 2.4;
        this._emitEventToast('Dốc trơn vài chiến sĩ trượt nhẹ!');
        marchAudio.playLandslideAndJump();
        this.soldiers.forEach((s, idx) => {
          if (idx % 3 === 0) {
            s.jumpVy = -190;
            s.animState = 'slip';
          }
        });
      }
    }

    // Kích hoạt sự kiện 2: Hẻm núi (TÕM té nước HOẶC Cầm ngược bản đồ)
    if (leadX >= WORLD_CONFIG.CANYON_EVENT_X && !this.triggered.canyonEvent) {
      this.triggered.canyonEvent = true;
      this.canyonEventStart = this.time;

      if (this.canyonEventVariant === 'splash') {
        this.bannerText = 'TÕM!';
        this.bannerTimer = 1.6;
        this.commander.animState = 'slip';
        this.commander.jumpVy = -180;
        this._spawnWaterSplash(this.commander.x, getTerrainGroundY(this.commander.x, viewHeight));
        marchAudio.playWaterSplash();
        this._emitEventToast('Chỉ huy trượt vũng nước kêu TÕM!');
      } else {
        this.isHoldingMap = true;
        this.commanderSpeech = 'Theo bản đồ... rẽ trái!';
        marchAudio.playDialoguePop();
        this.soldiers.forEach((s) => {
          s.facing = -1;
        });
        this.commander.facing = -1;
      }
    }

    // Xử lý bước tiếp theo của Sự kiện 2 (tạm dừng hài hước ~2.2s rồi đi tiếp)
    let canyonPause = false;
    if (this.triggered.canyonEvent && !this.triggered.canyonStep3) {
      const elapsed = this.time - this.canyonEventStart;
      canyonPause = elapsed < 2.55;

      if (this.canyonEventVariant === 'splash') {
        if (elapsed > 0.75 && !this.triggered.canyonStep2) {
          this.triggered.canyonStep2 = true;
          this.commander.animState = 'idle';
          this.commanderSpeech = 'Hi hi! Ướt hết rồi!';
          marchAudio.playPlayfulGiggle();
        }
        if (elapsed > 1.8 && !this.triggered.canyonStep3) {
          this.triggered.canyonStep3 = true;
          this.commanderSpeech = 'Không sao... đi tiếp nào!';
          marchAudio.playDialoguePop();
          setTimeout(() => {
            if (this.phase === 'MARCH') this.commanderSpeech = '';
          }, 1200);
        }
      } else {
        if (elapsed > 1.0 && !this.triggered.canyonStep2) {
          this.triggered.canyonStep2 = true;
          this.commanderSpeech = 'Ơ... cầm ngược bản đồ!';
          this.squadSpeech = 'Hi hi hi!';
          this._emitEventToast('Anh Chỉ huy cầm ngược bản đồ, cả đoàn quay đầu!');
          marchAudio.playPlayfulGiggle();
        }
        if (elapsed > 2.1 && !this.triggered.canyonStep3) {
          this.triggered.canyonStep3 = true;
          this.isHoldingMap = false;
          this.squadSpeech = '';
          this.commanderSpeech = 'Rẽ phải! Hành quân!';
          this.commander.facing = 1;
          this.soldiers.forEach((s) => {
            s.facing = 1;
          });
          marchAudio.playDialoguePop();
          setTimeout(() => {
            if (this.phase === 'MARCH') this.commanderSpeech = '';
          }, 1100);
        }
      }
    }

    // Kích hoạt sự kiện 3: Mưa rừng trên Ruộng Bậc Thang
    if (leadX >= WORLD_CONFIG.RAIN_START_X && !this.triggered.rainEvent) {
      this.triggered.rainEvent = true;
      this.bannerText = 'Mưa rừng! Đi tiếp nào!';
      this.bannerTimer = 2.6;
      this._emitEventToast('Mưa rừng, đường trơn, cả đoàn đi chậm lại.');
      marchAudio.setMood('rain');
      marchAudio.startRainAmbience();
    }

    // Nhìn thấy đỉnh núi
    if (leadX >= WORLD_CONFIG.RAIN_END_X - 240 && !this.triggered.summitCallout) {
      this.triggered.summitCallout = true;
      this.commanderSpeech = 'Đỉnh núi kia rồi! Cố lên nào!';
      marchAudio.playDialoguePop();
      marchAudio.stopRainAmbience();
      marchAudio.setMood('march');
      setTimeout(() => {
        if (this.phase === 'MARCH') this.commanderSpeech = '';
      }, 1800);
    }

    // Thông báo có 1 chiến sĩ đang tụt lại phía sau khi leo dốc!
    if (leadX >= WORLD_CONFIG.UPHILL_START_X + 120 && !this.triggered.lagNotice) {
      this.triggered.lagNotice = true;
      this._emitSubtitle('Có một chiến sĩ đang tụt lại phía sau...');
    }

    // Zoom nhẹ vào đoàn khi xảy ra sự kiện nổi bật
    const isEventActive = this.bannerTimer > 0 || canyonPause;
    this.targetCameraZoom = isEventActive ? 1.08 : leadX > WORLD_CONFIG.UPHILL_START_X ? 1.05 : 1.0;

    // Di chuyển Anh Chỉ Huy
    const rainSlow = inRainZone ? 0.72 : 1.0;
    const uphillSlow = leadX > WORLD_CONFIG.UPHILL_START_X ? 0.84 : 1.0;
    const commanderGoalX = WORLD_CONFIG.FLAG_X - 42;

    if (!canyonPause && this.commander.x < commanderGoalX) {
      const cSpeed = 258 * rainSlow * uphillSlow;
      this.commander.x = Math.min(commanderGoalX, this.commander.x + cSpeed * dt);
      this.commander.stridePhase += dt * (cSpeed / 25);
      if (this.commander.jumpY === 0) this.commander.animState = 'march';
    } else if (this.commander.x >= commanderGoalX) {
      this.commander.animState = 'idle';
      this.commander.facing = -1;
      if (!this.flagPlanted) {
        this.flagPlanted = true;
        this.commander.flagPlanted = true;
        this.commanderSpeech = 'Tới đỉnh rồi! Cắm cờ!';
        marchAudio.playDialoguePop();
      }
    } else if (canyonPause && this.commander.jumpY === 0) {
      this.commander.animState = 'idle';
    }

    // Vật lý nhảy của Chỉ Huy
    if (this.commander.jumpY < 0 || this.commander.jumpVy !== 0) {
      this.commander.jumpY += this.commander.jumpVy * dt;
      this.commander.jumpVy += 720 * dt;
      if (this.commander.jumpY >= 0) {
        this.commander.jumpY = 0;
        this.commander.jumpVy = 0;
      }
    }

    // Di chuyển toàn bộ chiến sĩ
    let nonChosenArrived = 0;
    const nonChosenTotal = Math.max(1, this.soldiers.length - 1);

    this.soldiers.forEach((s) => {
      // Nhảy tránh đá
      if (s.jumpY < 0 || s.jumpVy !== 0) {
        s.jumpY += s.jumpVy * dt;
        s.jumpVy += 760 * dt;
        if (s.jumpY >= 0) {
          s.jumpY = 0;
          s.jumpVy = 0;
          s.animState = canyonPause ? 'idle' : 'march';
        }
      }

      if (canyonPause) {
        if (s.jumpY === 0) s.animState = 'idle';
        return;
      }

      // Chiến sĩ được chọn (về đích sau cùng): bắt đầu mệt và tụt lại dần từ vùng Ruộng bậc thang / Leo dốc!
      if (s.isChosen) {
        const startLagX = WORLD_CONFIG.TERRACE_START_X + 260;
        let chosenSpeed;
        if (s.x < startLagX) {
          const desiredX = this.commander.x - 220;
          chosenSpeed = Math.max(145, Math.min(268, (desiredX - s.x) * 1.45 + 235 * rainSlow));
          if (s.jumpY === 0) s.animState = 'march';
        } else {
          chosenSpeed = Math.max(42, 92 * rainSlow * (s.x > WORLD_CONFIG.UPHILL_START_X ? 0.55 : 0.85));
          if (s.jumpY === 0) s.animState = 'tired';
        }
        s.x = Math.min(WORLD_CONFIG.UPHILL_START_X + 220, s.x + chosenSpeed * dt);
        s.stridePhase += dt * (chosenSpeed / 26);
        this._maybeSpawnDust(s, viewHeight);
        return;
      }

      // Các chiến sĩ khác: chạy bám sát đoàn và lên đỉnh tập kết
      if (s.x < s.summitTargetX) {
        const waveBoost = Math.sin(this.time * 2.1 + s.seed * 4) * 32;
        const catchupPull = (this.commander.x - 260 - s.x) * 0.55;
        const speed = Math.max(
          165,
          Math.min(310, (248 + waveBoost + catchupPull) * rainSlow * uphillSlow)
        );
        s.x = Math.min(s.summitTargetX, s.x + speed * dt);
        s.stridePhase += dt * (speed / 26);
        if (s.jumpY === 0) s.animState = 'march';
        this._maybeSpawnDust(s, viewHeight);
      } else {
        s.reachedSummit = true;
        s.animState = 'celebrate';
        s.facing = 1;
        nonChosenArrived += 1;
      }
    });

    // Khi cả đoàn (trừ 1 đồng chí bị tụt lại) đã tập kết đủ trên đỉnh núi -> chuyển sang Điểm quân!
    if (
      this.flagPlanted &&
      nonChosenArrived >= nonChosenTotal &&
      !this.triggered.summitReached
    ) {
      this.triggered.summitReached = true;
      this.soldiers.forEach((s) => {
        if (!s.isChosen) s.animState = 'idle';
      });
      this._enterPhase('SUMMIT_COUNT');
    }
  }

  _updateSummitCount() {
    this.targetCameraZoom = 1.07;

    if (this.phaseTimer > 0.3 && !this.triggered.countStep1) {
      this.triggered.countStep1 = true;
      this.commanderSpeech = 'Điểm quân! Một, hai, ba...';
      marchAudio.playDialoguePop();
    }
    if (this.phaseTimer > 1.55 && !this.triggered.countStep2) {
      this.triggered.countStep2 = true;
      const present = Math.max(1, this.soldiers.length - 1);
      this.commanderSpeech = `...${Math.max(1, present - 1)}, ${present}...`;
      marchAudio.playDialoguePop();
    }
    if (this.phaseTimer > 2.75 && !this.triggered.countMissing) {
      this.triggered.countMissing = true;
      this.commanderSpeech = 'Thiếu một đồng chí!';
      marchAudio.setMood('suspense');
      marchAudio.playBinocularSting();
    }
    if (this.phaseTimer > 3.75) {
      this.commanderSpeech = '';
      this._enterPhase('CUTSCENE_BINOCULARS');
    }
  }

  _enterFinaleRun() {
    // Đặt chiến sĩ về sau cùng ngay mép trái đỉnh núi để chạy ùa vào vòng tay vỗ tay của cả lớp!
    const chosen = this.soldiers.find((s) => s.isChosen);
    if (chosen) {
      chosen.x = WORLD_CONFIG.SUMMIT_START_X - 240;
      chosen.animState = 'cry';
      chosen.facing = 1;
    }
    this.soldiers.forEach((s) => {
      if (!s.isChosen) {
        s.animState = 'celebrate';
        s.facing = -1; // Quay sang đón bạn về đích
      }
    });
    this.commander.animState = 'celebrate';
    this.commander.facing = -1;

    this._emitSubtitle('Cả đoàn vỗ tay đón chiến sĩ về đích!');
    this._emitEventToast(`Chiến sĩ ${this.chosenStudent?.name} nhận nhiệm vụ lên bảng!`);
    marchAudio.setMood('victory');
    marchAudio.playApplauseAndVictory();
    this._enterPhase('FINALE_RUN');
  }

  _updateFinaleRun(dt, viewWidth, viewHeight) {
    this.targetCameraZoom = 1.06;
    const chosen = this.soldiers.find((s) => s.isChosen);

    if (chosen && chosen.x < chosen.summitTargetX) {
      const dashSpeed = 168;
      chosen.x = Math.min(chosen.summitTargetX, chosen.x + dashSpeed * dt);
      chosen.stridePhase += dt * 9.5;
      this._maybeSpawnDust(chosen, viewHeight);
    } else if (chosen) {
      chosen.animState = 'celebrate';
      chosen.facing = 1;
      if (!this.triggered.finaleClap) {
        this.triggered.finaleClap = true;
        this.finaleArrivedAt = this.phaseTimer;
        this._spawnConfetti(viewWidth);
      }
    }

    this._updateConfetti(dt, viewWidth, viewHeight);

    if (
      this.triggered.finaleClap &&
      this.finaleArrivedAt !== null &&
      this.phaseTimer - this.finaleArrivedAt > 1.75
    ) {
      this._enterPhase('FINISHED');
      this.callbacks.onFinished?.(this.chosenStudent);
    }
  }

  _spawnBoulders(viewHeight) {
    for (let i = 0; i < 6; i++) {
      this.boulders.push({
        x: WORLD_CONFIG.BRIDGE_START_X + 70 + i * 78,
        y: -30 - i * 45,
        vx: -40 - Math.random() * 45,
        vy: 140 + Math.random() * 80,
        r: 13 + (i % 3) * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: -4.5,
        bounces: 0,
        groundRef: viewHeight * 0.77,
      });
    }
  }

  _spawnWaterSplash(worldX, groundY) {
    for (let i = 0; i < 24; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 95 + Math.random() * 145;
      this.splashDrops.push({
        x: worldX + (Math.random() - 0.5) * 20,
        y: groundY - 4,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 3 + Math.random() * 4.2,
        alpha: 1,
      });
    }
  }

  _maybeSpawnDust(soldier, viewHeight) {
    if (Math.random() > 0.16) return;
    if (this.dustPuffs.length > 75) return;
    const gy = getTerrainGroundY(soldier.x, viewHeight) + soldier.laneOffsetY;
    this.dustPuffs.push({
      x: soldier.x - soldier.facing * 8,
      y: gy - 1,
      vx: -soldier.facing * (14 + Math.random() * 16),
      vy: -8 - Math.random() * 14,
      size: 3.5 + Math.random() * 4.5,
      alpha: 0.85,
    });
  }

  _spawnConfetti(viewWidth) {
    const palette = ['#EF4444', '#FACC15', '#22C55E', '#38BDF8', '#F97316', '#FFFFFF'];
    for (let i = 0; i < 95; i++) {
      this.confetti.push({
        x: Math.random() * viewWidth,
        y: -20 - Math.random() * 240,
        vx: (Math.random() - 0.5) * 90,
        vy: 75 + Math.random() * 115,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        color: palette[i % palette.length],
      });
    }
  }

  _updateConfetti(dt, viewWidth, viewHeight) {
    this.confetti.forEach((c) => {
      c.x += c.vx * dt + Math.sin(this.time * 4 + c.rot) * 18 * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
      if (c.y > viewHeight + 25) {
        c.y = -15;
        c.x = Math.random() * viewWidth;
      }
    });
  }

  _updateParticles(dt, viewWidth, viewHeight) {
    // Lá cây trôi nhẹ theo gió
    this.leaves.forEach((leaf) => {
      leaf.x += (leaf.vx - (this.phase === 'MARCH' ? 28 : 0)) * dt;
      leaf.y += (leaf.vy + Math.sin(this.time * 2.5 + leaf.rot) * 12) * dt;
      leaf.rot += leaf.vrot * dt;
      if (leaf.x < -20 || leaf.y > viewHeight + 20) {
        leaf.x = viewWidth + Math.random() * 160;
        leaf.y = Math.random() * viewHeight * 0.55;
      }
    });

    // Bụi đất
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const p = this.dustPuffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size += dt * 7;
      p.alpha -= dt * 1.45;
      if (p.alpha <= 0) this.dustPuffs.splice(i, 1);
    }

    // Đá lở
    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 640 * dt;
      b.rot += b.vrot * dt;
      const gY = getTerrainGroundY(b.x, viewHeight);
      if (b.y + b.r > gY && b.bounces < 2) {
        b.y = gY - b.r;
        b.vy = -b.vy * 0.48;
        b.bounces += 1;
      }
      if (b.y > viewHeight + 80) this.boulders.splice(i, 1);
    }

    // Tia nước bắn
    for (let i = this.splashDrops.length - 1; i >= 0; i--) {
      const d = this.splashDrops[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 520 * dt;
      d.alpha -= dt * 1.35;
      if (d.alpha <= 0) this.splashDrops.splice(i, 1);
    }
  }

  _updateCamera(dt, viewWidth) {
    if (this.phase === 'SUMMIT_COUNT' || this.phase === 'FINALE_RUN' || this.phase === 'FINISHED') {
      // Căn khung hình đẹp ngay đỉnh núi có cờ Việt Nam ở bên phải và cả đoàn đứng trang trọng
      this.targetCameraX = Math.max(0, WORLD_CONFIG.FLAG_X - viewWidth * 0.86);
    } else if (this.phase === 'MARCH') {
      // Theo dõi mượt nhóm chính và giữ Chỉ huy khoảng 76% màn hình để luôn thấy rõ đường phía trước
      this.targetCameraX = Math.max(
        0,
        Math.min(WORLD_CONFIG.WORLD_END_X - viewWidth, this.commander.x - viewWidth * 0.74)
      );
    }

    const followEase = 1 - Math.exp(-dt * 4.2);
    this.cameraX += (this.targetCameraX - this.cameraX) * followEase;

    const zoomEase = 1 - Math.exp(-dt * 2.8);
    this.cameraZoom += (this.targetCameraZoom - this.cameraZoom) * zoomEase;
  }

  // Cho phép tua nhanh đến kết quả (nếu thầy cần gấp trong tiết học)
  skipToCutscenes() {
    this.rainIntensity = 0;
    marchAudio.stopRainAmbience();
    this.flagPlanted = true;
    this.commander.flagPlanted = true;
    this.commander.x = WORLD_CONFIG.FLAG_X - 42;
    this.commander.facing = -1;
    this.soldiers.forEach((s) => {
      if (!s.isChosen) {
        s.x = s.summitTargetX;
        s.reachedSummit = true;
        s.animState = 'idle';
      }
    });
    this.cameraX = Math.max(0, WORLD_CONFIG.FLAG_X - 900);
    marchAudio.setMood('suspense');
    marchAudio.playBinocularSting();
    this._enterPhase('CUTSCENE_BINOCULARS');
  }
}
