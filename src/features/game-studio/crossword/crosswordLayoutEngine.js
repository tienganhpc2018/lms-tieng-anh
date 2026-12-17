// Bộ máy tính toán bố cục Ô chữ kiến thức (Crossword Layout Engine)
// Hỗ trợ 2 chế độ:
//   1. 'keyword': Tự động căn từng hàng đáp án thẳng hàng vào cột Từ khóa dọc
//   2. 'grid'   : Lưới 2D nâng cao (thêm/xóa hàng cột, bật/tắt ô, tự động đánh số ngang & dọc)

export function sanitizeCrosswordAnswer(raw = '') {
  return String(raw)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

// Tìm vị trí chữ cái khớp từ khóa trong đáp án (bỏ dấu nhẹ để so sánh tiếng Việt/Anh chính xác)
function stripDiacriticsChar(ch = '') {
  return ch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/Đ/g, 'D')
    .toUpperCase();
}

export function findMatchingKeyIndices(answer = '', targetChar = '') {
  const cleanAns = sanitizeCrosswordAnswer(answer);
  const cleanTarget = stripDiacriticsChar(targetChar);
  if (!cleanAns || !cleanTarget) return [];
  const indices = [];
  for (let i = 0; i < cleanAns.length; i++) {
    if (stripDiacriticsChar(cleanAns[i]) === cleanTarget) {
      indices.push(i);
    }
  }
  return indices;
}

// Tự động tính toán tọa độ cột cho từng hàng để cột Từ khóa thẳng tắp 100%
export function computeKeywordCrosswordLayout(config = {}) {
  const keyword = sanitizeCrosswordAnswer(config.keyword || '');
  const rows = Array.isArray(config.rows) ? config.rows : [];

  const computedRows = rows.map((row, idx) => {
    const cleanAnswer = sanitizeCrosswordAnswer(row.answer || '');
    const targetChar = keyword[idx] || '';
    const matches = findMatchingKeyIndices(cleanAnswer, targetChar);

    let keyIdx = typeof row.keyCharIndex === 'number' ? row.keyCharIndex : 0;
    if (cleanAnswer.length === 0) {
      keyIdx = 0;
    } else if (matches.length > 0 && !matches.includes(keyIdx)) {
      keyIdx = matches[0];
    } else if (keyIdx >= cleanAnswer.length) {
      keyIdx = Math.max(0, cleanAnswer.length - 1);
    }

    const isAligned =
      !targetChar ||
      (cleanAnswer[keyIdx] &&
        stripDiacriticsChar(cleanAnswer[keyIdx]) === stripDiacriticsChar(targetChar));

    return {
      ...row,
      rowIndex: idx,
      cleanAnswer,
      targetChar,
      keyCharIndex: keyIdx,
      matches,
      isAligned,
    };
  });

  // Cột căn trục dọc chính là độ dài phần bên trái lớn nhất
  const alignCol = computedRows.reduce(
    (maxLeft, r) => Math.max(maxLeft, r.keyCharIndex || 0),
    0
  );

  // Tổng số cột của bảng ô chữ
  const totalCols = Math.max(
    6,
    computedRows.reduce((maxRight, r) => {
      const startCol = alignCol - (r.keyCharIndex || 0);
      return Math.max(maxRight, startCol + Math.max(1, r.cleanAnswer.length));
    }, alignCol + 1)
  );

  const alignedRows = computedRows.map((r) => ({
    ...r,
    startCol: alignCol - (r.keyCharIndex || 0),
  }));

  return {
    keyword,
    alignCol,
    totalCols,
    rows: alignedRows,
  };
}

// Tạo lưới 2D nâng cao mặc định (chế độ Grid)
export function createEmptyAdvancedGrid(numRows = 8, numCols = 10) {
  return Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => '')
  );
}

// Quét tự động các từ Hàng Ngang (Across) & Hàng Dọc (Down) từ lưới 2D nâng cao
export function extractAdvancedGridClues(grid = []) {
  const numRows = grid.length;
  const numCols = numRows > 0 ? grid[0].length : 0;
  const entries = [];
  let clueNumber = 1;

  const isFilled = (r, c) =>
    r >= 0 && r < numRows && c >= 0 && c < numCols && String(grid[r][c] || '').trim() !== '';

  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < numCols; c++) {
      if (!isFilled(r, c)) continue;

      const startsAcross = !isFilled(r, c - 1) && isFilled(r, c + 1);
      const startsDown = !isFilled(r - 1, c) && isFilled(r + 1, c);

      if (startsAcross || startsDown) {
        if (startsAcross) {
          let word = '';
          let cc = c;
          while (isFilled(r, cc)) {
            word += sanitizeCrosswordAnswer(grid[r][cc]);
            cc++;
          }
          entries.push({
            id: `across-${r}-${c}`,
            number: clueNumber,
            direction: 'across',
            row: r,
            col: c,
            answer: word,
          });
        }
        if (startsDown) {
          let word = '';
          let rr = r;
          while (isFilled(rr, c)) {
            word += sanitizeCrosswordAnswer(grid[rr][c]);
            rr++;
          }
          entries.push({
            id: `down-${r}-${c}`,
            number: clueNumber,
            direction: 'down',
            row: r,
            col: c,
            answer: word,
          });
        }
        clueNumber++;
      }
    }
  }

  return entries;
}
