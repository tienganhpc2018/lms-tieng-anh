// Bộ máy sinh ma trận chữ cái Khóa Bí Mật (Secret Code / Word Search Engine)
// Hỗ trợ giấu từ theo các hướng tùy chọn (Ngang, Dọc, Chéo, Đảo ngược),
// tính toán đường kéo thẳng 8 hướng khi kéo chuột / vuốt cảm ứng.

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function sanitizeSecretWord(raw = '') {
  return String(raw)
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

// Bộ sinh số ngẫu nhiên theo seed để ma trận ổn định nhưng giáo viên có thể bấm "Xáo ma trận"
function createSeededRng(seed = 1) {
  let s = Math.abs(Math.floor(seed)) || 12345;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getAllowedDirectionVectors(directions = {}) {
  const { horizontal = true, vertical = true, diagonal = true, reverse = false } = directions;
  const vecs = [];
  if (horizontal) {
    vecs.push([0, 1]);
    if (reverse) vecs.push([0, -1]);
  }
  if (vertical) {
    vecs.push([1, 0]);
    if (reverse) vecs.push([-1, 0]);
  }
  if (diagonal) {
    vecs.push([1, 1]);
    vecs.push([-1, 1]);
    if (reverse) {
      vecs.push([-1, -1]);
      vecs.push([1, -1]);
    }
  }
  if (vecs.length === 0) vecs.push([0, 1]);
  return vecs;
}

/**
 * Sinh ma trận chữ cái kích thước size × size và đặt toàn bộ từ khóa cần tìm
 * @returns {{ size: number, grid: string[][], placements: Array<{id, word, clue, hint, cells: Array<{r,c}>}>, unplaced: string[] }}
 */
export function generateSecretCodeMatrix(words = [], options = {}) {
  const { gridSize = 10, directions = {}, seed = 42 } = options;
  const rng = createSeededRng(seed);

  const cleanedWords = words
    .map((w) => ({
      ...w,
      cleanWord: sanitizeSecretWord(w.word || ''),
    }))
    .filter((w) => w.cleanWord.length >= 2)
    .sort((a, b) => b.cleanWord.length - a.cleanWord.length);

  const longest = cleanedWords.reduce((m, w) => Math.max(m, w.cleanWord.length), 6);
  const size = Math.max(gridSize, Math.min(15, longest + 1));

  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => ''));
  const vecs = getAllowedDirectionVectors(directions);
  const placements = [];
  const unplaced = [];

  for (const item of cleanedWords) {
    const word = item.cleanWord;
    let placed = false;

    // Thử tối đa 160 vị trí ngẫu nhiên (ưu tiên giao chữ trùng hợp lệ)
    for (let attempt = 0; attempt < 160; attempt++) {
      const [dr, dc] = vecs[Math.floor(rng() * vecs.length)];
      const startR = Math.floor(rng() * size);
      const startC = Math.floor(rng() * size);
      const endR = startR + dr * (word.length - 1);
      const endC = startC + dc * (word.length - 1);

      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

      let canPlace = true;
      const cells = [];
      for (let i = 0; i < word.length; i++) {
        const r = startR + dr * i;
        const c = startC + dc * i;
        const existing = grid[r][c];
        if (existing !== '' && existing !== word[i]) {
          canPlace = false;
          break;
        }
        cells.push({ r, c });
      }

      if (canPlace) {
        cells.forEach(({ r, c }, i) => {
          grid[r][c] = word[i];
        });
        placements.push({
          id: item.id,
          word,
          clue: item.clue || '',
          hint: item.hint || '',
          cells,
        });
        placed = true;
        break;
      }
    }

    if (!placed) unplaced.push(word);
  }

  // Lấp đầy các ô trống bằng chữ cái ngẫu nhiên
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) {
        grid[r][c] = ALPHABET[Math.floor(rng() * ALPHABET.length)];
      }
    }
  }

  return { size, grid, placements, unplaced };
}

// Tính danh sách các ô nằm trên đường thẳng 8 hướng từ ô start -> end khi kéo chuột / vuốt
export function getStraightLineCells(start, end) {
  if (!start || !end) return [];
  const dr = end.r - start.r;
  const dc = end.c - start.c;

  if (dr === 0 && dc === 0) return [start];

  const absR = Math.abs(dr);
  const absC = Math.abs(dc);

  // Chỉ chấp nhận đường thẳng ngang, dọc hoặc chéo 45 độ
  let stepR = 0;
  let stepC = 0;
  let steps = 0;

  if (absR === 0) {
    stepC = dc > 0 ? 1 : -1;
    steps = absC;
  } else if (absC === 0) {
    stepR = dr > 0 ? 1 : -1;
    steps = absR;
  } else if (absR === absC) {
    stepR = dr > 0 ? 1 : -1;
    stepC = dc > 0 ? 1 : -1;
    steps = absR;
  } else {
    // Khóa góc gần nhất (snapping) giúp học sinh vuốt trên điện thoại/màn hình cảm ứng cực dễ!
    if (absR > absC * 2) {
      stepR = dr > 0 ? 1 : -1;
      steps = absR;
    } else if (absC > absR * 2) {
      stepC = dc > 0 ? 1 : -1;
      steps = absC;
    } else {
      stepR = dr > 0 ? 1 : -1;
      stepC = dc > 0 ? 1 : -1;
      steps = Math.min(absR, absC);
    }
  }

  const cells = [];
  for (let i = 0; i <= steps; i++) {
    cells.push({ r: start.r + stepR * i, c: start.c + stepC * i });
  }
  return cells;
}
