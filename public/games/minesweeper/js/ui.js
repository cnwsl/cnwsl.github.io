(function (global) {
  'use strict';

  var MARK_FLAG = global.MSBoard.MARK_FLAG;
  var MARK_QUESTION = global.MSBoard.MARK_QUESTION;

  function createUI(game, audio) {
    var el = {
      board: document.getElementById('board'),
      boardWrapper: document.querySelector('.board-wrapper'),
      mineCount: document.getElementById('mineCount'),
      timer: document.getElementById('timer'),
      difficultyGroup: document.getElementById('difficultyGroup'),
      resetBtn: document.getElementById('resetBtn'),
      bgmBtn: document.getElementById('bgmBtn'),
      sfxBtn: document.getElementById('sfxBtn'),
      musicVolume: document.getElementById('musicVolume'),
      sfxVolume: document.getElementById('sfxVolume'),
      resultOverlay: document.getElementById('resultOverlay'),
      resultTitle: document.getElementById('resultTitle'),
      resultDetail: document.getElementById('resultDetail'),
      resultRestartBtn: document.getElementById('resultRestartBtn'),
      customOverlay: document.getElementById('customOverlay'),
      customRows: document.getElementById('customRows'),
      customCols: document.getElementById('customCols'),
      customMines: document.getElementById('customMines'),
      customError: document.getElementById('customError'),
      customConfirmBtn: document.getElementById('customConfirmBtn'),
      customCancelBtn: document.getElementById('customCancelBtn')
    };

    // 二维数组存储DOM元素引用 cellEls[r][c]
    var cellEls = [];
    // 左右键同时按下追踪
    var chordTracker = {
      lDown: false,
      rDown: false,
      target: null, // {r, c}
      pending: false
    };
    // resize 节流
    var resizeTimer = null;

    function getPosFromCell(cellNode) {
      var r = parseInt(cellNode.dataset.r, 10);
      var c = parseInt(cellNode.dataset.c, 10);
      return { r: r, c: c };
    }

    function updateMineCount() {
      el.mineCount.textContent = game.remainingMines();
    }

    function updateTimer(sec) {
      el.timer.textContent = sec;
    }

    function renderCellContent(cellNode, cell) {
      cellNode.innerHTML = '';
      if (cell.revealed) {
        cellNode.classList.add('revealed');
        if (cell.mine) {
          cellNode.classList.add('mine');
          cellNode.textContent = '💣';
        } else if (cell.adjacent > 0) {
          cellNode.textContent = cell.adjacent;
          cellNode.classList.add('num-' + cell.adjacent);
        }
      } else {
        cellNode.classList.remove('revealed');
        if (cell.mark === MARK_FLAG) {
          var span1 = document.createElement('span');
          span1.className = 'mark-flag';
          span1.textContent = '🚩';
          cellNode.appendChild(span1);
        } else if (cell.mark === MARK_QUESTION) {
          var span2 = document.createElement('span');
          span2.className = 'mark-question';
          span2.textContent = '❓';
          cellNode.appendChild(span2);
        }
      }
    }

    // ---------- 自适应 cell-size ----------
    function fitBoard() {
      if (!el.boardWrapper || !game.state.difficulty) return;
      var rows = game.state.difficulty.rows;
      var cols = game.state.difficulty.cols;
      // board-wrapper 可用空间，考虑 padding/border
      var w = el.boardWrapper.clientWidth - 16;
      var h = el.boardWrapper.clientHeight - 16;
      if (w <= 0 || h <= 0 || rows <= 0 || cols <= 0) return;
      // 每格最大约 6px gap（根据 style.css），留一点余量
      var gap = 4;
      var sizeByW = Math.floor((w - gap * (cols - 1)) / cols);
      var sizeByH = Math.floor((h - gap * (rows - 1)) / rows);
      var size = Math.min(sizeByW, sizeByH);
      // clamp 范围，最小 16px 最大 56px
      size = Math.max(16, Math.min(56, size));
      document.documentElement.style.setProperty('--cell-size', size + 'px');
    }

    function buildBoard() {
      el.board.innerHTML = '';
      cellEls = [];
      var rows = game.state.difficulty.rows;
      var cols = game.state.difficulty.cols;
      el.board.style.gridTemplateColumns = 'repeat(' + cols + ', auto)';
      el.board.classList.remove('won');
      for (var r = 0; r < rows; r++) {
        var rowArr = [];
        for (var c = 0; c < cols; c++) {
          var node = document.createElement('div');
          node.className = 'cell';
          node.dataset.r = r;
          node.dataset.c = c;
          var cellData = game.state.board.getCell(r, c);
          renderCellContent(node, cellData);
          attachCellEvents(node);
          el.board.appendChild(node);
          rowArr.push(node);
        }
        cellEls.push(rowArr);
      }
      // 构建完成后立刻 fitBoard
      fitBoard();
    }

    function refreshCell(r, c) {
      var node = cellEls[r] && cellEls[r][c];
      if (!node) return;
      // 清除所有显示类
      node.className = 'cell';
      var cell = game.state.board.getCell(r, c);
      renderCellContent(node, cell);
    }

    function refreshAllCells() {
      var rows = game.state.difficulty.rows;
      var cols = game.state.difficulty.cols;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          refreshCell(r, c);
        }
      }
    }

    function revealAllOnLose(hitPos) {
      var rows = game.state.difficulty.rows;
      var cols = game.state.difficulty.cols;
      var brd = game.state.board.state.board;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var cell = brd[r][c];
          var node = cellEls[r][c];
          node.classList.remove('revealed', 'mine', 'hit', 'mine-wrong');
          for (var n = 1; n <= 8; n++) node.classList.remove('num-' + n);
          if (cell.mine) {
            // 显示所有雷
            if (cell.mark !== MARK_FLAG) {
              cell.revealed = true;
              node.classList.add('revealed', 'mine');
              node.innerHTML = '💣';
            }
            if (hitPos && hitPos.r === r && hitPos.c === c) {
              node.classList.add('hit');
            }
          } else {
            if (cell.mark === MARK_FLAG) {
              // 错标
              node.classList.add('mine-wrong');
            } else if (cell.revealed) {
              node.classList.add('revealed');
              if (cell.adjacent > 0) {
                node.classList.add('num-' + cell.adjacent);
              }
            }
          }
        }
      }
    }

    function flagAllOnWin() {
      var rows = game.state.difficulty.rows;
      var cols = game.state.difficulty.cols;
      var brd = game.state.board.state.board;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var cell = brd[r][c];
          if (cell.mine && cell.mark !== MARK_FLAG) {
            game.state.board.state.board[r][c].mark = MARK_FLAG;
            game.state.board.state.flagCount++;
            refreshCell(r, c);
          }
        }
      }
      updateMineCount();
    }

    // ---------- 事件 ----------
    function attachCellEvents(node) {
      node.addEventListener('mousedown', onCellMouseDown);
      node.addEventListener('mouseup', onCellMouseUp);
      node.addEventListener('mouseleave', onCellMouseLeave);
      node.addEventListener('contextmenu', function (e) {
        e.preventDefault();
      });
    }

    function onCellMouseDown(e) {
      if (game.state.status === 'won' || game.state.status === 'lost') return;
      if (e.button === 0) chordTracker.lDown = true;
      if (e.button === 2) chordTracker.rDown = true;
      if (e.currentTarget) {
        var pos = getPosFromCell(e.currentTarget);
        chordTracker.target = pos;
      }
      // 左右键同时按下 -> chord 预备
      if (chordTracker.lDown && chordTracker.rDown && !chordTracker.pending) {
        chordTracker.pending = true;
      }
    }

    function onCellMouseLeave(e) {
      // 离开当前格子，取消chord目标，但保持键状态
      if (e.currentTarget && chordTracker.target) {
        var pos = getPosFromCell(e.currentTarget);
        if (chordTracker.target.r === pos.r && chordTracker.target.c === pos.c) {
          chordTracker.target = null;
        }
      }
    }

    function onCellMouseUp(e) {
      if (game.state.status === 'won' || game.state.status === 'lost') return;
      var releasedLeft = (e.button === 0);
      var releasedRight = (e.button === 2);
      var node = e.currentTarget;
      var pos = getPosFromCell(node);
      var targetStill = chordTracker.target &&
        chordTracker.target.r === pos.r &&
        chordTracker.target.c === pos.c;

      // 优先处理chord：之前双下，现在松开其中一个，且目标一致
      if (chordTracker.pending && targetStill && (releasedLeft || releasedRight)) {
        chordTracker.pending = false;
        if (releasedLeft) chordTracker.lDown = false;
        if (releasedRight) chordTracker.rDown = false;
        audio.unlock();
        var cres = game.chord(pos.r, pos.c);
        if (cres && cres.triggered) {
          if (audio) audio.playChord();
        }
        return;
      }

      if (releasedLeft) {
        chordTracker.lDown = false;
        if (!chordTracker.rDown && targetStill) {
          audio.unlock();
          handleLeftClick(pos.r, pos.c);
        }
      }
      if (releasedRight) {
        chordTracker.rDown = false;
        if (!chordTracker.lDown && targetStill) {
          audio.unlock();
          handleRightClick(pos.r, pos.c);
        }
      }
      if (!chordTracker.lDown && !chordTracker.rDown) {
        chordTracker.pending = false;
        chordTracker.target = null;
      }
    }

    function handleLeftClick(r, c) {
      var cell = game.state.board.getCell(r, c);
      if (!cell) return;
      if (cell.revealed && cell.adjacent > 0) {
        // 尝试chord（单键点击已翻开数字格）
        var cres = game.chord(r, c);
        if (cres && cres.triggered) {
          if (audio) audio.playChord();
        }
      } else {
        var res = game.reveal(r, c);
        if (res && (res.revealed.length > 0 || res.hit)) {
          if (audio) audio.playClick();
        }
      }
    }

    function handleRightClick(r, c) {
      // 音效放到 onFlag 回调中，根据 prevMark -> mark 分派
      game.toggleFlag(r, c);
    }

    function showResultModal(isWin, elapsed) {
      el.resultTitle.textContent = isWin ? '🎉 恭喜，你赢了！' : '💥 踩到地雷了！';
      el.resultDetail.textContent = isWin
        ? ('用时 ' + elapsed + ' 秒')
        : '再接再厉！';
      el.resultOverlay.classList.add('show');
      el.resultOverlay.setAttribute('aria-hidden', 'false');
    }

    function hideResultModal() {
      el.resultOverlay.classList.remove('show');
      el.resultOverlay.setAttribute('aria-hidden', 'true');
    }

    function setActiveDiffButton(key) {
      var btns = el.difficultyGroup.querySelectorAll('.diff-btn');
      btns.forEach(function (b) {
        if (b.dataset.diff === key) b.classList.add('active');
        else b.classList.remove('active');
      });
    }

    function changeDifficulty(key, customCfg) {
      hideResultModal();
      var ok = game.setDifficulty(key, customCfg);
      if (!ok) return false;
      setActiveDiffButton(key);
      game.newGame();
      buildBoard();
      updateMineCount();
      updateTimer(0);
      return true;
    }

    function showCustomDialog() {
      // 用当前或默认值填充
      var d = game.state.difficulty;
      el.customRows.value = d.rows;
      el.customCols.value = d.cols;
      el.customMines.value = d.mines;
      el.customError.textContent = '';
      el.customOverlay.classList.add('show');
      el.customOverlay.setAttribute('aria-hidden', 'false');
    }

    function hideCustomDialog() {
      el.customOverlay.classList.remove('show');
      el.customOverlay.setAttribute('aria-hidden', 'true');
    }

    function confirmCustom() {
      var rows = parseInt(el.customRows.value, 10);
      var cols = parseInt(el.customCols.value, 10);
      var mines = parseInt(el.customMines.value, 10);
      var res = global.MSConfig.validateCustom(rows, cols, mines);
      if (!res.valid) {
        el.customError.textContent = res.errors.join('；');
        return;
      }
      hideCustomDialog();
      changeDifficulty('custom', { rows: rows, cols: cols, mines: mines });
    }

    // ---------- 新音频控件状态同步 ----------
    function updateAudioBtns() {
      if (el.bgmBtn) {
        var on = audio.isBgmOn();
        el.bgmBtn.textContent = on ? '🎵' : '🎶';
        if (on) el.bgmBtn.classList.remove('off');
        else el.bgmBtn.classList.add('off');
        el.bgmBtn.title = on ? '背景音乐：开（点击关闭）' : '背景音乐：关（点击开启）';
      }
      if (el.sfxBtn) {
        var on2 = audio.isSfxOn();
        el.sfxBtn.textContent = on2 ? '🔊' : '🔇';
        if (on2) el.sfxBtn.classList.remove('off');
        else el.sfxBtn.classList.add('off');
        el.sfxBtn.title = on2 ? '音效：开（点击关闭）' : '音效：关（点击开启）';
      }
    }

    // ---------- 回调挂接 ----------
    function hookupGameCallbacks() {
      game.setCallback('onReveal', function (revealed, hit) {
        for (var i = 0; i < revealed.length; i++) {
          refreshCell(revealed[i][0], revealed[i][1]);
        }
        updateMineCount();
      });

      game.setCallback('onFlag', function (r, c, mark, prevMark) {
        refreshCell(r, c);
        // 根据标记状态转换播放不同音效
        if (audio) {
          // prevMark: 0(无) -> 1(旗) -> 2(问号) -> 0(清除)
          if (prevMark === 0 && mark === 1) audio.playFlag();
          else if (prevMark === 1 && mark === 2) audio.playQuestion();
          else if (prevMark === 2 && mark === 0) audio.playClearMark();
        }
      });

      game.setCallback('onChord', function (revealed, hit, triggered) {
        if (!triggered) return;
        for (var i = 0; i < revealed.length; i++) {
          refreshCell(revealed[i][0], revealed[i][1]);
        }
        updateMineCount();
      });

      game.setCallback('onTick', function (sec) {
        updateTimer(sec);
      });

      game.setCallback('onStatusChange', function (status, info) {
        if (info && info.reset) {
          updateMineCount();
          updateTimer(0);
          return;
        }
        updateMineCount();
        if (status === 'lost') {
          revealAllOnLose(info.hit);
          if (audio) audio.playLose();
          setTimeout(function () {
            showResultModal(false, info.elapsed);
          }, 300);
        } else if (status === 'won') {
          flagAllOnWin();
          el.board.classList.add('won');
          if (audio) audio.playWin();
          setTimeout(function () {
            showResultModal(true, info.elapsed);
          }, 400);
        }
      });
    }

    function hookupUIActions() {
      el.resetBtn.addEventListener('click', function () {
        audio.unlock();
        hideResultModal();
        game.newGame();
        buildBoard();
        updateMineCount();
        updateTimer(0);
      });

      // --- 新音频控件 ---
      if (el.bgmBtn) {
        el.bgmBtn.addEventListener('click', function () {
          audio.unlock();
          audio.toggleBgm();
          updateAudioBtns();
        });
      }
      if (el.sfxBtn) {
        el.sfxBtn.addEventListener('click', function () {
          audio.unlock();
          audio.toggleSfx();
          updateAudioBtns();
        });
      }
      if (el.musicVolume) {
        // 初始同步
        if (audio.getMusicVolume() != null) el.musicVolume.value = audio.getMusicVolume();
        el.musicVolume.addEventListener('input', function () {
          audio.setMusicVolume(parseInt(el.musicVolume.value, 10));
        });
      }
      if (el.sfxVolume) {
        if (audio.getSfxVolume() != null) el.sfxVolume.value = audio.getSfxVolume();
        el.sfxVolume.addEventListener('input', function () {
          audio.setSfxVolume(parseInt(el.sfxVolume.value, 10));
        });
      }
      updateAudioBtns();

      el.resultRestartBtn.addEventListener('click', function () {
        audio.unlock();
        hideResultModal();
        game.newGame();
        buildBoard();
        updateMineCount();
        updateTimer(0);
      });

      el.difficultyGroup.addEventListener('click', function (e) {
        var btn = e.target.closest('.diff-btn');
        if (!btn) return;
        audio.unlock();
        var key = btn.dataset.diff;
        if (key === 'custom') {
          showCustomDialog();
        } else {
          changeDifficulty(key);
        }
      });

      el.customCancelBtn.addEventListener('click', hideCustomDialog);
      el.customConfirmBtn.addEventListener('click', confirmCustom);
      el.customOverlay.addEventListener('click', function (e) {
        if (e.target === el.customOverlay) hideCustomDialog();
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          hideCustomDialog();
        }
      });

      // 窗口 resize 节流后重新 fitBoard
      window.addEventListener('resize', function () {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          fitBoard();
        }, 120);
      });
    }

    function init(defaultKey) {
      hookupGameCallbacks();
      hookupUIActions();
      changeDifficulty(defaultKey);
      // 初始化后立即触发一次 fitBoard，保证首屏也自适应
      setTimeout(function () { fitBoard(); }, 0);
    }

    return {
      init: init,
      el: el,
      fitBoard: fitBoard
    };
  }

  global.MSUI = {
    createUI: createUI
  };
})(typeof window !== 'undefined' ? window : this);
