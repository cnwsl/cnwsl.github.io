(function (global) {
  'use strict';

  // MARK_STATUS: 0 = 无, 1 = 旗, 2 = 问号
  var MARK_NONE = 0;
  var MARK_FLAG = 1;
  var MARK_QUESTION = 2;

  function createCell() {
    return {
      mine: false,
      revealed: false,
      mark: MARK_NONE,
      adjacent: 0
    };
  }

  function createBoard(rows, cols, mines) {
    var board = [];
    for (var r = 0; r < rows; r++) {
      var row = [];
      for (var c = 0; c < cols; c++) {
        row.push(createCell());
      }
      board.push(row);
    }

    var state = {
      rows: rows,
      cols: cols,
      minesTotal: mines,
      minesPlaced: false,
      board: board,
      revealedCount: 0,
      flagCount: 0,
      hitMine: null // {r, c}
    };

    function inBounds(r, c) {
      return r >= 0 && r < rows && c >= 0 && c < cols;
    }

    function neighbors(r, c) {
      var list = [];
      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          var nr = r + dr;
          var nc = c + dc;
          if (inBounds(nr, nc)) list.push([nr, nc]);
        }
      }
      return list;
    }

    // 首点保护：safeR,safeC 及其 3x3 邻域不出雷
    function placeMines(safeR, safeC) {
      if (state.minesPlaced) return;
      var safeSet = {};
      safeSet[safeR + ',' + safeC] = true;
      var nb = neighbors(safeR, safeC);
      for (var i = 0; i < nb.length; i++) {
        safeSet[nb[i][0] + ',' + nb[i][1]] = true;
      }

      var candidates = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          if (!safeSet[r + ',' + c]) candidates.push([r, c]);
        }
      }
      // Fisher-Yates shuffle partial
      var n = Math.min(mines, candidates.length);
      for (var k = 0; k < n; k++) {
        var j = k + Math.floor(Math.random() * (candidates.length - k));
        var tmp = candidates[k];
        candidates[k] = candidates[j];
        candidates[j] = tmp;
        var pos = candidates[k];
        state.board[pos[0]][pos[1]].mine = true;
      }
      // 计算邻域雷数
      for (var rr = 0; rr < rows; rr++) {
        for (var cc = 0; cc < cols; cc++) {
          if (state.board[rr][cc].mine) continue;
          var count = 0;
          var nbs = neighbors(rr, cc);
          for (var m = 0; m < nbs.length; m++) {
            if (state.board[nbs[m][0]][nbs[m][1]].mine) count++;
          }
          state.board[rr][cc].adjacent = count;
        }
      }
      state.minesPlaced = true;
    }

    function reveal(r, c) {
      if (!inBounds(r, c)) return { revealed: [], hit: false };
      var cell = state.board[r][c];
      if (cell.revealed || cell.mark === MARK_FLAG) return { revealed: [], hit: false };
      if (!state.minesPlaced) placeMines(r, c);

      if (cell.mine) {
        cell.revealed = true;
        state.hitMine = { r: r, c: c };
        return { revealed: [[r, c]], hit: true };
      }

      // BFS 泛洪展开（显式栈）
      var revealed = [];
      var stack = [[r, c]];
      var visited = {};
      while (stack.length > 0) {
        var cur = stack.pop();
        var cr = cur[0], cc = cur[1];
        var key = cr + ',' + cc;
        if (visited[key]) continue;
        visited[key] = true;
        var curCell = state.board[cr][cc];
        if (curCell.revealed || curCell.mark === MARK_FLAG) continue;
        if (curCell.mine) continue;
        curCell.revealed = true;
        state.revealedCount++;
        revealed.push([cr, cc]);
        if (curCell.adjacent === 0) {
          var nbs = neighbors(cr, cc);
          for (var k = 0; k < nbs.length; k++) {
            var nkey = nbs[k][0] + ',' + nbs[k][1];
            if (!visited[nkey]) stack.push(nbs[k]);
          }
        }
      }
      return { revealed: revealed, hit: false };
    }

    function chord(r, c) {
      if (!inBounds(r, c)) return { revealed: [], hit: false, triggered: false };
      var cell = state.board[r][c];
      if (!cell.revealed || cell.adjacent === 0) return { revealed: [], hit: false, triggered: false };
      var nbs = neighbors(r, c);
      var flagCount = 0;
      for (var i = 0; i < nbs.length; i++) {
        if (state.board[nbs[i][0]][nbs[i][1]].mark === MARK_FLAG) flagCount++;
      }
      if (flagCount !== cell.adjacent) return { revealed: [], hit: false, triggered: false };

      var allRevealed = [];
      var hit = false;
      for (var j = 0; j < nbs.length; j++) {
        var nr = nbs[j][0], nc = nbs[j][1];
        var nbCell = state.board[nr][nc];
        if (nbCell.mark === MARK_FLAG || nbCell.revealed) continue;
        var res = reveal(nr, nc);
        for (var k = 0; k < res.revealed.length; k++) allRevealed.push(res.revealed[k]);
        if (res.hit) {
          hit = true;
          break;
        }
      }
      return { revealed: allRevealed, hit: hit, triggered: true };
    }

    function toggleFlag(r, c) {
      if (!inBounds(r, c)) return null;
      var cell = state.board[r][c];
      if (cell.revealed) return null;
      var prev = cell.mark;
      cell.mark = (cell.mark + 1) % 3;
      if (prev === MARK_FLAG) state.flagCount--;
      if (cell.mark === MARK_FLAG) state.flagCount++;
      return cell.mark;
    }

    function isWin() {
      var totalSafe = rows * cols - mines;
      return state.revealedCount >= totalSafe;
    }

    function getCell(r, c) {
      return inBounds(r, c) ? state.board[r][c] : null;
    }

    return {
      state: state,
      inBounds: inBounds,
      neighbors: neighbors,
      placeMines: placeMines,
      reveal: reveal,
      chord: chord,
      toggleFlag: toggleFlag,
      isWin: isWin,
      getCell: getCell,
      MARK_NONE: MARK_NONE,
      MARK_FLAG: MARK_FLAG,
      MARK_QUESTION: MARK_QUESTION
    };
  }

  global.MSBoard = {
    createBoard: createBoard,
    MARK_NONE: MARK_NONE,
    MARK_FLAG: MARK_FLAG,
    MARK_QUESTION: MARK_QUESTION
  };
})(typeof window !== 'undefined' ? window : this);
