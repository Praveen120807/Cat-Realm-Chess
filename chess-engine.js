/**
 * Pure Chess Rules Engine
 * Supports legal move generation, check/checkmate/stalemate, castling, en passant, and pawn promotion.
 */
window.ChessEngine = (() => {
  const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const INITIAL_BOARD = [
    ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
    ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
    ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"]
  ];

  function cloneBoard(board) {
    return board.map((row) => [...row]);
  }

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function toAlg(r, c) {
    return `${FILES[c]}${8 - r}`;
  }

  function createInitialState() {
    return {
      board: cloneBoard(INITIAL_BOARD),
      turn: "w",
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      enPassant: null, // { row, col }
      halfMoveClock: 0,
      fullMove: 1
    };
  }

  function cloneState(s) {
    return {
      board: cloneBoard(s.board),
      turn: s.turn,
      castling: { ...s.castling },
      enPassant: s.enPassant ? { ...s.enPassant } : null,
      halfMoveClock: s.halfMoveClock,
      fullMove: s.fullMove
    };
  }

  function findKing(board, color) {
    const target = `${color}K`;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === target) return { row: r, col: c };
      }
    }
    return null;
  }

  function isSquareAttacked(board, targetR, targetC, attackerColor) {
    const dir = attackerColor === "w" ? -1 : 1;

    // Pawn attacks
    for (const dc of [-1, 1]) {
      const pr = targetR - dir;
      const pc = targetC + dc;
      if (inBounds(pr, pc) && board[pr][pc] === `${attackerColor}P`) return true;
    }

    // Knight attacks
    const knightDeltas = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    for (const [dr, dc] of knightDeltas) {
      const nr = targetR + dr;
      const nc = targetC + dc;
      if (inBounds(nr, nc) && board[nr][nc] === `${attackerColor}N`) return true;
    }

    // King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = targetR + dr;
        const kc = targetC + dc;
        if (inBounds(kr, kc) && board[kr][kc] === `${attackerColor}K`) return true;
      }
    }

    // Orthogonal (Rook / Queen)
    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of orthoDirs) {
      let r = targetR + dr;
      let c = targetC + dc;
      while (inBounds(r, c)) {
        const p = board[r][c];
        if (p) {
          if (p[0] === attackerColor && (p[1] === "R" || p[1] === "Q")) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    // Diagonal (Bishop / Queen)
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let r = targetR + dr;
      let c = targetC + dc;
      while (inBounds(r, c)) {
        const p = board[r][c];
        if (p) {
          if (p[0] === attackerColor && (p[1] === "B" || p[1] === "Q")) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    return false;
  }

  function isInCheck(board, color) {
    const king = findKing(board, color);
    if (!king) return false;
    return isSquareAttacked(board, king.row, king.col, color === "w" ? "b" : "w");
  }

  function getPseudoMoves(state, row, col) {
    const piece = state.board[row][col];
    if (!piece) return [];
    const color = piece[0];
    const type = piece[1];
    const enemy = color === "w" ? "b" : "w";
    const moves = [];

    if (type === "P") {
      const dir = color === "w" ? -1 : 1;
      const startRow = color === "w" ? 6 : 1;
      const promoRow = color === "w" ? 0 : 7;

      // Forward 1
      if (inBounds(row + dir, col) && !state.board[row + dir][col]) {
        moves.push({
          from: { row, col },
          to: { row: row + dir, col },
          isPromotion: row + dir === promoRow
        });
        // Forward 2
        if (row === startRow && !state.board[row + dir * 2][col]) {
          moves.push({
            from: { row, col },
            to: { row: row + dir * 2, col },
            doublePush: true
          });
        }
      }

      // Captures & En Passant
      for (const dc of [-1, 1]) {
        const nr = row + dir;
        const nc = col + dc;
        if (!inBounds(nr, nc)) continue;
        const target = state.board[nr][nc];
        if (target && target[0] === enemy) {
          moves.push({
            from: { row, col },
            to: { row: nr, col: nc },
            capture: target,
            isPromotion: nr === promoRow
          });
        } else if (state.enPassant && state.enPassant.row === nr && state.enPassant.col === nc) {
          moves.push({
            from: { row, col },
            to: { row: nr, col: nc },
            capture: `${enemy}P`,
            enPassant: true
          });
        }
      }
    } else if (type === "N") {
      const deltas = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      for (const [dr, dc] of deltas) {
        const nr = row + dr;
        const nc = col + dc;
        if (!inBounds(nr, nc)) continue;
        const target = state.board[nr][nc];
        if (!target || target[0] === enemy) {
          moves.push({ from: { row, col }, to: { row: nr, col: nc }, capture: target || null });
        }
      }
    } else if (type === "B" || type === "R" || type === "Q") {
      const dirs = [];
      if (type === "B" || type === "Q") dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (type === "R" || type === "Q") dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);

      for (const [dr, dc] of dirs) {
        let nr = row + dr;
        let nc = col + dc;
        while (inBounds(nr, nc)) {
          const target = state.board[nr][nc];
          if (!target) {
            moves.push({ from: { row, col }, to: { row: nr, col: nc } });
          } else {
            if (target[0] === enemy) {
              moves.push({ from: { row, col }, to: { row: nr, col: nc }, capture: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (type === "K") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr;
          const nc = col + dc;
          if (!inBounds(nr, nc)) continue;
          const target = state.board[nr][nc];
          if (!target || target[0] === enemy) {
            moves.push({ from: { row, col }, to: { row: nr, col: nc }, capture: target || null });
          }
        }
      }

      // Castling
      const baseRow = color === "w" ? 7 : 0;
      if (row === baseRow && col === 4 && !isInCheck(state.board, color)) {
        // Kingside
        if (
          state.castling[`${color}K`] &&
          !state.board[baseRow][5] &&
          !state.board[baseRow][6] &&
          state.board[baseRow][7] === `${color}R` &&
          !isSquareAttacked(state.board, baseRow, 5, enemy) &&
          !isSquareAttacked(state.board, baseRow, 6, enemy)
        ) {
          moves.push({ from: { row, col }, to: { row: baseRow, col: 6 }, castle: "K" });
        }
        // Queenside
        if (
          state.castling[`${color}Q`] &&
          !state.board[baseRow][3] &&
          !state.board[baseRow][2] &&
          !state.board[baseRow][1] &&
          state.board[baseRow][0] === `${color}R` &&
          !isSquareAttacked(state.board, baseRow, 3, enemy) &&
          !isSquareAttacked(state.board, baseRow, 2, enemy)
        ) {
          moves.push({ from: { row, col }, to: { row: baseRow, col: 2 }, castle: "Q" });
        }
      }
    }

    return moves;
  }

  function applyMoveRaw(state, move, promoPiece = "Q") {
    const next = cloneState(state);
    const { from, to } = move;
    const piece = next.board[from.row][from.col];
    const color = piece[0];
    const type = piece[1];

    next.board[from.row][from.col] = null;

    if (move.enPassant) {
      const capRow = color === "w" ? to.row + 1 : to.row - 1;
      next.board[capRow][to.col] = null;
    }

    if (move.castle === "K") {
      const rook = next.board[to.row][7];
      next.board[to.row][7] = null;
      next.board[to.row][5] = rook;
    } else if (move.castle === "Q") {
      const rook = next.board[to.row][0];
      next.board[to.row][0] = null;
      next.board[to.row][3] = rook;
    }

    next.board[to.row][to.col] = move.isPromotion ? `${color}${promoPiece}` : piece;

    // Update castling rights
    if (type === "K") {
      next.castling[`${color}K`] = false;
      next.castling[`${color}Q`] = false;
    }
    if (type === "R") {
      if (from.row === 7 && from.col === 7) next.castling.wK = false;
      if (from.row === 7 && from.col === 0) next.castling.wQ = false;
      if (from.row === 0 && from.col === 7) next.castling.bK = false;
      if (from.row === 0 && from.col === 0) next.castling.bQ = false;
    }
    if (to.row === 7 && to.col === 7) next.castling.wK = false;
    if (to.row === 7 && to.col === 0) next.castling.wQ = false;
    if (to.row === 0 && to.col === 7) next.castling.bK = false;
    if (to.row === 0 && to.col === 0) next.castling.bQ = false;

    // Update en passant target
    next.enPassant = move.doublePush
      ? { row: (from.row + to.row) / 2, col: from.col }
      : null;

    next.halfMoveClock = type === "P" || move.capture ? 0 : next.halfMoveClock + 1;
    if (color === "b") next.fullMove += 1;
    next.turn = color === "w" ? "b" : "w";

    return next;
  }

  function getLegalMovesForSquare(state, row, col) {
    const piece = state.board[row][col];
    if (!piece || piece[0] !== state.turn) return [];
    const pseudo = getPseudoMoves(state, row, col);
    return pseudo.filter((move) => {
      const next = applyMoveRaw(state, move);
      return !isInCheck(next.board, piece[0]);
    });
  }

  function getAllLegalMoves(state) {
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p[0] === state.turn) {
          all.push(...getLegalMovesForSquare(state, r, c));
        }
      }
    }
    return all;
  }

  function getGameStatus(state) {
    const inCheck = isInCheck(state.board, state.turn);
    const legalMoves = getAllLegalMoves(state);
    if (legalMoves.length === 0) {
      if (inCheck) {
        return { over: true, result: state.turn === "w" ? "b" : "w", reason: "Checkmate" };
      }
      return { over: true, result: "draw", reason: "Stalemate" };
    }
    return { over: false, inCheck, reason: inCheck ? "Check" : null };
  }

  function formatNotation(stateBefore, move, promoPiece, statusAfter) {
    if (move.castle === "K") return statusAfter.over ? "O-O#" : statusAfter.inCheck ? "O-O+" : "O-O";
    if (move.castle === "Q") return statusAfter.over ? "O-O-O#" : statusAfter.inCheck ? "O-O-O+" : "O-O-O";

    const piece = stateBefore.board[move.from.row][move.from.col];
    const type = piece[1] === "P" ? "" : piece[1];
    const pawnCap = piece[1] === "P" && move.capture ? FILES[move.from.col] : "";
    const cap = move.capture ? "x" : "";
    const dest = toAlg(move.to.row, move.to.col);
    const promo = move.isPromotion ? `=${promoPiece}` : "";
    const suffix = statusAfter.over && statusAfter.result !== "draw" ? "#" : statusAfter.inCheck ? "+" : "";
    return `${type}${pawnCap}${cap}${dest}${promo}${suffix}`;
  }

  return {
    createInitialState,
    cloneState,
    getLegalMovesForSquare,
    applyMoveRaw,
    getGameStatus,
    isInCheck,
    findKing,
    formatNotation
  };
})();
