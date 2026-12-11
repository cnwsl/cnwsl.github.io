(function (global) {
  'use strict';

  var STATE_IDLE = 'idle';
  var STATE_PLAYING = 'playing';
  var STATE_WON = 'won';
  var STATE_LOST = 'lost';

  function createGame() {
    var state = {
      status: STATE_IDLE,
      difficultyKey: 'beginner',
      difficulty: null,
      board: null,
      elapsed: 0,
      timerId: null,
      startTime: 0,
      callbacks: {
        onReveal: null,       // function(revealedCells, hit)
        onFlag: null,         // function(r, c, newMark)
        onChord: null,        // function(revealedCells, hit, triggered)
        onStatusChange: null, // function(newStatus, info)
        onTick: null          // function(elapsed)
      }
    };

    function tickNow() {
      if (state.status !== STATE_PLAYING) return;
      var now = Date.now();
      state.elapsed = Math.floor((now - state.startTime) / 1000);
      if (state.callbacks.onTick) state.callbacks.onTick(state.elapsed);
    }

    function startTimer() {
      if (state.timerId) return;
      state.startTime = Date.now() - state.elapsed * 1000;
      state.timerId = setInterval(tickNow, 250);
    }

    function stopTimer() {
      if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
      }
    }

    function notifyStatus(extra) {
      if (state.callbacks.onStatusChange) {
        state.callbacks.onStatusChange(state.status, Object.assign({
          elapsed: state.elapsed,
          remainingMines: remainingMines()
        }, extra || {}));
      }
    }

    function remainingMines() {
      if (!state.board) return 0;
      return state.difficulty.mines - state.board.state.flagCount;
    }

    function setDifficulty(key, customConfig) {
      var diff;
      if (key === 'custom' && customConfig) {
        diff = {
          name: '自定义',
          rows: customConfig.rows,
          cols: customConfig.cols,
          mines: customConfig.mines
        };
      } else {
        diff = global.MSConfig.DIFFICULTY[key];
        if (!diff) return false;
      }
      state.difficultyKey = key;
      state.difficulty = diff;
      return true;
    }

    function newGame() {
      stopTimer();
      state.elapsed = 0;
      state.status = STATE_IDLE;
      state.board = global.MSBoard.createBoard(
        state.difficulty.rows,
        state.difficulty.cols,
        state.difficulty.mines
      );
      notifyStatus({ remainingMines: state.difficulty.mines, reset: true });
      return true;
    }

    function handleReveal(r, c) {
      if (state.status === STATE_WON || state.status === STATE_LOST) return null;
      var wasIdle = state.status === STATE_IDLE;
      var result = state.board.reveal(r, c);
      if (!result || (result.revealed.length === 0 && !result.hit)) return result;

      if (wasIdle && (result.revealed.length > 0 || result.hit)) {
        state.status = STATE_PLAYING;
        startTimer();
      }

      if (result.hit) {
        state.status = STATE_LOST;
        stopTimer();
        tickNow();
        notifyStatus({ hit: state.board.state.hitMine });
      } else if (state.board.isWin()) {
        state.status = STATE_WON;
        stopTimer();
        tickNow();
        notifyStatus();
      }
      if (state.callbacks.onReveal) state.callbacks.onReveal(result.revealed, result.hit);
      return result;
    }

    function handleToggleFlag(r, c) {
      if (state.status === STATE_WON || state.status === STATE_LOST) return null;
      var cell = state.board.getCell(r, c);
      var prevMark = cell ? cell.mark : 0;
      var mark = state.board.toggleFlag(r, c);
      if (mark === null) return null;
      if (state.status === STATE_IDLE) {
        // 仅插旗不启动计时，但更新状态
      }
      if (state.callbacks.onFlag) state.callbacks.onFlag(r, c, mark, prevMark);
      notifyStatus();
      return mark;
    }

    function handleChord(r, c) {
      if (state.status !== STATE_PLAYING) return null;
      var result = state.board.chord(r, c);
      if (!result || !result.triggered) return result;
      if (result.hit) {
        state.status = STATE_LOST;
        stopTimer();
        tickNow();
        notifyStatus({ hit: state.board.state.hitMine });
      } else if (state.board.isWin()) {
        state.status = STATE_WON;
        stopTimer();
        tickNow();
        notifyStatus();
      }
      if (state.callbacks.onChord) state.callbacks.onChord(result.revealed, result.hit, result.triggered);
      return result;
    }

    function setCallback(name, fn) {
      if (state.callbacks.hasOwnProperty(name)) {
        state.callbacks[name] = fn;
      }
    }

    function destroy() {
      stopTimer();
    }

    return {
      state: state,
      setDifficulty: setDifficulty,
      newGame: newGame,
      reveal: handleReveal,
      toggleFlag: handleToggleFlag,
      chord: handleChord,
      setCallback: setCallback,
      destroy: destroy,
      remainingMines: remainingMines,
      STATE_IDLE: STATE_IDLE,
      STATE_PLAYING: STATE_PLAYING,
      STATE_WON: STATE_WON,
      STATE_LOST: STATE_LOST
    };
  }

  global.MSGame = {
    createGame: createGame,
    STATE_IDLE: STATE_IDLE,
    STATE_PLAYING: STATE_PLAYING,
    STATE_WON: STATE_WON,
    STATE_LOST: STATE_LOST
  };
})(typeof window !== 'undefined' ? window : this);
